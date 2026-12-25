import * as THREE from 'three';
import type { PinnedSlotId } from '../types';

export type CloseupSlug = 'foxback' | 'lynxpace' | 'ghostcheck' | 'vocab-ai';

export type BeatId =
  | 'hero'
  | 'unscrew'
  | 'exploded'
  | CloseupSlug
  | 'night';

export type PartName =
  | 'display_module'
  | 'motherboard_module'
  | 'gpu_module'
  | 'rf_module'
  | 'keyboard_module'
  | 'monitor_front_bezel'
  | 'monitor_back_shell'
  | 'chassis_tub'
  | 'glass_panel'
  | 'psu_block'
  | 'nvme_blade'
  | 'rf_antenna';

export interface PartPose {
  pos: [number, number, number];
  rot: [number, number, number];
}

export interface EvaluatedPose {
  pos: THREE.Vector3;
  rot: THREE.Euler;
}

export interface InspectionInput {
  /** Whether the user is actively inspecting a module (false immediately on exit so HUD fades promptly) */
  isInspecting: boolean;
  /** Currently framed close-up module (retained while blending back to 0 on exit) */
  activeSlug: CloseupSlug | null;
  /** Outgoing module when gliding directly between two close-ups (keeps other 10 parts out of frame) */
  fromSlug: CloseupSlug | null;
  /** 0 = full exploded scene, 1 = focused close-up */
  blend: number;
  /** 0..1 transition progress from `fromSlug` to `activeSlug` */
  switchProgress: number;
}

export interface TimelineEvaluation {
  beat: BeatId;
  activeSlot: PinnedSlotId | null;
  explodeFactor: number;
  screwFactor: number;
  pinOpacity: number;
  nightMix: number;
  groundedWeight: number;
  cableOpacity: number;
  fanBoost: number;
  keyboardRipple: boolean;
  cameraPos: THREE.Vector3;
  cameraLookAt: THREE.Vector3;
  cameraFov: number;
  partPoses: Record<PartName, EvaluatedPose>;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0));
  return u * u * (3 - 2 * u);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Assembled CAD coordinates (1 unit = 10cm, desk floor y = 0, zero collisions).
 * Monitor raised +0.26 Y on extended L-stand spine; chassis & internals shifted -0.33 Z;
 * keyboard pulled forward to z = 1.48 for a crisp ~0.75-unit open desk gap.
 */
export const ASSEMBLED_POSES: Record<PartName, PartPose> = {
  display_module: { pos: [0.0, 2.439, -0.548], rot: [-0.05, 0, 0] },
  monitor_front_bezel: { pos: [0.0, 2.44, -0.52], rot: [-0.05, 0, 0] },
  monitor_back_shell: { pos: [0.0, 2.433, -0.666], rot: [-0.05, 0, 0] },
  chassis_tub: { pos: [0.0, 0.0, -0.58], rot: [0, 0, 0] },
  glass_panel: { pos: [0.0, 0.791, -0.58], rot: [0, 0, 0] },
  motherboard_module: { pos: [-0.34, 0.175, -0.61], rot: [0, 0, 0] },
  gpu_module: { pos: [-0.34, 0.56, -0.53], rot: [0, 0, 0] },
  rf_module: { pos: [0.83, 0.175, -0.76], rot: [0, 0, 0] },
  rf_antenna: { pos: [1.06, 0.54, -1.44], rot: [0, 0, -0.05] },
  psu_block: { pos: [0.84, 0.34, -0.1], rot: [0, 0, 0] },
  nvme_blade: { pos: [-0.96, 0.46, -1.17], rot: [0, 0, 0] },
  keyboard_module: { pos: [0.0, 0.049, 1.48], rot: [0.095, 0, 0] },
};

/**
 * Spacious zero-overlap 3D CAD Exploded View coordinates (t = 0.40..0.72).
 * Every outer shell, PCB, and structural module clears its neighbors in projected screen space.
 */
