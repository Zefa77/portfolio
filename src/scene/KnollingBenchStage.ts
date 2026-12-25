import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ATELIER_COBALT_PALETTE, type WorkstationRig } from './types';
import { createWorkstationRig } from './geometry/partsFactory';

/**
 * Overhead Studio Knolling Bench Renderer ("The rest of the bench").
 * Imports the exact same createWorkstationRig() parts factory as the Hero Stage,
 * laying every hardware component flat in 2 precision rows on the Atelier Cobalt tabletop.
 * Automatically pauses rAF via IntersectionObserver when scrolled out of view.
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
  private inView = false;
  private disposed = false;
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
    this.host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    // Telecentric 18-deg telephoto overhead lens (matches macro studio knolling photography)
    this.camera = new THREE.PerspectiveCamera(18, 2.0, 1, 60);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.6;

    // Exact same hardware rig — null screenTexture renders sleek dark obsidian OLED glass
    this.rig = createWorkstationRig(ATELIER_COBALT_PALETTE, null);
    this.rig.parts.power_cable.visible = false;
    this.scene.add(this.rig.root);

    // Upper-left crisp studio softbox + subtle cobalt tabletop bounce
    const key = new THREE.DirectionalLight('#FFF8F0', 2.45);
    key.position.set(-7.5, 16, -5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -8.5;
    key.shadow.camera.right = 8.5;
    key.shadow.camera.top = 5.5;
    key.shadow.camera.bottom = -5.5;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 2.8;
    this.scene.add(key);

    const hemi = new THREE.HemisphereLight('#FFFFFF', ATELIER_COBALT_PALETTE.studioDay, 0.85);
    this.scene.add(hemi);

    const rim = new THREE.DirectionalLight('#E4EEFF', 0.72);
    rim.position.set(7, 10, 6);
    this.scene.add(rim);

    // Seamless ShadowMaterial tabletop
    this.shadowGeo = new THREE.PlaneGeometry(24, 14);
    this.shadowMat = new THREE.ShadowMaterial({
      color: new THREE.Color(ATELIER_COBALT_PALETTE.shadowTint),
      opacity: 0.28,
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
        if (this.inView) {
          this.startLoop();
        } else {
          this.stopLoop();
        }
      },
      { rootMargin: '120px 0px' },
    );
    this.intersectionObserver.observe(this.host);

    // Draw initial crisp frame immediately
    this.renderer.render(this.scene, this.camera);
  }

  private arrangeKnollingParts(compact: boolean): void {
    const p = this.rig.parts;

    if (!compact) {
      // Crisp 2-row studio knolling grid on desktop
      // Row 1 (z = -1.35): Monitor back shell, front bezel, OLED panel, Motherboard, Glass panel
      p.monitor_back_shell.position.set(-4.95, 0.28, -1.35);
      p.monitor_back_shell.rotation.set(Math.PI / 2, 0, 0);

      p.monitor_front_bezel.position.set(-1.35, 0.08, -1.35);
      p.monitor_front_bezel.rotation.set(-Math.PI / 2, 0, 0);

      p.display_module.position.set(2.15, 0.06, -1.35);
      p.display_module.rotation.set(-Math.PI / 2, 0, 0);

      p.motherboard_module.position.set(4.88, 0.05, -1.35);
      p.motherboard_module.rotation.set(0, 0, 0);

      // Row 2 (z = +1.15): Hollow SFF chassis tub, 65% Keyboard, Dual-fan GPU, NVMe blade, RF card, PSU, Dipole antenna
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
      // Tighter centered knolling layout on mobile
      p.monitor_back_shell.position.set(-2.2, 0.28, -1.9);
      p.monitor_back_shell.rotation.set(Math.PI / 2, 0, 0);

      p.display_module.position.set(1.5, 0.06, -1.9);
      p.display_module.rotation.set(-Math.PI / 2, 0, 0);

      p.monitor_front_bezel.position.set(-1.7, 0.08, 0.2);
      p.monitor_front_bezel.rotation.set(-Math.PI / 2, 0, 0);

      p.motherboard_module.position.set(1.2, 0.05, 0.2);
      p.motherboard_module.rotation.set(0, 0, 0);

      p.rf_module.position.set(2.7, 0.04, 0.2);
      p.rf_module.rotation.set(0, 0, 0);

      p.chassis_tub.position.set(-2.35, 0.0, 2.05);
      p.chassis_tub.rotation.set(0, 0, 0);

      p.keyboard_module.position.set(0.65, 0.0, 2.05);
      p.keyboard_module.rotation.set(0, 0, 0);

      p.gpu_module.position.set(2.9, 0.11, 2.05);
      p.gpu_module.rotation.set(0, Math.PI / 2, 0);

      p.glass_panel.visible = false;
      p.nvme_blade.position.set(-3.3, 0.06, 0.2);
      p.nvme_blade.rotation.set(-Math.PI / 2, 0, 0);
      p.psu_block.position.set(3.2, 0.2, -1.9);
      p.rf_antenna.position.set(3.9, 0.08, -2.5);
      p.rf_antenna.rotation.set(Math.PI / 2, 0, 0);
    }

    // Align the 8 precision hex screws in a neat horizontal row
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 8; i++) {
      dummy.position.set(compact ? -1.4 + i * 0.22 : 4.2 + i * 0.22, 0.05, compact ? -0.9 : 0.0);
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

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    // Auto-distance overhead camera so all knolling rows fit cleanly with studio margin on all 4 edges
    const targetSpanX = compact ? 10.6 : 15.6;
    const vTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) * 0.5);
    const hTan = vTan * aspect;
    const distY = Math.max(compact ? 22.0 : 21.5, (targetSpanX * 0.56) / Math.max(0.12, hTan));
    this.camera.position.set(compact ? 0.2 : 0.45, distY, 0.2);
    this.camera.lookAt(compact ? 0.2 : 0.45, 0, -0.22);
    this.renderer.render(this.scene, this.camera);
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    const rect = this.host.getBoundingClientRect();
    this.pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
  };

  private onPointerLeave = (): void => {
    this.pointerX = 0;
    this.pointerY = 0;
  };

  private startLoop(): void {
    if (this.disposed || this.rafId !== null) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private tick = (now: number): void => {
    if (this.disposed || !this.inView) {
      this.rafId = null;
      return;
    }
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (!this.reducedMotionQuery.matches) {
      for (const rotor of this.rig.spinningFans) {
        const dir = (rotor.userData.spinDir as number) || 1;
        rotor.rotation.z += dt * 1.4 * dir;
      }
      const a = 1 - Math.exp(-5 * dt);
      this.smoothX += (this.pointerX - this.smoothX) * a;
      this.smoothY += (this.pointerY - this.smoothY) * a;
      this.rig.root.rotation.z = -this.smoothX * 0.015;
      this.rig.root.rotation.x = this.smoothY * 0.015;
    }

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame(this.tick);
  };

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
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
