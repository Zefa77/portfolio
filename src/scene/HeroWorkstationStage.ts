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
  CLOSEUP_SLUGS,
  createTimelineState,
  evaluateTimeline,
  type BeatId,
  type CloseupSlug,
  type InspectionInput,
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

export const EXPLODED_CENTER_T = 0.56;

export const PIN_SPECS: PinAnchorSpec[] = [
  {
    slotId: 'display_module',
    slug: 'foxback',
    label: 'Foxback',
    subtitle: 'Agent Meltdown Guard',
    anchorLocal: new THREE.Vector3(-0.15, 0.58, 0.04),
    dir: 'up',
    stemPx: 48,
    targetT: EXPLODED_CENTER_T,
  },
  {
    slotId: 'motherboard_module',
    slug: 'lynxpace',
    label: 'Lynxpace',
    subtitle: 'Live ETA Engine',
    anchorLocal: new THREE.Vector3(0.05, 0.14, -0.42),
    dir: 'up',
    stemPx: 48,
    targetT: EXPLODED_CENTER_T,
  },
  {
    slotId: 'rf_module',
    slug: 'ghostcheck',
    label: 'Ghostcheck',
    subtitle: '550-Site OSINT Audit',
    anchorLocal: new THREE.Vector3(0.06, 0.1, 0.3),
    dir: 'down',
    stemPx: 44,
    targetT: EXPLODED_CENTER_T,
  },
  {
    slotId: 'keyboard_module',
    slug: 'vocab-ai',
    label: 'Vocab AI',
    subtitle: '0.8B Prompt Model',
    anchorLocal: new THREE.Vector3(-0.15, 0.1, 0.28),
    dir: 'down',
    stemPx: 44,
    targetT: EXPLODED_CENTER_T,
  },
];

const MOBILE_PIN_STEM_PX: Record<PinnedSlotId, number> = {
  display_module: 28,
  motherboard_module: 28,
  rf_module: 38,
  keyboard_module: 42,
};

const PINNED_SLOTS: PinnedSlotId[] = [
  'display_module',
  'motherboard_module',
  'rf_module',
  'keyboard_module',
];

const SLOT_ACCENT_HEX: Record<PinnedSlotId, string> = {
  display_module: '#ff6b4a',
  motherboard_module: '#38bdf8',
  rf_module: '#34d399',
  keyboard_module: '#a78bfa',
};

type AutoTourPhase =
  | 'scroll_to_exploded'
  | 'hold_exploded'
  | 'inspect_0'
  | 'inspect_1'
  | 'inspect_2'
  | 'inspect_3'
  | 'exit_inspect'
  | 'scroll_to_night';

export class HeroWorkstationStage {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private screenRenderer: ScreenRenderer;
  private rig: WorkstationRig;

  // Lighting & Grounding (5-Light Dark Product-Photography Studio Rig)
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private warmRimLight: THREE.DirectionalLight;
  private screenSpillLight: THREE.PointLight;
  private chassisGlowLight: THREE.PointLight;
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

  // Decoupled interactive close-up inspection state (zero scroll plateaus!)
  private inspectedSlug: CloseupSlug | null = null;
  private inspectDisplaySlug: CloseupSlug | null = null;
  private inspectFromSlug: CloseupSlug | null = null;
  private inspectBlend = 0;
  private inspectSwitchProgress = 1;
  private awaitingExplodedZone = false;
  private programmaticScrollLockUntil = 0;
  private inspectionInput: InspectionInput = {
    isInspecting: false,
    activeSlug: null,
    fromSlug: null,
    blend: 0,
    switchProgress: 1,
  };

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

  // Smooth phased auto-tour state
  private autoTourActive = false;
  private autoTourPhase: AutoTourPhase = 'scroll_to_exploded';
  private autoTourTimer = 0;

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

  private dayKeyColor = new THREE.Color('#F2F6FF');
  private nightKeyColor = new THREE.Color('#E8C998');
  private dayRimColor = new THREE.Color('#67D5FF');
  private nightRimColor = new THREE.Color('#F5C97B');
  private dayWarmRimColor = new THREE.Color('#FF9664');
  private nightWarmRimColor = new THREE.Color('#FF7A45');
  private dayHemiSky = new THREE.Color('#5A6F9E');
  private nightHemiSky = new THREE.Color('#1B2235');
  private dayHemiGround = new THREE.Color('#0B101D');
  private nightHemiGround = new THREE.Color('#050811');
  private dayScreenColor = new THREE.Color('#7DD3FC');
  private nightScreenColor = new THREE.Color('#F5C97B');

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
    this.scene.environmentIntensity = 0.72;

