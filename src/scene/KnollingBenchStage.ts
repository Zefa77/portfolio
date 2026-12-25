import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { STUDIO_STONE_PALETTE, type WorkstationRig } from './types';
import { createWorkstationRig } from './geometry/partsFactory';

/**
 * Overhead Studio Knolling Bench Renderer ("The bench").
 * Imports the exact same createWorkstationRig() parts factory as the Hero Stage,
 * laying every hardware component flat in 2 precision rows on the warm Studio Stone tabletop.
 * Strictly demand-driven (ZERO continuous 60fps loop): renders cleanly once on mount,
 * once on resize, and gently throttles (~30fps) ONLY while pointer moves over the knolling box.
 */
export class KnollingBenchStage {
  private host: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private rig: WorkstationRig;
  private shadowGeo: THREE.PlaneGeometry;
  private shadowMat: THREE.ShadowMaterial;

  private rafId: number | null = null;
  private lastTime = 0;
  private lastRenderNow = 0;
  private inView = false;
  private disposed = false;
  private baseCamX = 0.45;
  private baseCamY = 21.5;
  private baseCamZ = 0.2;
  private lookX = 0.45;
  private lookZ = -0.22;
  private pointerX = 0;
  private pointerY = 0;
  private smoothX = 0;
  private smoothY = 0;
  private reducedMotionQuery: MediaQueryList;
  private resizeObserver: ResizeObserver;
  private intersectionObserver: IntersectionObserver;

