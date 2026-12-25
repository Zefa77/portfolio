import * as THREE from 'three';
import type { PinnedSlotId } from '../types';

export type BeatId =
  | 'hero'
  | 'unscrew'
  | 'exploded'
  | 'foxback'
  | 'lynxpace'
  | 'ghostcheck'
  | 'vocab-ai'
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

/** Assembled CAD coordinates (1 unit = 10cm, desk floor y = 0) */
export const ASSEMBLED_POSES: Record<PartName, PartPose> = {
  display_module: { pos: [0.0, 2.18, -0.23], rot: [-0.05, 0, 0] },
  monitor_front_bezel: { pos: [0.0, 2.18, -0.19], rot: [-0.05, 0, 0] },
  monitor_back_shell: { pos: [0.0, 2.18, -0.34], rot: [-0.05, 0, 0] },
  chassis_tub: { pos: [0.0, 0.0, -0.25], rot: [0, 0, 0] },
  glass_panel: { pos: [0.0, 0.785, -0.25], rot: [0, 0, 0] },
  motherboard_module: { pos: [-0.34, 0.175, -0.28], rot: [0, 0, 0] },
  gpu_module: { pos: [-0.34, 0.56, -0.2], rot: [0, 0, 0] },
  rf_module: { pos: [0.82, 0.23, -0.34], rot: [0, 0, 0] },
  rf_antenna: { pos: [1.02, 0.78, -0.78], rot: [0, 0, -0.06] },
  psu_block: { pos: [0.84, 0.36, 0.25], rot: [0, 0, 0] },
  nvme_blade: { pos: [-0.96, 0.58, -0.82], rot: [0, 0, 0] },
  keyboard_module: { pos: [0.0, 0.0, 1.12], rot: [0.105, 0, 0] },
};

/** Full Exploded View coordinates (t = 0.16..0.24) — balanced 4-quadrant pinned showcase */
export const EXPLODED_POSES: Record<PartName, PartPose> = {
  display_module: { pos: [-1.58, 2.26, 0.48], rot: [0.02, 0.28, 0] },
  motherboard_module: { pos: [1.52, 2.3, 0.22], rot: [1.44, -0.26, 0.05] },
  gpu_module: { pos: [0.02, 3.22, -0.08], rot: [1.14, -0.14, 0.03] },
  rf_module: { pos: [1.58, 1.14, 0.88], rot: [1.34, -0.22, 0.0] },
  keyboard_module: { pos: [-1.62, 0.62, 1.05], rot: [0.36, 0.24, -0.04] },
  monitor_front_bezel: { pos: [-3.12, 2.22, 0.62], rot: [0.0, 0.4, 0] },
  monitor_back_shell: { pos: [3.1, 2.38, -0.88], rot: [0.0, -0.22, 0] },
  chassis_tub: { pos: [0.16, 0.26, -0.62], rot: [0.0, -0.16, 0] },
  glass_panel: { pos: [0.12, 1.32, -0.58], rot: [0.14, -0.16, -0.03] },
  psu_block: { pos: [-0.36, 1.48, 0.28], rot: [0.08, 0.22, 0] },
  nvme_blade: { pos: [0.88, 3.45, -0.42], rot: [0.0, -0.14, 0] },
  rf_antenna: { pos: [2.52, 3.25, -0.25], rot: [0.0, 0.0, -0.12] },
};

interface CloseupSpec {
  beat: BeatId;
  slot: PinnedSlotId;
  start: number;
  end: number;
  inspectRot: [number, number, number];
  desktopCam: [number, number, number];
  desktopLook: [number, number, number];
  mobileCam: [number, number, number];
  mobileLook: [number, number, number];
}