    // 3. Procedural 3D ZEFA-01 Workstation & Live True-OLED Screen
    this.screenRenderer = createScreenRenderer();
    this.rig = createWorkstationRig(STUDIO_STONE_PALETTE, this.screenRenderer.texture);
    // Tint each module's 3D hover CAD outline with its project's signature accent color
    for (const slotId of PINNED_SLOTS) {
      this.rig.hoverHighlights[slotId].material.color.set(SLOT_ACCENT_HEX[slotId]);
    }
    this.scene.add(this.rig.root);

    // 4. Five-Light Dark Product-Photography Studio Rig (Cool Cyan + Warm Coral Sculptural Rims)
    const isMobileInit = window.innerWidth <= 860;
    const shadowRes = isMobileInit ? 512 : 1024;
    this.keyLight = new THREE.DirectionalLight('#F2F6FF', 2.35);
    this.keyLight.position.set(-5.2, 9.2, 7.0);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.keyLight.shadow.camera.left = -6.5;
    this.keyLight.shadow.camera.right = 6.5;
    this.keyLight.shadow.camera.top = 6.0;
    this.keyLight.shadow.camera.bottom = -5.5;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 28;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.026;
    this.keyLight.shadow.radius = 2.8;
    this.scene.add(this.keyLight);

    this.hemiLight = new THREE.HemisphereLight('#5A6F9E', '#0B101D', 0.72);
    this.scene.add(this.hemiLight);

    // Strong cool electric-cyan rim light carving left metallic chamfers
    this.rimLight = new THREE.DirectionalLight('#67D5FF', 2.65);
    this.rimLight.position.set(-7.5, 5.2, -5.8);
    this.scene.add(this.rimLight);

    // Warm coral-amber opposing rim light giving classic industrial warm-vs-cool contrast
    this.warmRimLight = new THREE.DirectionalLight('#FF9664', 1.95);
    this.warmRimLight.position.set(7.2, 4.6, -4.4);
    this.scene.add(this.warmRimLight);

    // Live OLED screen light spill bathing chassis glass & mechanical keycaps
    this.screenSpillLight = new THREE.PointLight('#7DD3FC', 1.35, 7.0, 1.55);
    this.screenSpillLight.position.set(0.0, 1.72, 0.75);
    this.scene.add(this.screenSpillLight);

    // Subtle internal chassis glow illuminating copper heatpipe & GPU inside smoked glass
    this.chassisGlowLight = new THREE.PointLight('#38BDF8', 0.95, 2.6, 1.6);
    this.chassisGlowLight.position.set(-0.1, 0.56, -0.58);
    this.scene.add(this.chassisGlowLight);

    // 5. Shadow Catcher Desk + Soft Studio Contact Shadow + Luminous Desk Reflection Puddle
    const deskGeo = new THREE.PlaneGeometry(26, 22);
    this.extraGeos.push(deskGeo);
    this.shadowMat = new THREE.ShadowMaterial({
      color: new THREE.Color('#02040A'),
      opacity: 0.42,
    });
    this.extraMats.push(this.shadowMat);
    const deskPlane = new THREE.Mesh(deskGeo, this.shadowMat);
    deskPlane.rotation.x = -Math.PI / 2;
    deskPlane.position.y = 0;
    deskPlane.receiveShadow = true;
    this.scene.add(deskPlane);

    const aoTex = createRadialGlowTexture('rgba(2, 5, 14, 0.62)', 'rgba(2, 5, 14, 0)');
    this.extraTex.push(aoTex);
    const aoGeo = new THREE.PlaneGeometry(5.2, 4.6);
    this.extraGeos.push(aoGeo);
    this.contactAoMat = new THREE.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    this.extraMats.push(this.contactAoMat);
    const aoPlane = new THREE.Mesh(aoGeo, this.contactAoMat);
    aoPlane.rotation.x = -Math.PI / 2;
    aoPlane.position.set(0, 0.002, 0.14);
    this.scene.add(aoPlane);

