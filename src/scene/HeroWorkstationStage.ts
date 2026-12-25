import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { HardwareSlotId } from '../data/projects';
import {
  STUDIO_STONE_PALETTE,
  type PinAnchorSpec,
  type PinnedSlotId,
  type WorkstationRig,
} from './types';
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
  onComponentClick?: (slug: string) => void;
  onComponentHover?: (slug: string | null) => void;
  onBeatChange?: (beat: BeatId) => void;
  onAutoTourChange?: (active: boolean) => void;
  onWebGLContextLost?: () => void;
}

export const PIN_SPECS: PinAnchorSpec[] = [
  {
    slotId: 'display_module',
    slug: 'foxback',
    label: 'Foxback',
    subtitle: 'Agent Meltdown Guard',
    anchorLocal: new THREE.Vector3(-0.2, 0.55, 0.04),
    dir: 'up',
    stemPx: 54,
    targetT: 0.3,
  },
  {
    slotId: 'motherboard_module',
    slug: 'lynxpace',
    label: 'Lynxpace',
    subtitle: 'Live ETA Engine',
    anchorLocal: new THREE.Vector3(0.05, 0.14, -0.35),
    dir: 'up',
    stemPx: 54,
    targetT: 0.45,
  },
  {
    slotId: 'rf_module',
    slug: 'ghostcheck',
    label: 'Ghostcheck',
    subtitle: '550-Site OSINT Audit',
    anchorLocal: new THREE.Vector3(0.08, 0.1, 0.25),
    dir: 'down',
    stemPx: 48,
    targetT: 0.6,
  },
  {
    slotId: 'keyboard_module',
    slug: 'vocab-ai',
    label: 'Vocab AI',
    subtitle: '0.8B Prompt Model',
    anchorLocal: new THREE.Vector3(-0.15, 0.14, 0.2),
    dir: 'down',
    stemPx: 50,
    targetT: 0.75,
  },
];

const MOBILE_PIN_STEM_PX: Record<PinnedSlotId, number> = {
  display_module: 62,
  motherboard_module: 34,
  rf_module: 34,
  keyboard_module: 62,
};