/** 4 generous close-up plateaus covering 0.24..0.84 (0.15 each) for Zefa77's 4 real projects */
const CLOSEUPS: CloseupSpec[] = [
  {
    beat: 'foxback',
    slot: 'display_module',
    start: 0.24,
    end: 0.39,
    inspectRot: [0.02, -0.14, 0.0],
    desktopCam: [-2.72, 2.3, 7.25],
    desktopLook: [-2.62, 2.26, 0.48],
    // Mobile part center: (-1.58 * 0.56, 2.26 * 1.05, 0.48) = (-0.885, 2.373, 0.48)
    mobileCam: [-0.885, 0.62, 12.48],
    mobileLook: [-0.885, 0.62, 0.48],
  },
  {
    beat: 'lynxpace',
    slot: 'motherboard_module',
    start: 0.39,
    end: 0.54,
    inspectRot: [1.52, -0.14, 0.03],
    desktopCam: [0.52, 2.34, 4.18],
    desktopLook: [0.6, 2.3, 0.22],
    // Mobile part center: (1.52 * 0.56, 2.30 * 1.05, 0.22) = (0.851, 2.415, 0.22)
    mobileCam: [0.851, 1.28, 7.62],
    mobileLook: [0.851, 1.28, 0.22],
  },
  {
    beat: 'ghostcheck',
    slot: 'rf_module',
    start: 0.54,
    end: 0.69,
    inspectRot: [1.48, -0.15, 0.0],
    desktopCam: [0.8, 1.24, 3.55],
    desktopLook: [0.87, 1.14, 0.88],
    // Mobile part center: (1.58 * 0.56, 1.14 * 1.05, 0.88) = (0.885, 1.197, 0.88)
    mobileCam: [0.885, 0.37, 6.28],
    mobileLook: [0.885, 0.37, 0.88],
  },
  {
    beat: 'vocab-ai',
    slot: 'keyboard_module',
    start: 0.69,
    end: 0.84,
    inspectRot: [0.56, -0.14, -0.02],
    desktopCam: [-2.68, 2.18, 6.65],
    desktopLook: [-2.56, 0.62, 1.05],
    // Mobile part center: (-1.62 * 0.56, 0.62 * 1.05, 1.05) = (-0.907, 0.651, 1.05)
    mobileCam: [-0.907, 0.85, 11.65],
    mobileLook: [-0.907, -0.95, 1.05],
  },
];

interface CamWaypoint {
  t: number;
  fov: number;
  dPos: [number, number, number];
  dLook: [number, number, number];
  mPos: [number, number, number];
  mLook: [number, number, number];
}

const CAM_WAYPOINTS: CamWaypoint[] = [
  {
    t: 0.0,
    fov: 34,
    dPos: [-1.92, 2.28, 9.05],
    dLook: [-1.72, 1.48, 0.0],
    mPos: [0.22, 2.45, 11.2],
    mLook: [0.0, 1.02, 0.0],
  },
  {
    t: 0.08,
    fov: 34,
    dPos: [-1.88, 2.42, 8.45],
    dLook: [-0.95, 1.5, 0.0],
    mPos: [-0.75, 2.52, 11.2],
    mLook: [0.0, 1.25, 0.0],
  },
  {
    t: 0.125,
    fov: 34,
    dPos: [-2.05, 2.55, 8.55],
    dLook: [0.0, 1.65, 0.0],
    mPos: [-1.45, 2.6, 11.8],
    mLook: [0.0, 1.5, 0.0],
  },
  {
    t: 0.175,
    fov: 34,
    dPos: [0.1, 2.28, 10.6],
    dLook: [0.02, 1.84, 0.0],
    mPos: [0.08, 2.32, 14.6],
    mLook: [0.0, 1.86, 0.0],
  },
  {
    t: 0.23,
    fov: 34,
    dPos: [-0.15, 2.34, 10.7],
    dLook: [0.0, 1.84, 0.0],
    mPos: [-0.08, 2.32, 14.6],
    mLook: [0.0, 1.86, 0.0],
  },
  // 4 Close-up plateaus (0.24-0.39, 0.39-0.54, 0.54-0.69, 0.69-0.84)
  {
    t: 0.275,
    fov: 30,
    dPos: CLOSEUPS[0]!.desktopCam,
    dLook: CLOSEUPS[0]!.desktopLook,
    mPos: CLOSEUPS[0]!.mobileCam,
    mLook: CLOSEUPS[0]!.mobileLook,
  },
  {
    t: 0.355,
    fov: 30,
    dPos: CLOSEUPS[0]!.desktopCam,
    dLook: CLOSEUPS[0]!.desktopLook,
    mPos: CLOSEUPS[0]!.mobileCam,
    mLook: CLOSEUPS[0]!.mobileLook,
  },
  {
    t: 0.425,
    fov: 30,
    dPos: CLOSEUPS[1]!.desktopCam,
    dLook: CLOSEUPS[1]!.desktopLook,
    mPos: CLOSEUPS[1]!.mobileCam,
    mLook: CLOSEUPS[1]!.mobileLook,
  },
  {
    t: 0.505,
    fov: 30,
    dPos: CLOSEUPS[1]!.desktopCam,
    dLook: CLOSEUPS[1]!.desktopLook,
    mPos: CLOSEUPS[1]!.mobileCam,
    mLook: CLOSEUPS[1]!.mobileLook,
  },
  {
    t: 0.575,
    fov: 30,
    dPos: CLOSEUPS[2]!.desktopCam,
    dLook: CLOSEUPS[2]!.desktopLook,
    mPos: CLOSEUPS[2]!.mobileCam,
    mLook: CLOSEUPS[2]!.mobileLook,
  },
  {
    t: 0.655,
    fov: 30,
    dPos: CLOSEUPS[2]!.desktopCam,
    dLook: CLOSEUPS[2]!.desktopLook,
    mPos: CLOSEUPS[2]!.mobileCam,
    mLook: CLOSEUPS[2]!.mobileLook,
  },
  {
    t: 0.725,
    fov: 30,
    dPos: CLOSEUPS[3]!.desktopCam,
    dLook: CLOSEUPS[3]!.desktopLook,
    mPos: CLOSEUPS[3]!.mobileCam,
    mLook: CLOSEUPS[3]!.mobileLook,
  },
  {
    t: 0.805,
    fov: 30,
    dPos: CLOSEUPS[3]!.desktopCam,
    dLook: CLOSEUPS[3]!.desktopLook,
    mPos: CLOSEUPS[3]!.mobileCam,
    mLook: CLOSEUPS[3]!.mobileLook,
  },
  // Reassembly + Night Interactive Terminal (0.84-1.00)
  {
    t: 0.895,
    fov: 34,
    dPos: [0.42, 2.24, 7.6],
    dLook: [0.35, 1.58, 0.0],
    mPos: [0.0, 2.28, 9.2],
    mLook: [0.0, 1.12, 0.0],
  },
  {
    t: 1.0,
    fov: 33,
    dPos: [0.76, 2.12, 6.75],
    dLook: [0.68, 1.56, 0.0],
    mPos: [0.0, 2.14, 8.65],
    mLook: [0.0, 1.02, 0.0],
  },
];

