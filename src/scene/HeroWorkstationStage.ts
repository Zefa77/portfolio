import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { HardwareSlotId } from '../data/projects';
import { ATELIER_COBALT_PALETTE, type PinAnchorSpec, type WorkstationRig } from './types';
import { createWorkstationRig } from './geometry/partsFactory';
import { createRadialGlowTexture } from './textures/proceduralPbr';
import { createScreenRenderer, type ScreenRenderer } from './textures/screenRenderer';
import {
  createTimelineState,
  evaluateTimeline,
  type BeatId,
  type PartName,
} from './choreography/timeline';

export interface StageDomBindings {
  trackEl: HTMLElement;
  canvasHostEl: HTMLElement;
  nightBackdropEl: HTMLElement;
  progressBarEl: HTMLElement;
  wallTitleEl: HTMLElement;
  openingEl: HTMLElement;
  explodedCaptionEl: HTMLElement;
  nightOverlayEl: HTMLElement;
  screenHitboxEl: HTMLElement;
  sceneEls: Map<string, HTMLElement>;
  pinEls: Map<HardwareSlotId, HTMLElement>;
}

export interface HeroStageCallbacks {
  onKeyTypedFrom3D?: (char: string) => void;
  onWebGLContextLost?: () => void;
}

export const PIN_SPECS: PinAnchorSpec[] = [
  {
    slotId: 'display_module',
    slug: 'foxback',
    label: 'Foxback',
    anchorLocal: new THREE.Vector3(-0.15, 0.35, 0.06),
    dir: 'up',
    stemPx: 58,
    targetT: 0.3,
  },
  {
    slotId: 'motherboard_module',
    slug: 'lynxpace',
    label: 'Lynxpace',
    anchorLocal: new THREE.Vector3(0.0, 0.14, 0.0),
    dir: 'up',
    stemPx: 58,
    targetT: 0.42,
  },
  {
    slotId: 'gpu_module',
    slug: 'cozy-twilight-globe',
    label: 'Twilight Globe',
    anchorLocal: new THREE.Vector3(0.0, 0.14, 0.0),
    dir: 'up',
    stemPx: 46,
    targetT: 0.54,
  },
  {
    slotId: 'rf_module',
    slug: 'ghostcheck',
    label: 'Ghostcheck',
    anchorLocal: new THREE.Vector3(0.0, 0.12, 0.0),
    dir: 'down',
    stemPx: 54,
    targetT: 0.66,
  },
  {
    slotId: 'keyboard_module',
    slug: 'vocab-ai',
    label: 'Vocab AI',
    anchorLocal: new THREE.Vector3(0.0, 0.16, 0.0),
    dir: 'down',
    stemPx: 56,
    targetT: 0.78,
  },
];

export class HeroWorkstationStage {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private screenRenderer: ScreenRenderer;
  private rig: WorkstationRig;

  // Lighting & Grounding
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private screenSpillLight: THREE.PointLight;
  private shadowMat: THREE.ShadowMaterial;
  private contactAoMat: THREE.MeshBasicMaterial;
  private nightSpillMat: THREE.MeshBasicMaterial;
  private extraGeos: THREE.BufferGeometry[] = [];
  private extraMats: THREE.Material[] = [];
  private extraTex: THREE.Texture[] = [];

  // Imperative loop & scroll state
  private bindings: StageDomBindings;
  private callbacks: HeroStageCallbacks;
  private reducedMotionQuery: MediaQueryList;
  private trackTop = 0;
  private trackScrollable = 1;
  private viewportW = 1440;
  private viewportH = 900;
  private targetProgress = 0;
  private currentProgress = 0;
  private pointerX = 0;
  private pointerY = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsedSec = 0;
  private lastBeat: BeatId | null = null;
  private lastFilm: 'day' | 'night' = 'day';
  private lastPast = false;
  private isInView = true;
  private disposed = false;