const PINNED_SLOTS: PinnedSlotId[] = [
  'display_module',
  'motherboard_module',
  'rf_module',
  'keyboard_module',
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
  private pointerActive = false;

  // Direct 3D hover & click state
  private hoveredSlot: PinnedSlotId | null = null;
  private hoverWeights: Record<PinnedSlotId, number> = {
    display_module: 0,
    motherboard_module: 0,
    rf_module: 0,
    keyboard_module: 0,
  };
  private pendingHoverNdc = new THREE.Vector2();
  private hoverCheckPending = false;
  private pointerDownPos = { x: 0, y: 0 };
  private pointerDownActive = false;

  // Smooth auto-tour state
  private autoTourActive = false;

  // Performance & demand-driven loop tracking
  private rafId: number | null = null;
  private lastTime = 0;
  private lastRenderNow = 0;
  private elapsedSec = 0;
  private lastShadowProgress = -1;
  private lastShadowUpdateSec = -10;
  private lastBeat: BeatId | null = null;
  private lastFilm: 'day' | 'night' = 'day';
  private lastPast = false;
  private lastNightOpacity = '';
  private lastProgressScale = '';
  private lastScreenBox = { x: -1, y: -1, w: -1, h: -1 };
  private isInView = true;
  private disposed = false;

  // Scratch allocations (0 GC per frame)
  private timelineOut = createTimelineState();
  private screwDummy = new THREE.Object3D();
  private spinQuat = new THREE.Quaternion();
  private tmpVec = new THREE.Vector3();
  private tmpNdc = new THREE.Vector3();
  private keycapRaycaster = new THREE.Raycaster();
  private componentRaycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private lastPinCoords = new Map<HardwareSlotId, { x: number; y: number; visible: boolean }>();
  private lastPinMobileMode: boolean | null = null;

  private resizeObserver: ResizeObserver;
  private intersectionObserver: IntersectionObserver;

  private dayKeyColor = new THREE.Color('#FFF9F0');
  private nightKeyColor = new THREE.Color('#F3DFC1');
  private dayRimColor = new THREE.Color('#F0ECE4');
  private nightRimColor = new THREE.Color('#F4C97A');
  private dayHemiSky = new THREE.Color('#FFFDF8');
  private nightHemiSky = new THREE.Color('#23242B');
  private dayHemiGround = new THREE.Color(STUDIO_STONE_PALETTE.studioDay);
  private nightHemiGround = new THREE.Color(STUDIO_STONE_PALETTE.studioNight);

  constructor(bindings: StageDomBindings, callbacks: HeroStageCallbacks = {}) {
    this.bindings = bindings;
    this.callbacks = callbacks;
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Component raycaster strictly tests layer-2 bounding hitboxes (48 triangles total!)
    this.componentRaycaster.layers.set(2);

    // 1. Renderer (transparent alpha = zero-seam blend with textured tactile Studio Stone)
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
    // Demand-driven shadow updates: recompute ONLY when parts/scroll actually move!
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.bindings.canvasHostEl.appendChild(this.renderer.domElement);

    // 2. Scene, Camera & Procedural Studio Environment Reflections
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 80);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.65;

    // 3. Procedural 3D ZEFA-01 Workstation & Live Warm-Carbon OLED Screen
    this.screenRenderer = createScreenRenderer();
    this.rig = createWorkstationRig(STUDIO_STONE_PALETTE, this.screenRenderer.texture);
    this.scene.add(this.rig.root);

    // 4. Four-Light Studio Rig (Warm Architectural Stone Day <-> Matte Carbon Night)
    const isMobileInit = window.innerWidth <= 860;
    const shadowRes = isMobileInit ? 512 : 1024;
    this.keyLight = new THREE.DirectionalLight('#FFF9F0', 2.45);
    this.keyLight.position.set(-5.5, 8.5, 6.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.keyLight.shadow.camera.left = -5.5;
    this.keyLight.shadow.camera.right = 5.5;
    this.keyLight.shadow.camera.top = 5.5;
    this.keyLight.shadow.camera.bottom = -5.5;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 26;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.026;
    this.keyLight.shadow.radius = 2.6;
    this.scene.add(this.keyLight);

    this.hemiLight = new THREE.HemisphereLight('#FFFDF8', STUDIO_STONE_PALETTE.studioDay, 0.92);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight('#F0ECE4', 1.15);
    this.rimLight.position.set(6.0, 5.2, -5.5);
    this.scene.add(this.rimLight);

    this.screenSpillLight = new THREE.PointLight(STUDIO_STONE_PALETTE.accentGlow, 0, 6.2, 1.65);
    this.screenSpillLight.position.set(0.0, 1.12, 0.85);
    this.scene.add(this.screenSpillLight);

    // 5. Shadow Catcher Desk + Warm Stone Contact AO + Warm Amber Night Spill
    const deskGeo = new THREE.PlaneGeometry(24, 20);
    this.extraGeos.push(deskGeo);
    this.shadowMat = new THREE.ShadowMaterial({
      color: new THREE.Color(STUDIO_STONE_PALETTE.shadowTint),
      opacity: 0.24,
    });
    this.extraMats.push(this.shadowMat);
    const deskPlane = new THREE.Mesh(deskGeo, this.shadowMat);
    deskPlane.rotation.x = -Math.PI / 2;
    deskPlane.position.y = 0;
    deskPlane.receiveShadow = true;
    this.scene.add(deskPlane);

    const aoTex = createRadialGlowTexture('rgba(42, 37, 29, 0.34)', 'rgba(42, 37, 29, 0)');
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

    const spillTex = createRadialGlowTexture('rgba(244, 201, 122, 0.28)', 'rgba(244, 201, 122, 0)');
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

    // Sync initial theme-color meta tag
    this.syncThemeColor('day');

    // 6. Bind Listeners & Observers
    this.measureLayout();
    this.syncScrollTarget();
    this.currentProgress = this.targetProgress;

    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', this.onResize, { passive: true });
    window.addEventListener('pointermove', this.onWindowPointerMove, { passive: true });
    window.addEventListener('wheel', this.onUserInterruptTour, { passive: true });
    window.addEventListener('touchstart', this.onUserInterruptTour, { passive: true });
    window.addEventListener('keydown', this.onUserKeyInterruptTour, { passive: true });

    this.renderer.domElement.addEventListener('pointermove', this.onCanvasPointerMove, {
      passive: true,
    });
    this.renderer.domElement.addEventListener('pointerleave', this.onCanvasPointerLeave, {
      passive: true,
    });
    this.renderer.domElement.addEventListener('pointerdown', this.onCanvasPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onCanvasPointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost, false);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.resizeObserver = new ResizeObserver(() => this.measureLayout());
    this.resizeObserver.observe(this.bindings.trackEl);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        this.isInView = Boolean(entry?.isIntersecting);
        if (this.isInView && !document.hidden) {
          this.wakeLoop();
        } else if (!this.isInView && this.rafId !== null) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
      },
      { rootMargin: '80px 0px' },
    );
    this.intersectionObserver.observe(this.bindings.trackEl);

    // Paint initial frame synchronously so hero is instant on first paint
    this.renderFrame(0.016);
    this.wakeLoop();

    // Wake loop once web fonts finish loading so repainted OLED & PCB textures render immediately
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!this.disposed) this.wakeLoop();
      });
    }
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
    this.stopAutoTour();
    this.measureLayout();
    const clamped = Math.max(0, Math.min(1, progress));
    const y = Math.round(this.trackTop + clamped * this.trackScrollable);
    const instant = opts?.instant || this.reducedMotionQuery.matches;
    window.scrollTo({ top: y, behavior: instant ? 'auto' : 'smooth' });
  }

  /** Focuses one of the 4 hardware modules by slug, optionally triggering its click callback */
  public focusComponent(slug: string, notifyClick = false): void {
    const spec = PIN_SPECS.find((p) => p.slug === slug);
    if (!spec) return;
    this.stopAutoTour();
    if (this.lastBeat !== spec.slug) {
      this.scrollToProgress(spec.targetT);
    }
    if (notifyClick) {
      this.callbacks.onComponentClick?.(spec.slug);
    }
    this.wakeLoop();
  }

  /** Highlights a 3D hardware module & pin when hovered from DOM controls (e.g. Exploded Dock) */
  public setHoveredSlotFromDom(slotId: PinnedSlotId | null): void {
    this.setHoveredSlot(slotId);
    this.wakeLoop();
  }

  /** Starts a gentle hands-free automatic tour through the disassembly and close-ups */
  public startAutoTour(): void {
    if (this.reducedMotionQuery.matches || this.autoTourActive) return;
    if (this.currentProgress >= 0.94) {
      this.measureLayout();
      window.scrollTo({ top: Math.round(this.trackTop), behavior: 'auto' });
      this.targetProgress = 0;
      this.currentProgress = 0;
    }
    this.autoTourActive = true;
    this.callbacks.onAutoTourChange?.(true);
    this.wakeLoop();
  }

  public stopAutoTour(): void {
    if (!this.autoTourActive) return;
    this.autoTourActive = false;
    this.callbacks.onAutoTourChange?.(false);
  }

  public toggleAutoTour(): boolean {
    if (this.autoTourActive) {
      this.stopAutoTour();
    } else {
      this.startAutoTour();
    }
    return this.autoTourActive;
  }

  public isAutoTourActive(): boolean {
    return this.autoTourActive;
  }

  private syncThemeColor(filmState: 'day' | 'night'): void {
    document.documentElement.dataset.film = filmState;
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute(
        'content',
        filmState === 'night'
          ? STUDIO_STONE_PALETTE.studioNight
          : STUDIO_STONE_PALETTE.studioDay,
      );
    }
  }

  private measureLayout = (): void => {
    const rect = this.bindings.trackEl.getBoundingClientRect();
    this.trackTop = rect.top + window.scrollY;
    this.viewportW = Math.max(320, this.bindings.canvasHostEl.clientWidth || window.innerWidth);
    this.viewportH = Math.max(320, this.bindings.canvasHostEl.clientHeight || window.innerHeight);
    this.trackScrollable = Math.max(1, this.bindings.trackEl.offsetHeight - this.viewportH);

    const isMobile = this.viewportW <= 860;
    // Cap DPR to 1.5 desktop / 1.25 mobile (~44-56% fewer shaded pixels vs 2x with crisp AA)
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.viewportW, this.viewportH, false);
    this.camera.aspect = this.viewportW / this.viewportH;
    this.camera.updateProjectionMatrix();
    this.renderer.shadowMap.needsUpdate = true;
    this.syncScrollTarget();
  };

  private syncScrollTarget(): void {
    const raw = (window.scrollY - this.trackTop) / this.trackScrollable;
    this.targetProgress = Math.max(0, Math.min(1, raw));

    const past = window.scrollY >= this.trackTop + this.trackScrollable - 4;
    if (past !== this.lastPast) {
      this.lastPast = past;
      document.documentElement.dataset.past = past ? 'true' : 'false';
      if (past) {
        if (this.lastFilm !== 'night') {
          this.lastFilm = 'night';
          this.syncThemeColor('night');
        }
        if (this.autoTourActive) {
          this.stopAutoTour();
        }
      }
    }
  }

  private onScroll = (): void => {
    this.syncScrollTarget();
    if (!this.lastPast && this.isInView) {
      this.wakeLoop();
    }
  };

  private onResize = (): void => {
    this.measureLayout();
    this.wakeLoop();
  };

  private onUserInterruptTour = (): void => {
    if (this.autoTourActive) this.stopAutoTour();
  };

  private onUserKeyInterruptTour = (e: KeyboardEvent): void => {
    if (
      this.autoTourActive &&
      (e.key === 'ArrowDown' ||
        e.key === 'ArrowUp' ||
        e.key === 'PageDown' ||
        e.key === 'PageUp' ||
        e.key === ' ' ||
        e.key === 'Escape')
    ) {
      this.stopAutoTour();
    }
  };

  private onWindowPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    this.pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    this.pointerY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    this.pointerActive = true;
  };

  private onCanvasPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    // Layout-free NDC directly from canvas-relative offsetX/Y
    this.pendingHoverNdc.set(
      (e.offsetX / Math.max(1, this.viewportW)) * 2 - 1,
      -(e.offsetY / Math.max(1, this.viewportH)) * 2 + 1,
    );
    this.hoverCheckPending = true;
    this.wakeLoop();
  };

  private onCanvasPointerLeave = (): void => {
    this.hoverCheckPending = false;
    this.setHoveredSlot(null);
  };

  private onCanvasPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
    this.pointerDownActive = true;
  };

  private onCanvasPointerUp = (e: PointerEvent): void => {
    if (!this.pointerDownActive) return;
    this.pointerDownActive = false;

    // Ignore drags / touch scrolls
    const travel = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    if (travel > 10) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.set(
      ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
    );

    // 1. Direct 3D Click-to-Inspect against the 4 pinned modules when exploded or in close-up
    if (this.timelineOut.explodeFactor > 0.35) {
      this.componentRaycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.componentRaycaster.intersectObjects(this.rig.interactiveHitboxes, false);
      const hit = hits[0];
      if (hit) {
        const slotId = hit.object.userData.slotId as PinnedSlotId | undefined;
        const slug = hit.object.userData.slug as string | undefined;
        const targetT = hit.object.userData.targetT as number | undefined;
        if (slotId && slug && targetT !== undefined) {
          this.stopAutoTour();
          if (slotId === 'keyboard_module') {
            this.rig.keyboard.pressKeyByCode('Enter');
          }
          if (this.lastBeat !== slug) {
            this.scrollToProgress(targetT);
          }
          this.callbacks.onComponentClick?.(slug);
          this.wakeLoop();
          return;
        }
      }
    }

    // 2. Night Terminal 3D Keycap Click-to-Type
    if (this.lastBeat === 'night') {
      this.keycapRaycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.keycapRaycaster.intersectObject(this.rig.keyboard.keycapsMesh, false);
      const hit = hits[0];
      if (hit && hit.instanceId !== undefined) {
        const ch = this.rig.keyboard.pressKeyByIndex(hit.instanceId);
        if (ch && this.callbacks.onKeyTypedFrom3D) {
          this.callbacks.onKeyTypedFrom3D(ch);
        }
        this.wakeLoop();
      }
    }
  };

  private setHoveredSlot(nextSlot: PinnedSlotId | null): void {
    if (this.hoveredSlot === nextSlot) return;

    if (this.hoveredSlot) {
      const prevPin = this.bindings.pinEls.get(this.hoveredSlot);
      if (prevPin) prevPin.dataset.hovered = 'false';
    }

    this.hoveredSlot = nextSlot;
    this.renderer.domElement.style.cursor = nextSlot ? 'pointer' : '';

    if (nextSlot) {
      const nextPin = this.bindings.pinEls.get(nextSlot);
      if (nextPin) nextPin.dataset.hovered = 'true';
    }

    const slug = nextSlot
      ? (PIN_SPECS.find((p) => p.slotId === nextSlot)?.slug ?? null)
      : null;
    this.callbacks.onComponentHover?.(slug);
  }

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
    } else if (!document.hidden && this.isInView && !this.lastPast) {
      this.lastTime = performance.now();
      this.wakeLoop();
    }
  };

  private wakeLoop(): void {
    if (this.disposed || this.rafId !== null || document.hidden) return;
    if (!this.isInView && this.lastPast) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    if (this.disposed || document.hidden) {
      this.rafId = null;
      return;
    }

    const scrollDelta = Math.abs(this.targetProgress - this.currentProgress);

    // Pause rAF completely once scrolled past stage and settled
    if ((!this.isInView || this.lastPast) && scrollDelta < 0.0005 && !this.autoTourActive) {
      this.rafId = null;
      return;
    }

    const reduced = this.reducedMotionQuery.matches;
    const pointerSettling =
      Math.abs(this.pointerX - this.smoothPointerX) > 0.004 ||
      Math.abs(this.pointerY - this.smoothPointerY) > 0.004;
    const hoverActive = this.hoverCheckPending || this.hoveredSlot !== null;
    const highActivity =
      scrollDelta > 0.00025 ||
      this.autoTourActive ||
      pointerSettling ||
      hoverActive ||
      this.timelineOut.keyboardRipple;

    // When settled/idle, throttle smoothly to ~30fps to halve GPU/battery cost;
    // snap immediately to uncapped 60fps on scroll, hover, pointer move, or tour.
    if (!highActivity && !reduced && now - this.lastRenderNow < 32) {
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.lastRenderNow = now;
    this.elapsedSec += dt;

    // Advance gentle hands-free auto-tour if active
    if (this.autoTourActive) {
      const inPlateau =
        this.lastBeat === 'exploded' ||
        this.lastBeat === 'foxback' ||
        this.lastBeat === 'lynxpace' ||
        this.lastBeat === 'ghostcheck' ||
        this.lastBeat === 'vocab-ai';
      const speed = inPlateau ? 0.022 : 0.048;
      const nextP = Math.min(0.95, this.targetProgress + speed * dt);
      const nextY = this.trackTop + nextP * this.trackScrollable;
      window.scrollTo({ top: nextY, behavior: 'auto' });
      this.targetProgress = nextP;
      if (nextP >= 0.949) {
        this.stopAutoTour();
      }
    }

    this.renderFrame(dt);

    // Under reduced motion, stop rAF completely once settled (zero idle GPU usage)
    if (reduced && scrollDelta < 0.0002 && !this.hoverCheckPending) {
      this.rafId = null;
      return;
    }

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
    const targetPx = isMobile || !this.pointerActive ? 0 : this.pointerX;
    const targetPy = isMobile || !this.pointerActive ? 0 : this.pointerY;
    this.smoothPointerX += (targetPx - this.smoothPointerX) * pAlpha;
    this.smoothPointerY += (targetPy - this.smoothPointerY) * pAlpha;

    // Evaluate timeline choreography
    const ev = evaluateTimeline(
      this.currentProgress,
      this.elapsedSec,
      aspect,
      isMobile,
      reduced,
      this.timelineOut,
    );

    // Resolve throttled 3D component hover raycast while exploded or in close-up
    if (ev.explodeFactor <= 0.35) {
      if (this.hoveredSlot !== null) this.setHoveredSlot(null);
      this.hoverCheckPending = false;
    } else if (this.hoverCheckPending) {
      this.hoverCheckPending = false;
      this.componentRaycaster.setFromCamera(this.pendingHoverNdc, this.camera);
      const hits = this.componentRaycaster.intersectObjects(this.rig.interactiveHitboxes, false);
      const hitSlot = (hits[0]?.object.userData.slotId as PinnedSlotId | undefined) ?? null;
      this.setHoveredSlot(hitSlot);
    }

    // Apply 12 part transforms + subtle hover scale/CAD glow on the 4 pinned modules
    const hoverEase = reduced ? 1 : 1 - Math.exp(-14 * dt);
    (Object.keys(ev.partPoses) as PartName[]).forEach((partName) => {
      const grp = this.rig.parts[partName];
      const pose = ev.partPoses[partName];
      grp.position.copy(pose.pos);
      grp.rotation.copy(pose.rot);
    });

    for (const slotId of PINNED_SLOTS) {
      const targetHover = this.hoveredSlot === slotId && ev.explodeFactor > 0.35 ? 1 : 0;
      const cur = this.hoverWeights[slotId];
      const next = Math.abs(targetHover - cur) < 0.005 ? targetHover : cur + (targetHover - cur) * hoverEase;
      this.hoverWeights[slotId] = next;

      const grp = this.rig.parts[slotId];
      grp.scale.setScalar(1 + next * 0.045);

      const hl = this.rig.hoverHighlights[slotId];
      hl.object.visible = next > 0.015;
      if (hl.object.visible) {
        hl.material.opacity = next * 0.88;
      }
    }

    // Apply 8 hex screws extraction & 720-deg spin
    const sf = ev.screwFactor;
    const screwVisible = sf < 0.99;
    this.rig.screwsMesh.visible = screwVisible || ev.explodeFactor < 0.25;
    if (this.rig.screwsMesh.visible) {
      this.rig.screwBaseTransforms.forEach((base, idx) => {
        this.screwDummy.position.copy(base.pos).addScaledVector(base.axis, sf * 1.18);
        if (ev.explodeFactor > 0.35) {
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
    }

    // Live spinning cooling fans & blinking OSINT TX LED
    if (!reduced) {
      for (const rotor of this.rig.spinningFans) {
        const dir = (rotor.userData.spinDir as number) || 1;
        const baseSpeed = (rotor.userData.spinBase as number) || 2.5;
        rotor.rotation.z += dt * baseSpeed * dir * ev.fanBoost;
      }
      this.rig.txLedMaterial.emissiveIntensity =
        0.75 + Math.abs(Math.sin(this.elapsedSec * 4.2)) * 1.5;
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

    // Continuous Day <-> Night lighting crossfade (Warm Stone <-> Matte Carbon)
    const nm = ev.nightMix;
    this.keyLight.intensity = 2.45 + (0.34 - 2.45) * nm;
    this.keyLight.color.copy(this.dayKeyColor).lerp(this.nightKeyColor, nm);
    this.hemiLight.intensity = 0.92 + (0.16 - 0.92) * nm;
    this.hemiLight.color.copy(this.dayHemiSky).lerp(this.nightHemiSky, nm);
    this.hemiLight.groundColor.copy(this.dayHemiGround).lerp(this.nightHemiGround, nm);
    this.rimLight.intensity = 1.15 + (0.88 - 1.15) * nm;
    this.rimLight.color.copy(this.dayRimColor).lerp(this.nightRimColor, nm);
    this.screenSpillLight.intensity = 3.2 * nm;
    this.nightSpillMat.opacity = 0.42 * nm;
    this.shadowMat.opacity = 0.24 * (1 - nm * 0.55);
    this.scene.environmentIntensity = 0.65 + (0.16 - 0.65) * nm;
    this.renderer.toneMappingExposure = 1.06 + (0.98 - 1.06) * nm;

    // Night CSS backdrop fade + theme-color sync (cached to avoid redundant DOM style writes)
    const nightOpStr = nm.toFixed(3);
    if (nightOpStr !== this.lastNightOpacity) {
      this.lastNightOpacity = nightOpStr;
      this.bindings.nightBackdropEl.style.opacity = nightOpStr;
    }
    const filmState: 'day' | 'night' = nm >= 0.45 ? 'night' : 'day';
    if (filmState !== this.lastFilm) {
      this.lastFilm = filmState;
      this.syncThemeColor(filmState);
    }

    // OLED dynamic screen mode (throttled redraw inside screenRenderer)
    if (ev.beat === 'foxback') {
      this.screenRenderer.setMode('foxback');
      this.rig.screenMaterial.emissiveIntensity = 1.04;
    } else if (nm > 0.35 || ev.beat === 'night') {
      this.screenRenderer.setMode('night');
      this.rig.screenMaterial.emissiveIntensity = 1.12;
    } else {
      this.screenRenderer.setMode('hero');
      this.rig.screenMaterial.emissiveIntensity = 0.94;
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

    // Progress rail (composite-only scaleX, cached)
    const progStr = `scaleX(${this.currentProgress.toFixed(4)})`;
    if (progStr !== this.lastProgressScale) {
      this.lastProgressScale = progStr;
      this.bindings.progressBarEl.style.transform = progStr;
    }

    // Demand-driven Shadow Map update: ONLY re-render shadow map when scroll/parts move!
    const scrollMoved = Math.abs(this.currentProgress - this.lastShadowProgress) > 0.0005;
    const partMotionDue =
      !reduced &&
      ev.explodeFactor > 0.05 &&
      this.elapsedSec - this.lastShadowUpdateSec > 0.14;
    if (scrollMoved || partMotionDue) {
      this.renderer.shadowMap.needsUpdate = true;
      this.lastShadowProgress = this.currentProgress;
      this.lastShadowUpdateSec = this.elapsedSec;
    }

    // Render 3D scene
    this.renderer.render(this.scene, this.camera);

    // Project 4 Exploded Pins directly via transform: translate3d()
    const pinsVisible = ev.pinOpacity > 0.08;
    const mobileChanged = this.lastPinMobileMode !== isMobile;
    if (mobileChanged) {
      this.lastPinMobileMode = isMobile;
      for (const spec of PIN_SPECS) {
        const el = this.bindings.pinEls.get(spec.slotId);
        if (!el) continue;
        const stem = isMobile ? MOBILE_PIN_STEM_PX[spec.slotId as PinnedSlotId] : spec.stemPx;
        el.style.setProperty('--stem-h', `${stem}px`);
      }
    }

    const clampX = isMobile ? 90 : 132;
    const clampTop = 104;
    const clampBot = 136;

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
      const x = Math.max(clampX, Math.min(this.viewportW - clampX, rawX));
      const y = Math.max(clampTop, Math.min(this.viewportH - clampBot, rawY));

      if (!prev || !prev.visible) {
        el.dataset.visible = 'true';
      }
      if (!prev || Math.abs(prev.x - x) >= 0.35 || Math.abs(prev.y - y) >= 0.35) {
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        this.lastPinCoords.set(spec.slotId, { x, y, visible: true });
      }
    }

    // Project Night OLED screen hitbox (cached to eliminate per-frame layout writes)
    const nightInteractive = ev.beat === 'night';
    const hitboxActiveStr = nightInteractive ? 'true' : 'false';
    if (this.bindings.screenHitboxEl.dataset.active !== hitboxActiveStr) {
      this.bindings.screenHitboxEl.dataset.active = hitboxActiveStr;
    }
    if (nightInteractive) {
      this.rig.screenQuadMesh.updateWorldMatrix(true, false);
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      const corners: Array<[number, number, number]> = [
        [-1.42, -0.83, 0],
        [1.42, -0.83, 0],
        [-1.42, 0.83, 0],
        [1.42, 0.83, 0],
      ];
      for (const [cx, cy, cz] of corners) {
        this.tmpVec.set(cx, cy, cz).applyMatrix4(this.rig.screenQuadMesh.matrixWorld);
        this.tmpNdc.copy(this.tmpVec).project(this.camera);
        const sx = (this.tmpNdc.x * 0.5 + 0.5) * this.viewportW;
        const sy = (-this.tmpNdc.y * 0.5 + 0.5) * this.viewportH;
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
      }
      const rx = Math.round(minX);
      const ry = Math.round(minY);
      const rw = Math.round(Math.max(40, maxX - minX));
      const rh = Math.round(Math.max(40, maxY - minY));
      if (
        Math.abs(rx - this.lastScreenBox.x) >= 2 ||
        Math.abs(ry - this.lastScreenBox.y) >= 2 ||
        Math.abs(rw - this.lastScreenBox.w) >= 2 ||
        Math.abs(rh - this.lastScreenBox.h) >= 2
      ) {
        this.lastScreenBox = { x: rx, y: ry, w: rw, h: rh };
        this.bindings.screenHitboxEl.style.left = `${rx}px`;
        this.bindings.screenHitboxEl.style.top = `${ry}px`;
        this.bindings.screenHitboxEl.style.width = `${rw}px`;
        this.bindings.screenHitboxEl.style.height = `${rh}px`;
      }
    }

    // Discrete Beat DOM flips ONLY when beat transitions (~7 times across whole scroll!)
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
      this.callbacks.onBeatChange?.(ev.beat);
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.autoTourActive = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onWindowPointerMove);
    window.removeEventListener('wheel', this.onUserInterruptTour);
    window.removeEventListener('touchstart', this.onUserInterruptTour);
    window.removeEventListener('keydown', this.onUserKeyInterruptTour);

    this.renderer.domElement.removeEventListener('pointermove', this.onCanvasPointerMove);
    this.renderer.domElement.removeEventListener('pointerleave', this.onCanvasPointerLeave);
    this.renderer.domElement.removeEventListener('pointerdown', this.onCanvasPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onCanvasPointerUp);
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