export const EXPLODED_POSES: Record<PartName, PartPose> = {
  display_module: { pos: [-2.8, 3.05, 0.35], rot: [0.02, 0.22, 0] },
  motherboard_module: { pos: [2.85, 3.05, 0.35], rot: [1.38, -0.04, 0.22] },
  keyboard_module: { pos: [-2.9, 0.68, 1.15], rot: [0.36, 0.22, -0.02] },
  rf_module: { pos: [2.9, 0.98, 1.05], rot: [1.34, -0.04, 0.2] },
  monitor_front_bezel: { pos: [-6.45, 3.05, -0.08], rot: [0.0, 0.58, 0] },
  monitor_back_shell: { pos: [6.05, 3.05, -0.68], rot: [0.0, -0.52, 0] },
  gpu_module: { pos: [0.0, 4.1, -0.45], rot: [1.1, -0.02, 0.08] },
  chassis_tub: { pos: [0.0, 0.18, -1.2], rot: [0.0, -0.1, 0] },
  glass_panel: { pos: [0.0, 1.62, -0.88], rot: [0.16, -0.1, -0.01] },
  psu_block: { pos: [-0.95, 2.55, -0.82], rot: [0.08, 0.22, 0] },
  nvme_blade: { pos: [1.05, 2.65, -0.82], rot: [0.0, -0.18, 0] },
  rf_antenna: { pos: [3.96, 0.56, 0.38], rot: [0.0, 0.0, -0.08] },
};

/**
 * Mobile portrait (390px) exploded positions using vertical headroom so outer bezel/shell
 * never clip viewport edges or overlap the inner 4 showcase modules.
 */
const MOBILE_EXPLODED_POS: Record<PartName, [number, number, number]> = {
  display_module: [-1.58, 3.25, 0.35],
  motherboard_module: [1.62, 3.25, 0.35],
  keyboard_module: [-1.68, 0.62, 1.15],
  rf_module: [1.65, 1.02, 1.05],
  monitor_front_bezel: [-2.55, 6.45, 0.02],
  monitor_back_shell: [2.62, 6.45, -0.55],
  gpu_module: [0.0, 5.15, -0.45],
  chassis_tub: [0.0, -0.55, -1.2],
  glass_panel: [0.0, 1.72, -0.88],
  psu_block: [-0.58, 2.24, -0.82],
  nvme_blade: [0.62, 2.3, -0.82],
  rf_antenna: [2.62, 0.72, 0.38],
};

interface CloseupSpec {
  slug: CloseupSlug;
  slot: PinnedSlotId;
  inspectRot: [number, number, number];
  /** Camera & lookAt offsets relative to the target part's exploded world position */
  desktopCamOffset: [number, number, number];
  desktopLookOffset: [number, number, number];
  mobileCamOffset: [number, number, number];
  mobileLookOffset: [number, number, number];
}

/**
 * Relative close-up framing specs:
 * - Desktop places each inspected module squarely in the right open half (X 56%..92%)
 * - Mobile frames each module in the clean upper window above the bottom HUD (Y 11%..38%)
 */
export const CLOSEUP_SPECS: Record<CloseupSlug, CloseupSpec> = {
  foxback: {
    slug: 'foxback',
    slot: 'display_module',
    inspectRot: [0.02, -0.14, 0.0],
    desktopCamOffset: [-2.1, 0.04, 10.2],
    desktopLookOffset: [-2.1, 0.0, 0.0],
    mobileCamOffset: [0.0, -1.97, 12.15],
    mobileLookOffset: [0.0, -1.97, 0.0],
  },
  lynxpace: {
    slug: 'lynxpace',
    slot: 'motherboard_module',
    inspectRot: [1.461, -0.018, 0.159],
    desktopCamOffset: [-1.24, 0.04, 6.0],
    desktopLookOffset: [-1.24, 0.0, 0.0],
    mobileCamOffset: [0.0, -1.23, 7.43],
    mobileLookOffset: [0.0, -1.23, 0.0],
  },
  ghostcheck: {
    slug: 'ghostcheck',
    slot: 'rf_module',
    inspectRot: [1.442, -0.021, 0.159],
    desktopCamOffset: [-0.76, 0.06, 3.65],
    desktopLookOffset: [-0.76, 0.0, 0.0],
    mobileCamOffset: [0.0, -0.9, 5.4],
    mobileLookOffset: [0.0, -0.9, 0.0],
  },
  'vocab-ai': {
    slug: 'vocab-ai',
    slot: 'keyboard_module',
    inspectRot: [0.54, -0.14, -0.02],
    desktopCamOffset: [-2.02, 1.84, 9.45],
    desktopLookOffset: [-2.02, 0.0, 0.0],
    mobileCamOffset: [0.0, 0.03, 11.48],
    mobileLookOffset: [0.0, -1.65, 0.0],
  },
};

