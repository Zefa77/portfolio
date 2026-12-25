import type * as THREE from 'three';
import type { HardwareSlotId } from '../data/projects';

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

export const ATELIER_COBALT_PALETTE: WorkstationPalette = {
  studioDay: '#1442D4',
  studioNight: '#060B18',
  shadowTint: '#06144D',
  chassisPrimary: '#1A4AE0',
  chassisSecondary: '#141B2D',
  aluminumTrim: '#D7E0EE',
  accentPrimary: '#38F2E6',
  accentGlow: '#38F2E6',
  pcbSolderMask: '#0E4D45',
  keycapLight: '#F0F4FA',
  keycapDark: '#141B2D',
};

export interface KeyboardRig {
  group: THREE.Group;
  keycapsMesh: THREE.InstancedMesh;
  pressKeyByCode: (code: string) => void;
  pressKeyByIndex: (idx: number) => string | null;
  triggerRipple: (time: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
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
  anchorLocal: THREE.Vector3;
  dir: 'up' | 'down';
  stemPx: number;
  targetT: number;
}