const PART_NAMES = Object.keys(ASSEMBLED_POSES) as PartName[];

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

const _activePos = new THREE.Vector3();
const _delta = new THREE.Vector3();

export function evaluateTimeline(
  t: number,
  elapsedSec: number,
  aspect: number,
  isMobile: boolean,
  reducedMotion: boolean,
  out: TimelineEvaluation,
): TimelineEvaluation {
  const clampedT = clamp01(t);

  // Explode curve: opens over 0.095 -> 0.165, holds at 1.0 through 4 close-ups, reassembles 0.84 -> 0.915
  const openF = smoothstep(0.095, 0.165, clampedT);
  const closeF = 1 - smoothstep(0.84, 0.915, clampedT);
  const explodeFactor = openF * closeF;

  // Screws eject BEFORE shell opens (0.075 -> 0.115) and spin back tight AFTER shell closes (0.895 -> 0.945)
  const screwOut = smoothstep(0.075, 0.115, clampedT);
  const screwIn = 1 - smoothstep(0.895, 0.945, clampedT);
  const screwFactor = screwOut * screwIn;

  // Lift entire assembly softly while unscrewing/floating
  const liftY =
    0.28 *
    (smoothstep(0.078, 0.115, clampedT) * (1 - smoothstep(0.895, 0.945, clampedT)));

  // Pins visible during Full Exploded View plateau
  const pinOpacity =
    smoothstep(0.155, 0.175, clampedT) * (1 - smoothstep(0.228, 0.245, clampedT));

  // Night lighting mix (0.84 -> 0.92)
  const nightMix = smoothstep(0.84, 0.92, clampedT);

  // Desk contact shadow weight
  const groundedWeight =
    1 - smoothstep(0.072, 0.108, clampedT) + smoothstep(0.9, 0.945, clampedT);
  const cableOpacity =
    1 - smoothstep(0.07, 0.102, clampedT) + smoothstep(0.905, 0.95, clampedT);

  // Resolve active discrete beat cleanly (zero flash gaps!)
  let beat: BeatId = 'hero';
  let activeCloseup: CloseupSpec | null = null;
  let focusWeight = 0;

  if (clampedT < 0.068) {
    beat = 'hero';
  } else if (clampedT < 0.155) {
    beat = 'unscrew';
  } else if (clampedT < 0.24) {
    beat = 'exploded';
  } else if (clampedT >= 0.865) {
    beat = 'night';
  } else if (clampedT >= 0.84) {
    beat = 'unscrew';
  } else {
    for (const c of CLOSEUPS) {
      if (clampedT >= c.start && clampedT < c.end) {
        beat = c.beat;
        activeCloseup = c;
        focusWeight =
          smoothstep(c.start, c.start + 0.028, clampedT) *
          (1 - smoothstep(c.end - 0.026, c.end, clampedT));
        break;
      }
    }
  }

  // Evaluate part transforms
  const mobileXScale = isMobile ? 0.56 : 1.0;
  const mobileYScale = isMobile ? 1.05 : 1.0;

  PART_NAMES.forEach((name, idx) => {
    const a = ASSEMBLED_POSES[name];
    const e = EXPLODED_POSES[name];
    const target = out.partPoses[name];

    const ex = e.pos[0] * mobileXScale;
    const ey = e.pos[1] * mobileYScale;
    const ez = e.pos[2];

    // Automatic floating zero-G micro-bob during exploded view
    const bob =
      !reducedMotion && explodeFactor > 0.45 && focusWeight < 0.5
        ? Math.sin(elapsedSec * 1.25 + idx * 0.85) * 0.026 * explodeFactor * (1 - focusWeight)
        : 0;

    target.pos.set(
      lerp(a.pos[0], ex, explodeFactor),
      lerp(a.pos[1], ey, explodeFactor) + liftY * (1 - explodeFactor) + bob,
      lerp(a.pos[2], ez, explodeFactor),
    );

    let rx = lerp(a.rot[0], e.rot[0], explodeFactor);
    let ry = lerp(a.rot[1], e.rot[1], explodeFactor);
    let rz = lerp(a.rot[2], e.rot[2], explodeFactor);

    // Automatic slow inspection sway during close-ups so hardware gleams alive
    if (activeCloseup && name === activeCloseup.slot && focusWeight > 0) {
      rx = lerp(rx, activeCloseup.inspectRot[0], focusWeight);
      ry = lerp(ry, activeCloseup.inspectRot[1], focusWeight);
      rz = lerp(rz, activeCloseup.inspectRot[2], focusWeight);
      if (!reducedMotion) {
        ry += Math.sin(elapsedSec * 0.85) * 0.058 * focusWeight;
        rx += Math.cos(elapsedSec * 0.58) * 0.018 * focusWeight;
      }
    }

    target.rot.set(rx, ry, rz);
  });

  // Zero-photobombing radial push-out for non-active parts during close-up inspection
  if (activeCloseup && focusWeight > 0.001) {
    _activePos.copy(out.partPoses[activeCloseup.slot].pos);
    PART_NAMES.forEach((name) => {
      if (name === activeCloseup.slot) return;
      const p = out.partPoses[name].pos;
      _delta.subVectors(p, _activePos);
      if (_delta.lengthSq() < 0.001) _delta.set(1, 0.5, -1);
      _delta.normalize();
      p.addScaledVector(_delta, 10.5 * focusWeight);
      p.z -= 6.5 * focusWeight;
    });
  }

  // Interpolate Camera Waypoints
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

  // Subtle automatic camera breathing in hero & exploded beats so the workstation feels alive immediately
  const breathStrength = reducedMotion ? 0 : beat === 'hero' ? 1.0 : beat === 'exploded' ? 0.75 : 0.25;
  const breathX = Math.sin(elapsedSec * 0.52) * 0.045 * breathStrength;
  const breathY = Math.cos(elapsedSec * 0.39) * 0.028 * breathStrength;

  out.cameraPos.set(
    lerp(p0[0], p1[0], segT) + breathX,
    lerp(p0[1], p1[1], segT) + breathY,
    lerp(p0[2], p1[2], segT),
  );
  out.cameraLookAt.set(
    lerp(l0[0], l1[0], segT),
    lerp(l0[1], l1[1], segT),
    lerp(l0[2], l1[2], segT),
  );
  out.cameraFov = lerp(w0.fov, w1.fov, segT);

  // Aspect-adaptive framing guard so narrow desktop/tablet viewports never clip hardware
  const refAspect = isMobile ? 0.56 : 1.48;
  if (aspect < refAspect) {
    const distScale = Math.min(refAspect / Math.max(0.4, aspect), 1.65);
    _delta.subVectors(out.cameraPos, out.cameraLookAt).multiplyScalar(distScale);
    out.cameraPos.copy(out.cameraLookAt).add(_delta);
  }

  out.beat = beat;
  out.activeSlot = activeCloseup ? activeCloseup.slot : null;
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