export const CLOSEUP_SLUGS: CloseupSlug[] = [
  'foxback',
  'lynxpace',
  'ghostcheck',
  'vocab-ai',
];

interface CamWaypoint {
  t: number;
  fov: number;
  dPos: [number, number, number];
  dLook: [number, number, number];
  mPos: [number, number, number];
  mLook: [number, number, number];
}

/**
 * Continuous 4-beat scroll camera path (ZERO dead plateaus!).
 * Every scroll notch produces immediate, tactile physical motion:
 * - 0.00 -> 0.14: Hero assembled pull-back
 * - 0.14 -> 0.40: Unscrew & smooth glide into spacious exploded view
 * - 0.40 -> 0.72: Exploded interactive zone with gentle continuous orbital drift
 * - 0.72 -> 1.00: Reassembly + warm day -> deep obsidian night terminal framing
 */
const CAM_WAYPOINTS: CamWaypoint[] = [
  {
    t: 0.0,
    fov: 32,
    dPos: [-4.55, 3.22, 9.75],
    dLook: [-1.52, 1.38, -0.08],
    mPos: [-2.45, 3.28, 12.65],
    mLook: [0.05, 1.3, -0.08],
  },
  {
    t: 0.14,
    fov: 33,
    dPos: [-2.45, 2.95, 12.2],
    dLook: [-0.72, 1.78, 0.0],
    mPos: [-1.1, 2.92, 15.2],
    mLook: [0.0, 1.62, 0.0],
  },
  {
    t: 0.28,
    fov: 34,
    dPos: [-0.65, 2.72, 15.2],
    dLook: [-0.14, 2.02, 0.0],
    mPos: [-0.45, 2.66, 21.0],
    mLook: [0.0, 1.98, 0.0],
  },
  {
    t: 0.4,
    fov: 34,
    dPos: [0.45, 2.62, 18.4],
    dLook: [0.0, 2.15, 0.0],
    mPos: [0.55, 2.65, 27.0],
    mLook: [0.0, 2.38, 0.0],
  },
  {
    t: 0.56,
    fov: 34,
    dPos: [0.0, 2.52, 18.0],
    dLook: [0.0, 2.15, 0.0],
    mPos: [0.0, 2.6, 26.5],
    mLook: [0.0, 2.38, 0.0],
  },
  {
    t: 0.72,
    fov: 34,
    dPos: [-0.45, 2.6, 18.4],
    dLook: [0.0, 2.15, 0.0],
    mPos: [-0.55, 2.64, 27.0],
    mLook: [0.0, 2.38, 0.0],
  },
  {
    t: 0.86,
    fov: 33,
    dPos: [2.65, 2.78, 10.45],
    dLook: [1.05, 1.58, -0.05],
    mPos: [1.2, 2.68, 13.8],
    mLook: [0.0, 0.92, -0.05],
  },
  {
    t: 1.0,
    fov: 32,
    dPos: [3.45, 2.74, 9.65],
    dLook: [1.34, 1.54, -0.08],
    mPos: [1.65, 2.58, 13.4],
    mLook: [0.0, 0.72, -0.08],
  },
];

const PART_NAMES = Object.keys(ASSEMBLED_POSES) as PartName[];

const EMPTY_INSPECTION: InspectionInput = {
  isInspecting: false,
  activeSlug: null,
  fromSlug: null,
  blend: 0,
  switchProgress: 1,
};

/** Pre-allocated scratch evaluation object to keep 0 per-frame GC allocations */
export function createTimelineState(): TimelineEvaluation {
  const partPoses = {} as Record<PartName, EvaluatedPose>;
  PART_NAMES.forEach((name) => {
    partPoses[name] = { pos: new THREE.Vector3(), rot: new THREE.Euler() };
  });
  return {
    beat: 'hero',
    activeSlot: null,
    explodeFactor: 0,
    screwFactor: 0,
    pinOpacity: 0,
    nightMix: 0,
    groundedWeight: 1,
    cableOpacity: 1,
    fanBoost: 1,
    keyboardRipple: false,
    cameraPos: new THREE.Vector3(),
    cameraLookAt: new THREE.Vector3(),
    cameraFov: 34,
    partPoses,
  };
}