    const spillTex = createRadialGlowTexture('rgba(56, 189, 248, 0.16)', 'rgba(56, 189, 248, 0)');
    this.extraTex.push(spillTex);
    const spillGeo = new THREE.PlaneGeometry(6.4, 5.2);
    this.extraGeos.push(spillGeo);
    this.nightSpillMat = new THREE.MeshBasicMaterial({
      map: spillTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.extraMats.push(this.nightSpillMat);
    const spillPlane = new THREE.Mesh(spillGeo, this.nightSpillMat);
    spillPlane.rotation.x = -Math.PI / 2;
    spillPlane.position.set(0, 0.004, 0.55);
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
    window.addEventListener('wheel', this.onUserManualScroll, { passive: true });
    window.addEventListener('touchstart', this.onUserManualScroll, { passive: true });
    window.addEventListener('keydown', this.onWindowKeyDown);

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

  private scrollToProgressInternal(progress: number, opts?: { instant?: boolean }): void {
    this.measureLayout();
    const clamped = Math.max(0, Math.min(1, progress));
    const y = Math.round(this.trackTop + clamped * this.trackScrollable);
    const instant = opts?.instant || this.reducedMotionQuery.matches;
    window.scrollTo({ top: y, behavior: instant ? 'auto' : 'smooth' });
  }

  public scrollToProgress(progress: number, opts?: { instant?: boolean }): void {
    this.stopAutoTour();
    this.awaitingExplodedZone = false;
    this.programmaticScrollLockUntil = 0;
    if (progress < 0.35 || progress > 0.75) {
      this.inspectedSlug = null;
    }
    this.scrollToProgressInternal(progress, opts);
    this.wakeLoop();
  }

  private setInspectedTarget(nextSlug: CloseupSlug): void {
    if (this.inspectedSlug !== nextSlug) {
      if (this.inspectedSlug !== null) {
        this.inspectFromSlug = this.inspectedSlug;
        this.inspectSwitchProgress = 0;
      } else if (
        this.inspectDisplaySlug !== null &&
        this.inspectDisplaySlug !== nextSlug &&
        this.inspectBlend > 0.08
      ) {
        this.inspectFromSlug = this.inspectDisplaySlug;
        this.inspectSwitchProgress = 0;
      } else {
        this.inspectFromSlug = null;
        this.inspectSwitchProgress = 1;
      }
      this.inspectedSlug = nextSlug;
      this.inspectDisplaySlug = nextSlug;
    }
  }

  /**
   * Focuses one of the 4 hardware modules by slug inside the exploded interactive zone.
   * Switching between modules glides smoothly without non-active parts snapping back into frame.
   */
  public focusComponent(slug: string, notifyClick = false): void {
    const spec = PIN_SPECS.find((p) => p.slug === slug);
    if (!spec) return;
    const nextSlug = spec.slug as CloseupSlug;
    this.stopAutoTour();
    this.setHoveredSlot(null);
    this.setInspectedTarget(nextSlug);

    // Smoothly scroll to center of exploded beat only if outside [0.42, 0.70]
    if (this.targetProgress < 0.42 || this.targetProgress > 0.7) {
      this.awaitingExplodedZone = true;
      this.programmaticScrollLockUntil = performance.now() + 1600;
      this.scrollToProgressInternal(EXPLODED_CENTER_T);
    }

    if (notifyClick) {
      this.callbacks.onComponentClick?.(nextSlug);
    }
    this.wakeLoop();
  }

  /** Exits close-up inspection smoothly back to the full spacious exploded view */
  public clearInspection(): void {
    if (this.inspectedSlug === null && !this.awaitingExplodedZone) return;
    this.inspectedSlug = null;
    this.awaitingExplodedZone = false;
    this.programmaticScrollLockUntil = 0;
    this.wakeLoop();
  }

  /** Highlights a 3D hardware module & pin when hovered from DOM controls (e.g. Exploded Dock) */
  public setHoveredSlotFromDom(slotId: PinnedSlotId | null): void {
    this.setHoveredSlot(slotId);
    this.wakeLoop();
  }

  /** Starts a crisp hands-free tour: Hero -> Explode -> 4 Timed Inspections -> Reassemble -> Night */
  public startAutoTour(): void {
    if (this.reducedMotionQuery.matches || this.autoTourActive) return;
    this.awaitingExplodedZone = false;
    this.programmaticScrollLockUntil = 0;
    this.setHoveredSlot(null);

    if (this.currentProgress >= 0.85) {
      this.measureLayout();
      this.inspectedSlug = null;
      this.inspectDisplaySlug = null;
      this.inspectFromSlug = null;
      this.inspectBlend = 0;
      window.scrollTo({ top: Math.round(this.trackTop), behavior: 'auto' });
      this.targetProgress = 0;
      this.currentProgress = 0;
      this.autoTourPhase = 'scroll_to_exploded';
    } else if (this.currentProgress >= 0.42 && this.currentProgress <= 0.7) {
      this.inspectedSlug = null;
      this.autoTourPhase = 'hold_exploded';
    } else {
      this.inspectedSlug = null;
      this.autoTourPhase = 'scroll_to_exploded';
    }

    this.autoTourTimer = 0;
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

    if (
      this.awaitingExplodedZone &&
      this.targetProgress >= 0.38 &&
      this.targetProgress <= 0.72
    ) {
      this.awaitingExplodedZone = false;
    }

    // Auto-exit close-up inspection if user scrolls outside the exploded zone
    if (
      this.inspectedSlug !== null &&
      !this.autoTourActive &&
      !this.awaitingExplodedZone &&
      performance.now() > this.programmaticScrollLockUntil &&
      (this.targetProgress < 0.28 || this.targetProgress > 0.76)
    ) {
      this.inspectedSlug = null;
    }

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

  private onUserManualScroll = (): void => {
    if (this.autoTourActive) this.stopAutoTour();
    if (this.awaitingExplodedZone) {
      this.awaitingExplodedZone = false;
      this.programmaticScrollLockUntil = 0;
    }
  };

  private onWindowKeyDown = (e: KeyboardEvent): void => {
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

    if (
      e.key === 'Escape' &&
      !e.defaultPrevented &&
      this.inspectedSlug !== null &&
      !document.querySelector('[role="dialog"]')
    ) {
      this.clearInspection();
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

    // 1. Direct 3D Click-to-Inspect against the 4 pinned modules when exploded
    if (this.timelineOut.explodeFactor > 0.35 && this.inspectedSlug === null) {
      this.componentRaycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.componentRaycaster.intersectObjects(this.rig.interactiveHitboxes, false);
      const hit = hits[0];
      if (hit) {
        const slotId = hit.object.userData.slotId as PinnedSlotId | undefined;
        const slug = hit.object.userData.slug as string | undefined;
        if (slotId && slug) {
          if (slotId === 'keyboard_module') {
            this.rig.keyboard.pressKeyByCode('Enter');
          }
          this.focusComponent(slug, true);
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

  private advanceAutoTour(dt: number): void {
    const syncScroll = (nextP: number) => {
      const nextY = this.trackTop + nextP * this.trackScrollable;
      window.scrollTo({ top: nextY, behavior: 'auto' });
      this.targetProgress = nextP;
    };

    switch (this.autoTourPhase) {
      case 'scroll_to_exploded': {
        const nextP = Math.min(EXPLODED_CENTER_T, this.targetProgress + 0.13 * dt);
        syncScroll(nextP);
        if (nextP >= EXPLODED_CENTER_T - 0.002) {
          this.autoTourPhase = 'hold_exploded';
          this.autoTourTimer = 0;
        }
        break;
      }
      case 'hold_exploded': {
        this.autoTourTimer += dt;
        if (this.autoTourTimer >= 1.2) {
          this.autoTourPhase = 'inspect_0';
          this.autoTourTimer = 0;
          this.setInspectedTarget(CLOSEUP_SLUGS[0]!);
        }
        break;
      }
      case 'inspect_0':
      case 'inspect_1':
      case 'inspect_2':
      case 'inspect_3': {
        this.autoTourTimer += dt;
        if (this.autoTourTimer >= 2.6) {
          const idx = Number(this.autoTourPhase.slice(-1));
          this.autoTourTimer = 0;
          if (idx < CLOSEUP_SLUGS.length - 1) {
            const nextIdx = idx + 1;
            this.autoTourPhase = `inspect_${nextIdx}` as AutoTourPhase;
            this.setInspectedTarget(CLOSEUP_SLUGS[nextIdx]!);
          } else {
            this.autoTourPhase = 'exit_inspect';
            this.inspectedSlug = null;
          }
        }
        break;
      }
      case 'exit_inspect': {
        this.autoTourTimer += dt;
        if (this.autoTourTimer >= 0.9) {
          this.autoTourPhase = 'scroll_to_night';
          this.autoTourTimer = 0;
        }
        break;
      }
      case 'scroll_to_night': {
        const nextP = Math.min(0.96, this.targetProgress + 0.13 * dt);
        syncScroll(nextP);
        if (nextP >= 0.958) {
          this.stopAutoTour();
        }
        break;
      }
    }
  }

  private tick = (now: number): void => {
    if (this.disposed || document.hidden) {
      this.rafId = null;
      return;
    }

    const scrollDelta = Math.abs(this.targetProgress - this.currentProgress);
    const targetInspect = this.inspectedSlug !== null ? 1 : 0;
    const inspectSettling =
      Math.abs(targetInspect - this.inspectBlend) > 0.002 ||
      this.inspectSwitchProgress < 0.998;

    // Pause rAF completely once scrolled past stage and settled
    if (
      (!this.isInView || this.lastPast) &&
      scrollDelta < 0.0005 &&
      !inspectSettling &&
      !this.autoTourActive
    ) {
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
      inspectSettling ||
      this.autoTourActive ||
      pointerSettling ||
      hoverActive ||
      this.timelineOut.keyboardRipple;

    // When settled/idle, throttle smoothly to ~30fps to halve GPU/battery cost;
    // snap immediately to uncapped 60fps on scroll, inspection glide, hover, pointer move, or tour.
    if (!highActivity && !reduced && now - this.lastRenderNow < 32) {
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.lastRenderNow = now;
    this.elapsedSec += dt;

    // Advance phased auto-tour if active
    if (this.autoTourActive) {
      this.advanceAutoTour(dt);
    }

    this.renderFrame(dt);

    // Under reduced motion, stop rAF completely once settled (zero idle GPU usage)
    if (reduced && scrollDelta < 0.0002 && !inspectSettling && !this.hoverCheckPending) {
      this.rafId = null;
      return;
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderFrame(dt: number): void {
    const reduced = this.reducedMotionQuery.matches;
    const isMobile = this.viewportW <= 860;
    const aspect = this.viewportW / Math.max(1, this.viewportH);

    // Crisp, responsive scroll tracking (zero floaty lag)
    const alpha = reduced ? 1 : 1 - Math.exp(-22 * dt);
    this.currentProgress += (this.targetProgress - this.currentProgress) * alpha;
    if (Math.abs(this.targetProgress - this.currentProgress) < 0.0001) {
      this.currentProgress = this.targetProgress;
    }

    // Smooth time-damped close-up inspection blend & module-to-module crossfade
    const readyToInspect =
      this.inspectedSlug !== null &&
      (!this.awaitingExplodedZone ||
        (this.currentProgress >= 0.32 && this.currentProgress <= 0.78));
    const targetInspectBlend = readyToInspect ? 1 : 0;
    const inspectAlpha = reduced ? 1 : 1 - Math.exp(-9.5 * dt);
    const prevInspectBlend = this.inspectBlend;
    this.inspectBlend += (targetInspectBlend - this.inspectBlend) * inspectAlpha;
    if (targetInspectBlend === 0 && this.inspectBlend < 0.002) {
      this.inspectBlend = 0;
      this.inspectDisplaySlug = null;
      this.inspectFromSlug = null;
      this.inspectSwitchProgress = 1;
    } else if (targetInspectBlend === 1 && this.inspectBlend > 0.998) {
      this.inspectBlend = 1;
    }

    const prevSwitchProgress = this.inspectSwitchProgress;
    if (this.inspectFromSlug !== null && this.inspectSwitchProgress < 1) {
      const switchAlpha = reduced ? 1 : 1 - Math.exp(-8.5 * dt);
      this.inspectSwitchProgress += (1 - this.inspectSwitchProgress) * switchAlpha;
      if (this.inspectSwitchProgress > 0.996) {
        this.inspectSwitchProgress = 1;
        this.inspectFromSlug = null;
      }
    }

    this.inspectionInput.isInspecting = this.inspectedSlug !== null;
    this.inspectionInput.activeSlug = this.inspectDisplaySlug;
    this.inspectionInput.fromSlug = this.inspectFromSlug;
    this.inspectionInput.blend = this.inspectBlend;
    this.inspectionInput.switchProgress = this.inspectSwitchProgress;

    // Subtle damped mouse parallax (desktop only)
    const pAlpha = reduced || isMobile ? 1 : 1 - Math.exp(-5 * dt);
    const targetPx = isMobile || !this.pointerActive ? 0 : this.pointerX;
    const targetPy = isMobile || !this.pointerActive ? 0 : this.pointerY;
    this.smoothPointerX += (targetPx - this.smoothPointerX) * pAlpha;
    this.smoothPointerY += (targetPy - this.smoothPointerY) * pAlpha;

    // Evaluate timeline choreography with decoupled inspection state
    const ev = evaluateTimeline(
      this.currentProgress,
      this.elapsedSec,
      aspect,
      isMobile,
      reduced,
      this.timelineOut,
      this.inspectionInput,
    );

    // Resolve throttled 3D component hover raycast while in full exploded view
    if (ev.explodeFactor <= 0.35 || this.inspectedSlug !== null) {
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
      const targetHover =
        this.hoveredSlot === slotId && ev.explodeFactor > 0.35 && this.inspectedSlug === null
          ? 1
          : 0;
      const cur = this.hoverWeights[slotId];
      const next =
        Math.abs(targetHover - cur) < 0.005 ? targetHover : cur + (targetHover - cur) * hoverEase;
      this.hoverWeights[slotId] = next;

      const grp = this.rig.parts[slotId];
      grp.scale.setScalar(1 + next * 0.045);

      const hl = this.rig.hoverHighlights[slotId];
      hl.object.visible = next > 0.015;
      if (hl.object.visible) {
        hl.material.opacity = next * 0.92;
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

    // Continuous Dark-Studio <-> Late-Night Desk Dimming Crossfade
    const nm = ev.nightMix;
    this.keyLight.intensity = 2.35 + (0.32 - 2.35) * nm;
    this.keyLight.color.copy(this.dayKeyColor).lerp(this.nightKeyColor, nm);
    this.hemiLight.intensity = 0.72 + (0.18 - 0.72) * nm;
    this.hemiLight.color.copy(this.dayHemiSky).lerp(this.nightHemiSky, nm);
    this.hemiLight.groundColor.copy(this.dayHemiGround).lerp(this.nightHemiGround, nm);
    this.rimLight.intensity = 2.65 + (1.15 - 2.65) * nm;
    this.rimLight.color.copy(this.dayRimColor).lerp(this.nightRimColor, nm);
    this.warmRimLight.intensity = 1.95 + (1.45 - 1.95) * nm;
    this.warmRimLight.color.copy(this.dayWarmRimColor).lerp(this.nightWarmRimColor, nm);
    this.screenSpillLight.intensity = (1.35 + (3.6 - 1.35) * nm) * (1 - ev.explodeFactor * 0.65);
    this.screenSpillLight.color.copy(this.dayScreenColor).lerp(this.nightScreenColor, nm);
    this.chassisGlowLight.intensity = 0.95 * ev.groundedWeight;
    this.nightSpillMat.opacity = (0.38 + 0.28 * nm) * ev.groundedWeight;
    this.shadowMat.opacity = 0.42 * (1 - nm * 0.45);
    this.scene.environmentIntensity = 0.72 + (0.22 - 0.72) * nm;
    this.renderer.toneMappingExposure = 1.12 + (1.02 - 1.12) * nm;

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

    // Demand-driven Shadow Map update: ONLY re-render shadow map when scroll/parts/inspection move!
    const scrollMoved = Math.abs(this.currentProgress - this.lastShadowProgress) > 0.0005;
    const inspectMoved =
      Math.abs(this.inspectBlend - prevInspectBlend) > 0.001 ||
      Math.abs(this.inspectSwitchProgress - prevSwitchProgress) > 0.001;
    const partMotionDue =
      !reduced &&
      ev.explodeFactor > 0.05 &&
      this.elapsedSec - this.lastShadowUpdateSec > 0.14;
    if (scrollMoved || inspectMoved || partMotionDue) {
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

    const clampX = isMobile ? 86 : 132;
    const clampTop = 104;
    const clampBot = 132;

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

    // Discrete Beat DOM flips ONLY when beat transitions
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
    window.removeEventListener('wheel', this.onUserManualScroll);
    window.removeEventListener('touchstart', this.onUserManualScroll);
    window.removeEventListener('keydown', this.onWindowKeyDown);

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