  // Scratch allocations (0 GC per frame)
  private timelineOut = createTimelineState();
  private screwDummy = new THREE.Object3D();
  private spinQuat = new THREE.Quaternion();
  private tmpVec = new THREE.Vector3();
  private tmpNdc = new THREE.Vector3();
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private lastPinCoords = new Map<HardwareSlotId, { x: number; y: number; visible: boolean }>();

  private resizeObserver: ResizeObserver;
  private intersectionObserver: IntersectionObserver;

  private dayKeyColor = new THREE.Color('#FFF8F0');
  private nightKeyColor = new THREE.Color('#BDD4FA');
  private dayRimColor = new THREE.Color('#E4EEFF');
  private nightRimColor = new THREE.Color('#9BF8F2');
  private dayHemiSky = new THREE.Color('#FFFFFF');
  private nightHemiSky = new THREE.Color('#223354');
  private dayHemiGround = new THREE.Color(ATELIER_COBALT_PALETTE.studioDay);
  private nightHemiGround = new THREE.Color(ATELIER_COBALT_PALETTE.studioNight);

  constructor(bindings: StageDomBindings, callbacks: HeroStageCallbacks = {}) {
    this.bindings = bindings;
    this.callbacks = callbacks;
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    // 1. Renderer (transparent alpha = zero-seam blend with CSS Atelier Cobalt studio)
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.bindings.canvasHostEl.appendChild(this.renderer.domElement);

    // 2. Scene, Camera & Procedural Studio Environment Reflections
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 80);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.62;

    // 3. Procedural 3D ZEFA-01 Workstation & Live OLED Screen
    this.screenRenderer = createScreenRenderer();
    this.rig = createWorkstationRig(ATELIER_COBALT_PALETTE, this.screenRenderer.texture);
    this.scene.add(this.rig.root);

    // 4. Four-Light Studio Rig (Day <-> Night continuous interpolation)
    const isMobileInit = window.innerWidth <= 860;
    this.keyLight = new THREE.DirectionalLight('#FFF8F0', 2.35);
    this.keyLight.position.set(-5.5, 8.5, 6.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(isMobileInit ? 1024 : 2048, isMobileInit ? 1024 : 2048);
    this.keyLight.shadow.camera.left = -5.5;
    this.keyLight.shadow.camera.right = 5.5;
    this.keyLight.shadow.camera.top = 5.5;
    this.keyLight.shadow.camera.bottom = -5.5;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 26;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.024;
    this.keyLight.shadow.radius = 3.2;
    this.scene.add(this.keyLight);

    this.hemiLight = new THREE.HemisphereLight('#FFFFFF', ATELIER_COBALT_PALETTE.studioDay, 0.88);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight('#E4EEFF', 1.18);
    this.rimLight.position.set(6.0, 5.2, -5.5);
    this.scene.add(this.rimLight);

    this.screenSpillLight = new THREE.PointLight(ATELIER_COBALT_PALETTE.accentGlow, 0, 6.2, 1.65);
    this.screenSpillLight.position.set(0.0, 1.12, 0.85);
    this.scene.add(this.screenSpillLight);

    // 5. Shadow Catcher Desk + Contact AO + Night Screen Spill Plane
    const deskGeo = new THREE.PlaneGeometry(24, 20);
    this.extraGeos.push(deskGeo);
    this.shadowMat = new THREE.ShadowMaterial({
      color: new THREE.Color(ATELIER_COBALT_PALETTE.shadowTint),
      opacity: 0.28,
    });
    this.extraMats.push(this.shadowMat);
    const deskPlane = new THREE.Mesh(deskGeo, this.shadowMat);
    deskPlane.rotation.x = -Math.PI / 2;
    deskPlane.position.y = 0;
    deskPlane.receiveShadow = true;
    this.scene.add(deskPlane);

    const aoTex = createRadialGlowTexture('rgba(4, 14, 58, 0.42)', 'rgba(4, 14, 58, 0)');
    this.extraTex.push(aoTex);
    const aoGeo = new THREE.PlaneGeometry(4.4, 3.6);
    this.extraGeos.push(aoGeo);
    this.contactAoMat = new THREE.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.extraMats.push(this.contactAoMat);
    const aoPlane = new THREE.Mesh(aoGeo, this.contactAoMat);
    aoPlane.rotation.x = -Math.PI / 2;
    aoPlane.position.set(0, 0.002, 0.25);
    this.scene.add(aoPlane);

    const spillTex = createRadialGlowTexture('rgba(56, 242, 230, 0.36)', 'rgba(56, 242, 230, 0)');
    this.extraTex.push(spillTex);
    const spillGeo = new THREE.PlaneGeometry(4.8, 3.8);
    this.extraGeos.push(spillGeo);
    this.nightSpillMat = new THREE.MeshBasicMaterial({
      map: spillTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.extraMats.push(this.nightSpillMat);
    const spillPlane = new THREE.Mesh(spillGeo, this.nightSpillMat);
    spillPlane.rotation.x = -Math.PI / 2;
    spillPlane.position.set(0, 0.004, 0.65);
    this.scene.add(spillPlane);

    // 6. Bind Listeners & Observers
    this.measureLayout();
    this.syncScrollTarget();
    this.currentProgress = this.targetProgress;

    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', this.onResize, { passive: true });
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    this.renderer.domElement.addEventListener('pointerdown', this.onCanvasPointerDown);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost, false);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.resizeObserver = new ResizeObserver(() => this.measureLayout());
    this.resizeObserver.observe(this.bindings.trackEl);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        this.isInView = Boolean(entry?.isIntersecting);
        if (this.isInView && !document.hidden) this.wakeLoop();
      },
      { rootMargin: '120px 0px' },
    );
    this.intersectionObserver.observe(this.bindings.trackEl);