function getExplodedCoords(name: PartName, isMobile: boolean): [number, number, number] {
  return isMobile ? MOBILE_EXPLODED_POS[name] : EXPLODED_POSES[name].pos;
}

const _focusCenter = new THREE.Vector3();
const _fromCenter = new THREE.Vector3();
const _toCenter = new THREE.Vector3();
const _delta = new THREE.Vector3();
const _baseCamPos = new THREE.Vector3();
const _baseCamLook = new THREE.Vector3();
const _inspectCamPos = new THREE.Vector3();
const _inspectCamLook = new THREE.Vector3();
const _fromCamPos = new THREE.Vector3();
const _fromCamLook = new THREE.Vector3();
const _toCamPos = new THREE.Vector3();
const _toCamLook = new THREE.Vector3();

function computeCloseupCamera(
  spec: CloseupSpec,
  isMobile: boolean,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3,
): void {
  const [px, py, pz] = getExplodedCoords(spec.slot, isMobile);
  const camOff = isMobile ? spec.mobileCamOffset : spec.desktopCamOffset;
  const lookOff = isMobile ? spec.mobileLookOffset : spec.desktopLookOffset;
  outPos.set(px + camOff[0], py + camOff[1], pz + camOff[2]);
  outLook.set(px + lookOff[0], py + lookOff[1], pz + lookOff[2]);
}