  constructor(host: HTMLElement) {
    this.host = host;
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Shadows are static on the knolling tabletop — bake once on mount & resize!
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    // Telecentric 18-deg telephoto overhead lens (matches macro studio knolling photography)
    this.camera = new THREE.PerspectiveCamera(18, 2.0, 1, 60);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.62;

    // Exact same hardware rig — null screenTexture renders sleek dark warm-carbon OLED glass
    this.rig = createWorkstationRig(STUDIO_STONE_PALETTE, null);
    this.rig.parts.power_cable.visible = false;
    this.scene.add(this.rig.root);

    // Upper-left crisp studio softbox + subtle warm stone tabletop bounce
    const isMobileInit = window.innerWidth <= 860;
    const shadowRes = isMobileInit ? 512 : 1024;
    const key = new THREE.DirectionalLight('#FFF9F0', 2.45);
    key.position.set(-7.5, 16, -5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(shadowRes, shadowRes);
    key.shadow.camera.left = -8.5;
    key.shadow.camera.right = 8.5;
    key.shadow.camera.top = 5.5;
    key.shadow.camera.bottom = -5.5;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.022;
    key.shadow.radius = 2.4;
    this.scene.add(key);

    const hemi = new THREE.HemisphereLight('#FFFDF8', STUDIO_STONE_PALETTE.studioDay, 0.9);
    this.scene.add(hemi);

    const rim = new THREE.DirectionalLight('#F0ECE4', 0.72);
    rim.position.set(7, 10, 6);
    this.scene.add(rim);

    // Seamless ShadowMaterial tabletop tinted to warm architectural stone shadow
    this.shadowGeo = new THREE.PlaneGeometry(24, 14);
    this.shadowMat = new THREE.ShadowMaterial({
      color: new THREE.Color(STUDIO_STONE_PALETTE.shadowTint),
      opacity: 0.24,
    });
    const floor = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.arrangeKnollingParts(false);
    this.handleResize();

    this.host.addEventListener('pointermove', this.onPointerMove, { passive: true });
    this.host.addEventListener('pointerleave', this.onPointerLeave, { passive: true });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.host);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        this.inView = Boolean(entry?.isIntersecting);
        if (!this.inView) {
          this.stopSettleLoop();
        }
      },
      { rootMargin: '80px 0px' },
    );
    this.intersectionObserver.observe(this.host);
  }

  private arrangeKnollingParts(compact: boolean): void {
    const p = this.rig.parts;

    if (!compact) {
      // Crisp 2-row studio knolling grid on desktop
      // Row 1 (z = -1.35): Monitor back shell, front bezel, OLED panel, Motherboard
      p.monitor_back_shell.position.set(-4.95, 0.28, -1.35);
      p.monitor_back_shell.rotation.set(Math.PI / 2, 0, 0);

      p.monitor_front_bezel.position.set(-1.35, 0.08, -1.35);
      p.monitor_front_bezel.rotation.set(-Math.PI / 2, 0, 0);

      p.display_module.position.set(2.15, 0.06, -1.35);
      p.display_module.rotation.set(-Math.PI / 2, 0, 0);

      p.motherboard_module.position.set(4.88, 0.05, -1.35);
      p.motherboard_module.rotation.set(0, 0, 0);

      // Row 2 (z = +1.18): Hollow SFF chassis tub, 65% Keyboard, Dual-fan GPU, Glass, RF card, NVMe, PSU, Dipole
      p.chassis_tub.position.set(-4.75, 0.0, 1.18);
      p.chassis_tub.rotation.set(0, 0, 0);

      p.keyboard_module.position.set(-1.55, 0.0, 1.18);
      p.keyboard_module.rotation.set(0, 0, 0);

      p.gpu_module.position.set(0.92, 0.11, 1.18);
      p.gpu_module.rotation.set(0, 0, 0);

      p.glass_panel.position.set(2.58, 0.05, 1.18);
      p.glass_panel.rotation.set(0, Math.PI / 2, 0);
      p.glass_panel.scale.setScalar(0.55);

      p.rf_module.position.set(3.85, 0.04, 1.18);
      p.rf_module.rotation.set(0, 0, 0);

      p.nvme_blade.position.set(4.78, 0.06, 1.18);
      p.nvme_blade.rotation.set(-Math.PI / 2, 0, 0);

      p.psu_block.position.set(5.55, 0.2, 1.18);
      p.psu_block.rotation.set(0, 0, 0);

      p.rf_antenna.position.set(6.25, 0.08, 0.4);
      p.rf_antenna.rotation.set(Math.PI / 2, 0, 0);
    } else {
      // Zero-overlap 3-row centered knolling layout on mobile (all pairwise gaps >= 0.37 units)
      // Row 1 (top): monitor_back_shell, display_module, psu_block, nvme_blade, rf_antenna
      p.monitor_back_shell.position.set(-2.7, 0.28, -1.7);
      p.monitor_back_shell.rotation.set(Math.PI / 2, 0, 0);

      p.display_module.position.set(0.95, 0.06, -1.85);
      p.display_module.rotation.set(-Math.PI / 2, 0, 0);

      p.psu_block.position.set(3.62, 0.2, -2.35);
      p.psu_block.rotation.set(0, 0, 0);

      p.nvme_blade.position.set(3.45, 0.06, -1.25);
      p.nvme_blade.rotation.set(-Math.PI / 2, 0, 0);

      p.rf_antenna.position.set(4.35, 0.08, -2.55);
      p.rf_antenna.rotation.set(Math.PI / 2, 0, 0);

      // Row 2 (middle): monitor_front_bezel, motherboard_module, rf_module, gpu_module
      p.monitor_front_bezel.position.set(-2.7, 0.08, 0.85);
      p.monitor_front_bezel.rotation.set(-Math.PI / 2, 0, 0);

      p.motherboard_module.position.set(0.25, 0.05, 0.65);
      p.motherboard_module.rotation.set(0, 0, 0);

      p.rf_module.position.set(1.85, 0.04, 0.65);
      p.rf_module.rotation.set(0, 0, 0);

      p.gpu_module.position.set(3.48, 0.11, 0.65);
      p.gpu_module.rotation.set(0, 0, 0);

      // Row 3 (bottom): chassis_tub, keyboard_module, 8 hex screws
      p.chassis_tub.position.set(-2.7, 0.0, 3.05);
      p.chassis_tub.rotation.set(0, 0, 0);

      p.keyboard_module.position.set(0.55, 0.0, 2.85);
      p.keyboard_module.rotation.set(0, 0, 0);

      p.glass_panel.visible = false;
    }

    // Align the 8 precision hex screws in a neat horizontal row
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 8; i++) {
      dummy.position.set(compact ? 2.55 + i * 0.24 : 4.2 + i * 0.22, 0.05, compact ? 2.85 : 0.0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      this.rig.screwsMesh.setMatrixAt(i, dummy.matrix);
    }
    this.rig.screwsMesh.instanceMatrix.needsUpdate = true;
  }

  private handleResize(): void {
    const w = Math.max(320, this.host.clientWidth);
    const h = Math.max(200, this.host.clientHeight);
    const aspect = w / h;
    const compact = w < 720;
    this.rig.parts.glass_panel.visible = !compact;
    this.arrangeKnollingParts(compact);

    // Cap DPR to 1.5 desktop / 1.25 mobile
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.5));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    // Auto-distance overhead camera fitting both X and Z bounds with crisp studio margins
    const targetSpanX = compact ? 9.2 : 15.6;
    const targetSpanZ = compact ? 7.6 : 5.4;
    const vTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) * 0.5);
    const hTan = vTan * aspect;
    const distX = (targetSpanX * 0.56) / Math.max(0.12, hTan);
    const distZ = (targetSpanZ * 0.58) / Math.max(0.12, vTan);
    const distY = Math.max(compact ? 25.0 : 21.5, distX, distZ);
    this.baseCamX = compact ? 0.06 : 0.45;
    this.baseCamY = distY;
    this.lookX = this.baseCamX;
    this.lookZ = compact ? 0.22 : -0.22;
    this.baseCamZ = compact ? this.lookZ + 0.42 : 0.2;

    this.applyCameraAndRender(true);
  }

  private applyCameraAndRender(rebakeShadows: boolean): void {
    // Subtle overhead camera parallax — keeps parts & baked shadows completely static!
    this.camera.position.set(
      this.baseCamX + this.smoothX * 0.42,
      this.baseCamY,
      this.baseCamZ + this.smoothY * 0.28,
    );
    this.camera.lookAt(this.lookX, 0, this.lookZ);
    if (rebakeShadows) {
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse' || this.reducedMotionQuery.matches || !this.inView) return;
    const rect = this.host.getBoundingClientRect();
    this.pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    this.requestSettleLoop();
  };

  private onPointerLeave = (): void => {
    if (this.reducedMotionQuery.matches) return;
    this.pointerX = 0;
    this.pointerY = 0;
    this.requestSettleLoop();
  };

  private requestSettleLoop(): void {
    if (this.disposed || this.rafId !== null || !this.inView) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.settleTick);
  }

  private stopSettleLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /** Demand-driven throttled settle (~30fps) that halts completely once parallax settles */
  private settleTick = (now: number): void => {
    if (this.disposed || !this.inView) {
      this.rafId = null;
      return;
    }

    // Gentle 30fps throttle during pointer glide
    if (now - this.lastRenderNow < 32) {
      this.rafId = requestAnimationFrame(this.settleTick);
      return;
    }

    const dt = Math.min((now - this.lastTime) / 1000, 0.06);
    this.lastTime = now;
    this.lastRenderNow = now;

    const a = 1 - Math.exp(-8 * dt);
    this.smoothX += (this.pointerX - this.smoothX) * a;
    this.smoothY += (this.pointerY - this.smoothY) * a;

    const dx = Math.abs(this.pointerX - this.smoothX);
    const dy = Math.abs(this.pointerY - this.smoothY);
    if (dx < 0.002 && dy < 0.002) {
      this.smoothX = this.pointerX;
      this.smoothY = this.pointerY;
      this.applyCameraAndRender(false);
      // Settled: stop rAF completely (0 idle CPU/GPU!)
      this.rafId = null;
      return;
    }

    this.applyCameraAndRender(false);
    this.rafId = requestAnimationFrame(this.settleTick);
  };

  public dispose(): void {
    this.disposed = true;
    this.stopSettleLoop();
    this.host.removeEventListener('pointermove', this.onPointerMove);
    this.host.removeEventListener('pointerleave', this.onPointerLeave);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.rig.dispose();
    this.shadowGeo.dispose();
    this.shadowMat.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
