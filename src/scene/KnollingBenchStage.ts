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
  private baseCamX = -0.11;
  private baseCamY = 21.5;
  private baseCamZ = 0.08;
  private lookX = -0.11;
  private lookZ = -0.28;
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
    this.renderer.toneMappingExposure = 1.12;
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
    this.scene.environmentIntensity = 0.78;

    // Exact same hardware rig — null screenTexture renders sleek dark warm-carbon OLED glass
    this.rig = createWorkstationRig(STUDIO_STONE_PALETTE, null);
    this.rig.parts.power_cable.visible = false;
    this.scene.add(this.rig.root);

    // Upper-left warm studio key + obsidian metallic bounce + champagne rim highlight
    const isMobileInit = window.innerWidth <= 860;
    const shadowRes = isMobileInit ? 512 : 1024;
    const key = new THREE.DirectionalLight('#FFF8ED', 2.65);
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

    const hemi = new THREE.HemisphereLight('#FFFDF8', '#1c202b', 1.05);
    this.scene.add(hemi);

    const rim = new THREE.DirectionalLight('#F5C97B', 0.95);
    rim.position.set(7, 9, 6);
    this.scene.add(rim);

    // Seamless ShadowMaterial tabletop tuned for Smoked-Obsidian studio spotlight
    this.shadowGeo = new THREE.PlaneGeometry(24, 14);
    this.shadowMat = new THREE.ShadowMaterial({
      color: new THREE.Color('#040508'),
      opacity: 0.48,
    });
    const floor = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.arrangeKnollingParts(false);
    this.handleResize();

    // Repaint once fonts ("Satoshi" + "JetBrains Mono") finish loading for crisp PCB & plaque text
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!this.disposed) {
          this.applyCameraAndRender(false);
        }
      });
    }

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
      // Museum-grade 2-row studio knolling grid at 1:1 true scale (0 overlaps, min gap >= 0.40, flush y = 0)
      // Row 1 (upper): Monitor back shell + L-stand, front bezel, OLED panel, Motherboard, RF Dipole
      p.monitor_back_shell.position.set(-5.1, 0.1, -1.05);
      p.monitor_back_shell.rotation.set(Math.PI / 2, 0, 0);

      p.monitor_front_bezel.position.set(-1.45, 0.044, -1.65);
      p.monitor_front_bezel.rotation.set(-Math.PI / 2, 0, 0);

      p.display_module.position.set(2.15, 0.017, -1.65);
      p.display_module.rotation.set(-Math.PI / 2, 0, 0);

      p.motherboard_module.position.set(4.95, 0.02, -1.65);
      p.motherboard_module.rotation.set(0, 0, 0);

      p.rf_antenna.position.set(6.4, 0.08, -2.45);
      p.rf_antenna.rotation.set(Math.PI / 2, 0, 0);

      // Row 2 (lower): SFF chassis tub, 65% Keyboard, 1:1 Glass lid, Dual-fan GPU, RF card, NVMe, GaN PSU
      p.chassis_tub.position.set(-5.1, 0.0, 1.35);
      p.chassis_tub.rotation.set(0, 0, 0);

      p.keyboard_module.position.set(-1.8, 0.049, 1.35);
      p.keyboard_module.rotation.set(0.095, 0, 0);

      p.glass_panel.visible = true;
      p.glass_panel.position.set(0.75, 0.021, 1.35);
      p.glass_panel.rotation.set(0, Math.PI / 2, 0);
      p.glass_panel.scale.setScalar(1.0);

      p.gpu_module.position.set(2.75, 0.094, 1.35);
      p.gpu_module.rotation.set(0, 0, 0);

      p.rf_module.position.set(4.3, 0.018, 1.35);
      p.rf_module.rotation.set(0, 0, 0);

      p.nvme_blade.position.set(5.22, 0.035, 1.35);
      p.nvme_blade.rotation.set(-Math.PI / 2, 0, 0);

      p.psu_block.position.set(6.22, 0.18, 1.35);
      p.psu_block.rotation.set(0, 0, 0);
    } else {
      // Zero-overlap 3-row centered knolling layout on mobile (all 12 parts visible, min gap >= 0.43, flush y = 0)
      // Row 1 (top): monitor_back_shell, display_module, psu_block, nvme_blade, rf_antenna
      p.monitor_back_shell.position.set(-2.65, 0.1, -1.65);
      p.monitor_back_shell.rotation.set(Math.PI / 2, 0, 0);

      p.display_module.position.set(0.95, 0.017, -2.15);
      p.display_module.rotation.set(-Math.PI / 2, 0, 0);

      p.psu_block.position.set(3.38, 0.18, -2.65);
      p.psu_block.rotation.set(0, 0, 0);

      p.nvme_blade.position.set(3.35, 0.035, -1.55);
      p.nvme_blade.rotation.set(-Math.PI / 2, 0, 0);

      p.rf_antenna.position.set(4.18, 0.08, -2.95);
      p.rf_antenna.rotation.set(Math.PI / 2, 0, 0);

      // Row 2 (middle): monitor_front_bezel, motherboard_module, rf_module, gpu_module
      p.monitor_front_bezel.position.set(-2.65, 0.044, 0.85);
      p.monitor_front_bezel.rotation.set(-Math.PI / 2, 0, 0);

      p.motherboard_module.position.set(0.22, 0.02, 0.65);
      p.motherboard_module.rotation.set(0, 0, 0);

      p.rf_module.position.set(1.8, 0.018, 0.65);
      p.rf_module.rotation.set(0, 0, 0);

      p.gpu_module.position.set(3.4, 0.094, 0.65);
      p.gpu_module.rotation.set(0, 0, 0);

      // Row 3 (bottom): chassis_tub, keyboard_module, smoked glass lid
      p.chassis_tub.position.set(-2.65, 0.0, 3.15);
      p.chassis_tub.rotation.set(0, 0, 0);

      p.keyboard_module.position.set(0.45, 0.049, 2.95);
      p.keyboard_module.rotation.set(0.095, 0, 0);

      p.glass_panel.visible = true;
      p.glass_panel.position.set(3.22, 0.021, 2.95);
      p.glass_panel.rotation.set(0, 0, 0);
      p.glass_panel.scale.setScalar(0.72);
    }

    // Align the 8 precision hex screws laid flat in a neat horizontal channel (zero floor clip)
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 8; i++) {
      dummy.position.set(compact ? 2.35 + i * 0.24 : 3.9 + i * 0.22, 0.05, compact ? 1.75 : 0.05);
      dummy.rotation.set(Math.PI / 2, 0, 0);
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
    this.arrangeKnollingParts(compact);

    // Cap DPR to 1.5 desktop / 1.25 mobile
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.5));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    // Auto-distance dead-centered overhead camera fitting exact X and Z bounds with studio margins
    const targetSpanX = compact ? 8.8 : 13.4;
    const targetSpanZ = compact ? 8.0 : 6.1;
    const vTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) * 0.5);
    const hTan = vTan * aspect;
    const distX = (targetSpanX * 0.57) / Math.max(0.12, hTan);
    const distZ = (targetSpanZ * 0.62) / Math.max(0.12, vTan);
    const distY = Math.max(compact ? 25.0 : 21.5, distX, distZ);
    this.baseCamX = compact ? 0.0 : -0.11;
    this.baseCamY = distY;
    this.lookX = this.baseCamX;
    this.lookZ = compact ? 0.11 : -0.28;
    this.baseCamZ = this.lookZ + (compact ? 0.42 : 0.36);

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