export function evaluateTimeline(
  t: number,
  elapsedSec: number,
  aspect: number,
  isMobile: boolean,
  reducedMotion: boolean,
  out: TimelineEvaluation,
  inspection: InspectionInput = EMPTY_INSPECTION,
): TimelineEvaluation {
  const clampedT = clamp01(t);

  // Explode curve: opens smoothly 0.16 -> 0.40, stays open 0.40 -> 0.72, reassembles 0.72 -> 0.88
  const openF = smoothstep(0.16, 0.4, clampedT);
  const closeF = 1 - smoothstep(0.72, 0.88, clampedT);
  const explodeFactor = openF * closeF;

  // Screws eject BEFORE shell opens (0.08 -> 0.22) and spin back tight AFTER shell closes (0.84 -> 0.94)
  const screwOut = smoothstep(0.08, 0.22, clampedT);
  const screwIn = 1 - smoothstep(0.84, 0.94, clampedT);
  const screwFactor = screwOut * screwIn;

  // Lift entire assembly softly while unscrewing/floating
  const liftY =
    0.28 *
    (smoothstep(0.11, 0.22, clampedT) * (1 - smoothstep(0.83, 0.93, clampedT)));

  // Night lighting crossfade (0.74 -> 0.90)
  const nightMix = smoothstep(0.74, 0.9, clampedT);

  // Desk contact shadow & power cable grounding
  const groundedWeight =
    1 - smoothstep(0.1, 0.18, clampedT) + smoothstep(0.85, 0.93, clampedT);
  const cableOpacity =
    1 - smoothstep(0.09, 0.16, clampedT) + smoothstep(0.86, 0.94, clampedT);

  // Decoupled interactive close-up inspection blend (smoothly gated by explodeFactor)
  const rawInspectBlend = clamp01(inspection.blend);
  const inspectBlend = rawInspectBlend * smoothstep(0.35, 0.82, explodeFactor);
  const smoothInspect = smoothstep(0, 1, inspectBlend);
  const activeSpec = inspection.activeSlug ? CLOSEUP_SPECS[inspection.activeSlug] : null;
  const fromSpec =
    inspection.fromSlug && inspection.fromSlug !== inspection.activeSlug
      ? CLOSEUP_SPECS[inspection.fromSlug]
      : null;
  const switchT = fromSpec ? smoothstep(0, 1, clamp01(inspection.switchProgress)) : 1;

  // Pins visible during spacious exploded beat, smoothly fading out during close-up inspection
  const basePinOpacity =
    smoothstep(0.37, 0.43, clampedT) * (1 - smoothstep(0.7, 0.75, clampedT));
  const pinOpacity = basePinOpacity * (1 - smoothstep(0.04, 0.32, smoothInspect));

  // Resolve discrete beat (exits close-up HUD immediately when isInspecting becomes false)
  let beat: BeatId;
  if (inspection.isInspecting && activeSpec && inspectBlend > 0.08) {
    beat = activeSpec.slug;
  } else if (clampedT < 0.14) {
    beat = 'hero';
  } else if (clampedT < 0.4) {
    beat = 'unscrew';
  } else if (clampedT < 0.72) {
    beat = 'exploded';
  } else if (clampedT < 0.86) {
    beat = 'unscrew';
  } else {
    beat = 'night';
  }

  // Evaluate 12 base part transforms
  PART_NAMES.forEach((name, idx) => {
    const a = ASSEMBLED_POSES[name];
    const e = EXPLODED_POSES[name];
    const [ex, ey, ez] = getExplodedCoords(name, isMobile);
    const target = out.partPoses[name];

    // Subtle zero-G micro-bob during exploded view (settles cleanly when inspecting)
    const bob =
      !reducedMotion && explodeFactor > 0.45 && smoothInspect < 0.85
        ? Math.sin(elapsedSec * 1.25 + idx * 0.85) * 0.024 * explodeFactor * (1 - smoothInspect)
        : 0;

    target.pos.set(
      lerp(a.pos[0], ex, explodeFactor),
      lerp(a.pos[1], ey, explodeFactor) + liftY * (1 - explodeFactor) + bob,
      lerp(a.pos[2], ez, explodeFactor),
    );

    let rx = lerp(a.rot[0], e.rot[0], explodeFactor);
    let ry = lerp(a.rot[1], e.rot[1], explodeFactor);
    let rz = lerp(a.rot[2], e.rot[2], explodeFactor);

    // Apply smooth inspection orientation + subtle sway on active (and outgoing during switch) slot
    let partFocusWeight = 0;
    let specForRot: CloseupSpec | null = null;
    if (activeSpec && name === activeSpec.slot) {
      partFocusWeight = smoothInspect * switchT;
      specForRot = activeSpec;
    } else if (fromSpec && name === fromSpec.slot) {
      partFocusWeight = smoothInspect * (1 - switchT);
      specForRot = fromSpec;
    }

    if (specForRot && partFocusWeight > 0.001) {
      rx = lerp(rx, specForRot.inspectRot[0], partFocusWeight);
      ry = lerp(ry, specForRot.inspectRot[1], partFocusWeight);
      rz = lerp(rz, specForRot.inspectRot[2], partFocusWeight);
      if (!reducedMotion) {
        if (Math.abs(rx) > 1.0) {
          rz -= Math.sin(elapsedSec * 0.85) * 0.056 * partFocusWeight;
          rx += Math.cos(elapsedSec * 0.58) * 0.015 * partFocusWeight;
        } else {
          ry += Math.sin(elapsedSec * 0.85) * 0.056 * partFocusWeight;
          rx += Math.cos(elapsedSec * 0.58) * 0.017 * partFocusWeight;
        }
      }
    }

    target.rot.set(rx, ry, rz);
  });

  // Zero-photobombing radial push-out during close-up inspection.
  // When switching directly between two components (fromSpec -> activeSpec), all 10 other
  // parts remain smoothly pushed out (pushWeight = smoothInspect) without ever snapping back!
  if (activeSpec && smoothInspect > 0.001) {
    _toCenter.copy(out.partPoses[activeSpec.slot].pos);
    if (fromSpec) {
      _fromCenter.copy(out.partPoses[fromSpec.slot].pos);
      _focusCenter.lerpVectors(_fromCenter, _toCenter, switchT);
    } else {
      _focusCenter.copy(_toCenter);
    }

    PART_NAMES.forEach((name) => {
      let keepWeight = 0;
      if (name === activeSpec.slot) {
        keepWeight = switchT;
      } else if (fromSpec && name === fromSpec.slot) {
        keepWeight = 1 - switchT;
      }

      const pushWeight = smoothInspect * (1 - keepWeight);
      if (pushWeight <= 0.001) return;

      const p = out.partPoses[name].pos;
      _delta.subVectors(p, _focusCenter);
      if (_delta.lengthSq() < 0.001) _delta.set(1, 0.5, -1);
      _delta.normalize();
      p.addScaledVector(_delta, 20.0 * pushWeight);
      p.z -= 5.0 * pushWeight;
    });
  }

  // Interpolate Base Scroll Camera Waypoints
  let w0 = CAM_WAYPOINTS[0]!;
  let w1 = CAM_WAYPOINTS[CAM_WAYPOINTS.length - 1]!;
  for (let i = 0; i < CAM_WAYPOINTS.length - 1; i++) {
    const a = CAM_WAYPOINTS[i]!;
    const b = CAM_WAYPOINTS[i + 1]!;
    if (clampedT >= a.t && clampedT <= b.t) {
      w0 = a;
      w1 = b;
      break;
    }
  }
  const segSpan = Math.max(0.0001, w1.t - w0.t);
  const segT = smoothstep(0, 1, (clampedT - w0.t) / segSpan);

  const p0 = isMobile ? w0.mPos : w0.dPos;
  const p1 = isMobile ? w1.mPos : w1.dPos;
  const l0 = isMobile ? w0.mLook : w0.dLook;
  const l1 = isMobile ? w1.mLook : w1.dLook;

  const breathStrength = reducedMotion
    ? 0
    : beat === 'hero'
      ? 1.0
      : beat === 'exploded'
        ? 0.72
        : 0.22;
  const breathX = Math.sin(elapsedSec * 0.52) * 0.042 * breathStrength;
  const breathY = Math.cos(elapsedSec * 0.39) * 0.026 * breathStrength;

  _baseCamPos.set(
    lerp(p0[0], p1[0], segT) + breathX,
    lerp(p0[1], p1[1], segT) + breathY,
    lerp(p0[2], p1[2], segT),
  );
  _baseCamLook.set(
    lerp(l0[0], l1[0], segT),
    lerp(l0[1], l1[1], segT),
    lerp(l0[2], l1[2], segT),
  );
  const baseFov = lerp(w0.fov, w1.fov, segT);

  // Blend smoothly into Close-Up Inspection Camera when active
  if (activeSpec && smoothInspect > 0.001) {
    computeCloseupCamera(activeSpec, isMobile, _toCamPos, _toCamLook);
    if (fromSpec && switchT < 0.999) {
      computeCloseupCamera(fromSpec, isMobile, _fromCamPos, _fromCamLook);
      _inspectCamPos.lerpVectors(_fromCamPos, _toCamPos, switchT);
      _inspectCamLook.lerpVectors(_fromCamLook, _toCamLook, switchT);
    } else {
      _inspectCamPos.copy(_toCamPos);
      _inspectCamLook.copy(_toCamLook);
    }

    out.cameraPos.lerpVectors(_baseCamPos, _inspectCamPos, smoothInspect);
    out.cameraLookAt.lerpVectors(_baseCamLook, _inspectCamLook, smoothInspect);
    out.cameraFov = lerp(baseFov, 30, smoothInspect);
  } else {
    out.cameraPos.copy(_baseCamPos);
    out.cameraLookAt.copy(_baseCamLook);
    out.cameraFov = baseFov;
  }

  // Aspect-adaptive framing guard so narrow desktop/tablet viewports never clip hardware
  const refAspect = isMobile ? 0.56 : 1.48;
  if (aspect < refAspect) {
    const distScale = Math.min(refAspect / Math.max(0.4, aspect), 1.65);
    _delta.subVectors(out.cameraPos, out.cameraLookAt).multiplyScalar(distScale);
    out.cameraPos.copy(out.cameraLookAt).add(_delta);
  }

  out.beat = beat;
  out.activeSlot = inspection.isInspecting && activeSpec && smoothInspect > 0.08 ? activeSpec.slot : null;
  out.explodeFactor = explodeFactor;
  out.screwFactor = screwFactor;
  out.pinOpacity = pinOpacity;
  out.nightMix = nightMix;
  out.groundedWeight = clamp01(groundedWeight);
  out.cableOpacity = clamp01(cableOpacity);
  out.fanBoost = beat === 'exploded' ? 1.65 : 1.15;
  out.keyboardRipple = beat === 'vocab-ai' && !reducedMotion;

  return out;
}
