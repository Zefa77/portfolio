import type * as THREE from 'three';
import type { HardwareSlotId } from '../data/projects';

export type PinnedSlotId =
  | 'display_module'
  | 'motherboard_module'
  | 'rf_module'
  | 'keyboard_module';

export interface WorkstationPalette {
  studioDay: string;
  studioNight: string;
  shadowTint: string;
  chassisPrimary: string;
  chassisSecondary: string;
  aluminumTrim: string;
  accentPrimary: string;
  accentGlow: string;
  pcbSolderMask: string;
  keycapLight: string;
  keycapDark: string;
}

export const STUDIO_STONE_PALETTE: WorkstationPalette = {
  studioDay: '#0B101D',
  studioNight: '#050811',
  shadowTint: '#03060E',
  chassisPrimary: '#1E2432',
  chassisSecondary: '#111622',
  aluminumTrim: '#C5CFDF',
  accentPrimary: '#FF6B4A',
  accentGlow: '#38BDF8',
  pcbSolderMask: '#173A2E',
  keycapLight: '#283144',
  keycapDark: '#161B28',
};

/** Backwards-compatible alias for STUDIO_STONE_PALETTE */
export const ATELIER_COBALT_PALETTE: WorkstationPalette = STUDIO_STONE_PALETTE;

export interface KeyboardRig {
  group: THREE.Group;
  keycapsMesh: THREE.InstancedMesh;
  pressKeyByCode: (code: string) => void;
  pressKeyByIndex: (idx: number) => string | null;
  triggerRipple: (time: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

export interface InteractiveHighlight {
  object: THREE.LineSegments;
  material: THREE.LineBasicMaterial;
}

export interface WorkstationRig {
  root: THREE.Group;
  parts: {
    display_module: THREE.Group;
    motherboard_module: THREE.Group;
    gpu_module: THREE.Group;
    rf_module: THREE.Group;
    keyboard_module: THREE.Group;
    monitor_front_bezel: THREE.Group;
    monitor_back_shell: THREE.Group;
    chassis_tub: THREE.Group;
    glass_panel: THREE.Group;
    psu_block: THREE.Group;
    nvme_blade: THREE.Group;
    rf_antenna: THREE.Group;
    power_cable: THREE.Group;
  };
  interactiveHitboxes: THREE.Mesh[];
  hoverHighlights: Record<PinnedSlotId, InteractiveHighlight>;
  spinningFans: THREE.Object3D[];
  screwsMesh: THREE.InstancedMesh;
  screwBaseTransforms: Array<{
    pos: THREE.Vector3;
    axis: THREE.Vector3;
    quat: THREE.Quaternion;
  }>;
  screenMaterial: THREE.MeshStandardMaterial;
  screenQuadMesh: THREE.Mesh;
  txLedMaterial: THREE.MeshStandardMaterial;
  keyboard: KeyboardRig;
  powerCableMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface PinAnchorSpec {
  slotId: HardwareSlotId;
  slug: string;
  label: string;
  subtitle: string;
  anchorLocal: THREE.Vector3;
  dir: 'up' | 'down';
  stemPx: number;
  targetT: number;
}