    // Paint initial frame synchronously so hero is instant on first paint
    this.renderFrame(0.016);
    this.wakeLoop();
  }

  public setTerminalState(lines: string[], input: string): void {
    this.screenRenderer.setTerminalState(lines, input);
    this.wakeLoop();
  }

  public pressKeyByCode(code: string): void {
    this.rig.keyboard.pressKeyByCode(code);
    this.wakeLoop();
  }

  public scrollToProgress(progress: number, opts?: { instant?: boolean }): void {
    this.measureLayout();
    const clamped = Math.max(0, Math.min(1, progress));
    const y = Math.round(this.trackTop + clamped * this.trackScrollable);
    const instant = opts?.instant || this.reducedMotionQuery.matches;
    window.scrollTo({ top: y, behavior: instant ? 'auto' : 'smooth' });
  }

  private measureLayout = (): void => {
    const rect = this.bindings.trackEl.getBoundingClientRect();
    this.trackTop = rect.top + window.scrollY;
    this.viewportW = Math.max(320, this.bindings.canvasHostEl.clientWidth || window.innerWidth);
    this.viewportH = Math.max(320, this.bindings.canvasHostEl.clientHeight || window.innerHeight);
    this.trackScrollable = Math.max(1, this.bindings.trackEl.offsetHeight - this.viewportH);

    const isMobile = this.viewportW <= 860;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.viewportW, this.viewportH, false);
    this.camera.aspect = this.viewportW / this.viewportH;
    this.camera.updateProjectionMatrix();
    this.syncScrollTarget();
  };

  private syncScrollTarget(): void {
    const raw = (window.scrollY - this.trackTop) / this.trackScrollable;
    this.targetProgress = Math.max(0, Math.min(1, raw));

    const past = window.scrollY > this.trackTop + this.trackScrollable + this.viewportH * 0.22;
    if (past !== this.lastPast) {
      this.lastPast = past;
      document.documentElement.dataset.past = past ? 'true' : 'false';
    }
  }

  private onScroll = (): void => {
    this.syncScrollTarget();
    this.wakeLoop();
  };

  private onResize = (): void => {
    this.measureLayout();
    this.wakeLoop();
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    this.pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    this.pointerY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
  };

  private onCanvasPointerDown = (e: PointerEvent): void => {
    if (this.lastBeat !== 'night' && this.lastBeat !== 'vocab-ai') return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.rig.keyboard.keycapsMesh, false);
    const hit = hits[0];
    if (hit && hit.instanceId !== undefined) {
      const ch = this.rig.keyboard.pressKeyByIndex(hit.instanceId);
      if (ch && this.lastBeat === 'night' && this.callbacks.onKeyTypedFrom3D) {
        this.callbacks.onKeyTypedFrom3D(ch);
      }
      this.wakeLoop();
    }
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.callbacks.onWebGLContextLost?.();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden && this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    } else if (!document.hidden && this.isInView) {
      this.lastTime = performance.now();
      this.wakeLoop();
    }
  };

  private wakeLoop(): void {
    if (this.disposed || this.rafId !== null || document.hidden) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    if (this.disposed || document.hidden) {
      this.rafId = null;
      return;
    }

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsedSec += dt;

    // Sleep GPU completely when user has scrolled past the sticky stage
    if (!this.isInView && Math.abs(this.targetProgress - this.currentProgress) < 0.0005) {
      this.rafId = null;
      return;
    }

    this.renderFrame(dt);
    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderFrame(dt: number): void {
    const reduced = this.reducedMotionQuery.matches;
    const isMobile = this.viewportW <= 860;
    const aspect = this.viewportW / Math.max(1, this.viewportH);

    // Delta-time clamped smooth scroll interpolation
    const alpha = reduced ? 1 : 1 - Math.exp(-11 * dt);
    this.currentProgress += (this.targetProgress - this.currentProgress) * alpha;
    if (Math.abs(this.targetProgress - this.currentProgress) < 0.0001) {
      this.currentProgress = this.targetProgress;
    }

    // Subtle damped mouse parallax (desktop only)
    const pAlpha = reduced || isMobile ? 1 : 1 - Math.exp(-5 * dt);
    this.smoothPointerX += (isMobile ? 0 : this.pointerX - this.smoothPointerX) * pAlpha;
    this.smoothPointerY += (isMobile ? 0 : this.pointerY - this.smoothPointerY) * pAlpha;

    // Evaluate timeline choreography
    const ev = evaluateTimeline(
      this.currentProgress,
      this.elapsedSec,
      aspect,
      isMobile,
      reduced,
      this.timelineOut,
    );

    // Apply 12 part transforms
    (Object.keys(ev.partPoses) as PartName[]).forEach((partName) => {
      const grp = this.rig.parts[partName];
      const pose = ev.partPoses[partName];
      grp.position.copy(pose.pos);
      grp.rotation.copy(pose.rot);
    });

    // Apply 8 hex screws extraction & 720-deg spin
    const sf = ev.screwFactor;
    const screwVisible = sf < 0.99;
    this.rig.screwsMesh.visible = screwVisible || ev.explodeFactor < 0.25;
    this.rig.screwBaseTransforms.forEach((base, idx) => {
      this.screwDummy.position.copy(base.pos).addScaledVector(base.axis, sf * 1.18);
      if (ev.explodeFactor > 0.35) {
        // Tuck screws subtly out of sight during close-ups
        this.screwDummy.scale.setScalar(Math.max(0.001, 1 - (ev.explodeFactor - 0.35) * 1.6));
      } else {
        this.screwDummy.scale.setScalar(1);
      }
      this.spinQuat.setFromAxisAngle(base.axis, sf * Math.PI * 4);
      this.screwDummy.quaternion.copy(this.spinQuat).multiply(base.quat);
      this.screwDummy.updateMatrix();
      this.rig.screwsMesh.setMatrixAt(idx, this.screwDummy.matrix);
    });
    this.rig.screwsMesh.instanceMatrix.needsUpdate = true;

    // Live spinning cooling fans & blinking OSINT TX LED
    if (!reduced) {
      for (const rotor of this.rig.spinningFans) {
        const dir = (rotor.userData.spinDir as number) || 1;
        const baseSpeed = (rotor.userData.spinBase as number) || 2.5;
        rotor.rotation.z += dt * baseSpeed * dir * ev.fanBoost;
      }
      this.rig.txLedMaterial.emissiveIntensity = 0.8 + Math.abs(Math.sin(this.elapsedSec * 4.5)) * 1.6;
    }

    // Keyboard ripple during Vocab AI close-up + key depression decay
    if (ev.keyboardRipple) {
      this.rig.keyboard.triggerRipple(this.elapsedSec);
    } else {
      this.rig.keyboard.update(dt);
    }

    // Power cable & desk contact shadow opacity
    this.rig.powerCableMaterial.opacity = ev.cableOpacity;
    this.rig.parts.power_cable.visible = ev.cableOpacity > 0.02;
    this.contactAoMat.opacity = 0.72 * ev.groundedWeight;

    // Continuous Day <-> Night lighting crossfade
    const nm = ev.nightMix;
    this.keyLight.intensity = 2.35 + (0.28 - 2.35) * nm;
    this.keyLight.color.copy(this.dayKeyColor).lerp(this.nightKeyColor, nm);
    this.hemiLight.intensity = 0.88 + (0.14 - 0.88) * nm;
    this.hemiLight.color.copy(this.dayHemiSky).lerp(this.nightHemiSky, nm);
    this.hemiLight.groundColor.copy(this.dayHemiGround).lerp(this.nightHemiGround, nm);
    this.rimLight.intensity = 1.18 + (0.95 - 1.18) * nm;
    this.rimLight.color.copy(this.dayRimColor).lerp(this.nightRimColor, nm);
    this.screenSpillLight.intensity = 3.6 * nm;
    this.nightSpillMat.opacity = 0.45 * nm;
    this.shadowMat.opacity = 0.28 * (1 - nm * 0.55);
    this.scene.environmentIntensity = 0.62 + (0.16 - 0.62) * nm;
    this.renderer.toneMappingExposure = 1.08 + (0.98 - 1.08) * nm;

    // Night CSS backdrop fade + theme-color sync (threshold gated)
    this.bindings.nightBackdropEl.style.opacity = nm.toFixed(3);
    const filmState: 'day' | 'night' = nm >= 0.45 ? 'night' : 'day';
    if (filmState !== this.lastFilm) {
      this.lastFilm = filmState;
      document.documentElement.dataset.film = filmState;
      const meta = document.getElementById('meta-theme-color');
      if (meta) {
        meta.setAttribute(
          'content',
          filmState === 'night'
            ? ATELIER_COBALT_PALETTE.studioNight
            : ATELIER_COBALT_PALETTE.studioDay,
        );
      }
    }

    // OLED dynamic screen mode
    if (ev.beat === 'foxback') {
      this.screenRenderer.setMode('foxback');
      this.rig.screenMaterial.emissiveIntensity = 1.02;
    } else if (nm > 0.35 || ev.beat === 'night') {
      this.screenRenderer.setMode('night');
      this.rig.screenMaterial.emissiveIntensity = 1.15;
    } else {
      this.screenRenderer.setMode('hero');
      this.rig.screenMaterial.emissiveIntensity = 0.92;
    }
    this.screenRenderer.update(this.elapsedSec);

    // Apply Camera + Subtle Parallax
    const parallaxScale = reduced || isMobile ? 0 : 0.14;
    this.camera.position.set(
      ev.cameraPos.x + this.smoothPointerX * parallaxScale,
      ev.cameraPos.y - this.smoothPointerY * parallaxScale * 0.6,
      ev.cameraPos.z,
    );
    if (Math.abs(this.camera.fov - ev.cameraFov) > 0.05) {
      this.camera.fov = ev.cameraFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(ev.cameraLookAt);

    // Progress rail (composite-only scaleX)
    this.bindings.progressBarEl.style.transform = `scaleX(${this.currentProgress.toFixed(4)})`;

    // Render 3D scene
    this.renderer.render(this.scene, this.camera);

    // Project 5 Exploded Pins directly via transform: translate3d()
    const pinsVisible = ev.pinOpacity > 0.08;
    for (const spec of PIN_SPECS) {
      const el = this.bindings.pinEls.get(spec.slotId);
      if (!el) continue;
      const prev = this.lastPinCoords.get(spec.slotId);
      if (!pinsVisible) {
        if (!prev || prev.visible) {
          el.dataset.visible = 'false';
          this.lastPinCoords.set(spec.slotId, { x: prev?.x ?? 0, y: prev?.y ?? 0, visible: false });
        }
        continue;
      }

      const grp = this.rig.parts[spec.slotId];
      grp.updateWorldMatrix(true, false);
      this.tmpVec.copy(spec.anchorLocal).applyMatrix4(grp.matrixWorld);
      this.tmpNdc.copy(this.tmpVec).project(this.camera);

      const rawX = (this.tmpNdc.x * 0.5 + 0.5) * this.viewportW;
      const rawY = (-this.tmpNdc.y * 0.5 + 0.5) * this.viewportH;
      const x = Math.max(68, Math.min(this.viewportW - 68, rawX));
      const y = Math.max(76, Math.min(this.viewportH - 92, rawY));

      if (!prev || !prev.visible) {
        el.dataset.visible = 'true';
      }
      if (!prev || Math.abs(prev.x - x) >= 0.35 || Math.abs(prev.y - y) >= 0.35) {
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        this.lastPinCoords.set(spec.slotId, { x, y, visible: true });
      }
    }

    // Project Night OLED screen hitbox for click-to-focus terminal
    const nightInteractive = ev.beat === 'night';
    this.bindings.screenHitboxEl.dataset.active = nightInteractive ? 'true' : 'false';
    if (nightInteractive) {
      this.rig.screenQuadMesh.updateWorldMatrix(true, false);
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      const corners = [
        [-1.42, -0.83, 0],
        [1.42, -0.83, 0],
        [-1.42, 0.83, 0],
        [1.42, 0.83, 0],
      ];
      for (const [cx, cy, cz] of corners) {
        this.tmpVec.set(cx!, cy!, cz!).applyMatrix4(this.rig.screenQuadMesh.matrixWorld);
        this.tmpNdc.copy(this.tmpVec).project(this.camera);
        const sx = (this.tmpNdc.x * 0.5 + 0.5) * this.viewportW;
        const sy = (-this.tmpNdc.y * 0.5 + 0.5) * this.viewportH;
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
      }
      this.bindings.screenHitboxEl.style.left = `${minX.toFixed(0)}px`;
      this.bindings.screenHitboxEl.style.top = `${minY.toFixed(0)}px`;
      this.bindings.screenHitboxEl.style.width = `${Math.max(40, maxX - minX).toFixed(0)}px`;
      this.bindings.screenHitboxEl.style.height = `${Math.max(40, maxY - minY).toFixed(0)}px`;
    }

    // Discrete Beat DOM flips ONLY when beat transitions (~8 times across whole scroll!)
    if (ev.beat !== this.lastBeat) {
      this.lastBeat = ev.beat;
      const isHero = ev.beat === 'hero';
      this.bindings.wallTitleEl.dataset.active = isHero ? 'true' : 'false';
      this.bindings.openingEl.dataset.active = isHero ? 'true' : 'false';
      this.bindings.explodedCaptionEl.dataset.active = ev.beat === 'exploded' ? 'true' : 'false';
      this.bindings.nightOverlayEl.dataset.active = ev.beat === 'night' ? 'true' : 'false';

      this.bindings.sceneEls.forEach((el, slug) => {
        el.dataset.active = slug === ev.beat ? 'true' : 'false';
      });
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.onCanvasPointerDown);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();

    this.rig.dispose();
    this.screenRenderer.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.extraGeos.forEach((g) => g.dispose());
    this.extraMats.forEach((m) => m.dispose());
    this.extraTex.forEach((t) => t.dispose());
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
