import * as THREE from 'three';
import type { KeyboardRig, WorkstationPalette } from '../types';
import { createBeveledBoxGeometry } from './primitives';

interface KeySpec {
  code: string;
  char: string;
  widthU: number;
  kind: 'light' | 'dark' | 'accent' | 'glow';
}

const KEY_ROWS: KeySpec[][] = [
  [
    { code: 'Escape', char: 'ESC', widthU: 1, kind: 'accent' },
    { code: 'Digit1', char: '1', widthU: 1, kind: 'light' },
    { code: 'Digit2', char: '2', widthU: 1, kind: 'light' },
    { code: 'Digit3', char: '3', widthU: 1, kind: 'light' },
    { code: 'Digit4', char: '4', widthU: 1, kind: 'light' },
    { code: 'Digit5', char: '5', widthU: 1, kind: 'light' },
    { code: 'Digit6', char: '6', widthU: 1, kind: 'light' },
    { code: 'Digit7', char: '7', widthU: 1, kind: 'light' },
    { code: 'Digit8', char: '8', widthU: 1, kind: 'light' },
    { code: 'Digit9', char: '9', widthU: 1, kind: 'light' },
    { code: 'Digit0', char: '0', widthU: 1, kind: 'light' },
    { code: 'Minus', char: '-', widthU: 1, kind: 'light' },
    { code: 'Equal', char: '=', widthU: 1, kind: 'light' },
    { code: 'Backspace', char: 'BKSP', widthU: 2, kind: 'dark' },
  ],
  [
    { code: 'Tab', char: 'TAB', widthU: 1.5, kind: 'dark' },
    { code: 'KeyQ', char: 'q', widthU: 1, kind: 'light' },
    { code: 'KeyW', char: 'w', widthU: 1, kind: 'light' },
    { code: 'KeyE', char: 'e', widthU: 1, kind: 'light' },
    { code: 'KeyR', char: 'r', widthU: 1, kind: 'light' },
    { code: 'KeyT', char: 't', widthU: 1, kind: 'light' },
    { code: 'KeyY', char: 'y', widthU: 1, kind: 'light' },
    { code: 'KeyU', char: 'u', widthU: 1, kind: 'light' },
    { code: 'KeyI', char: 'i', widthU: 1, kind: 'light' },
    { code: 'KeyO', char: 'o', widthU: 1, kind: 'light' },
    { code: 'KeyP', char: 'p', widthU: 1, kind: 'light' },
    { code: 'BracketLeft', char: '[', widthU: 1, kind: 'light' },
    { code: 'BracketRight', char: ']', widthU: 1, kind: 'light' },
    { code: 'Backslash', char: '\\', widthU: 1.5, kind: 'dark' },
  ],
  [
    { code: 'CapsLock', char: 'LOCK', widthU: 1.75, kind: 'dark' },
    { code: 'KeyA', char: 'a', widthU: 1, kind: 'light' },
    { code: 'KeyS', char: 's', widthU: 1, kind: 'light' },
    { code: 'KeyD', char: 'd', widthU: 1, kind: 'light' },
    { code: 'KeyF', char: 'f', widthU: 1, kind: 'light' },
    { code: 'KeyG', char: 'g', widthU: 1, kind: 'light' },
    { code: 'KeyH', char: 'h', widthU: 1, kind: 'light' },
    { code: 'KeyJ', char: 'j', widthU: 1, kind: 'light' },
    { code: 'KeyK', char: 'k', widthU: 1, kind: 'light' },
    { code: 'KeyL', char: 'l', widthU: 1, kind: 'light' },
    { code: 'Semicolon', char: ';', widthU: 1, kind: 'light' },
    { code: 'Quote', char: "'", widthU: 1, kind: 'light' },
    { code: 'Enter', char: 'ENTER', widthU: 2.25, kind: 'accent' },
  ],
  [
    { code: 'ShiftLeft', char: 'SHIFT', widthU: 2.25, kind: 'dark' },
    { code: 'KeyZ', char: 'z', widthU: 1, kind: 'light' },
    { code: 'KeyX', char: 'x', widthU: 1, kind: 'light' },
    { code: 'KeyC', char: 'c', widthU: 1, kind: 'light' },
    { code: 'KeyV', char: 'v', widthU: 1, kind: 'light' },
    { code: 'KeyB', char: 'b', widthU: 1, kind: 'light' },
    { code: 'KeyN', char: 'n', widthU: 1, kind: 'light' },
    { code: 'KeyM', char: 'm', widthU: 1, kind: 'light' },
    { code: 'Comma', char: ',', widthU: 1, kind: 'light' },
    { code: 'Period', char: '.', widthU: 1, kind: 'light' },
    { code: 'Slash', char: '/', widthU: 1, kind: 'light' },
    { code: 'ShiftRight', char: 'MODE', widthU: 2.75, kind: 'dark' },
  ],
  [
    { code: 'ControlLeft', char: 'CTRL', widthU: 1.25, kind: 'dark' },
    { code: 'MetaLeft', char: 'CMD', widthU: 1.25, kind: 'dark' },
    { code: 'AltLeft', char: 'ALT', widthU: 1.25, kind: 'dark' },
    { code: 'Space', char: ' ', widthU: 6.25, kind: 'light' },
    { code: 'AltRight', char: 'FN', widthU: 1.25, kind: 'dark' },
    { code: 'ArrowLeft', char: 'RUN', widthU: 1.25, kind: 'dark' },
    { code: 'ArrowRight', char: 'SHARPEN', widthU: 2.5, kind: 'glow' },
  ],
];

interface FlatKey {
  spec: KeySpec;
  x: number;
  z: number;
  w: number;
}

export function createMechanicalKeyboard(
  palette: WorkstationPalette,
  chassisMat: THREE.Material,
  darkTrimMat: THREE.Material,
  brassMat: THREE.Material,
): KeyboardRig {
  const group = new THREE.Group();
  group.name = 'keyboard_module';

  // Milled CNC low-profile keyboard deck
  const trayGeo = createBeveledBoxGeometry(2.66, 0.12, 1.02, 0.08, 0.018);
  const tray = new THREE.Mesh(trayGeo, chassisMat);
  tray.position.y = 0.06;
  tray.castShadow = true;
  tray.receiveShadow = true;
  group.add(tray);

  // Machined dark-metal rear tilt foot bar + slim front contact rubber strip (grounds tilted deck flush on y = 0)
  const rearBarGeo = createBeveledBoxGeometry(2.28, 0.08, 0.06, 0.016, 0.008, {
    bevelSegments: 1,
    curveSegments: 3,
  });
  const rearBar = new THREE.Mesh(rearBarGeo, darkTrimMat);
  rearBar.position.set(0, -0.04, -0.39);
  rearBar.castShadow = true;
  rearBar.receiveShadow = true;
  group.add(rearBar);

  const frontPadGeo = new THREE.BoxGeometry(2.28, 0.006, 0.044);
  const frontPad = new THREE.Mesh(frontPadGeo, darkTrimMat);
  frontPad.position.set(0, -0.003, 0.44);
  group.add(frontPad);

  // Recessed dark switch well
  const wellGeo = new THREE.BoxGeometry(2.5, 0.03, 0.86);
  const well = new THREE.Mesh(wellGeo, darkTrimMat);
  well.position.y = 0.115;
  group.add(well);

  // Exposed brushed-brass switch plate rim
  const plateGeo = new THREE.BoxGeometry(2.54, 0.018, 0.9);
  const plate = new THREE.Mesh(plateGeo, brassMat);
  plate.position.y = 0.112;
  group.add(plate);

  // Flatten 65% layout into unit positions
  const flatKeys: FlatKey[] = [];
  const unit = 0.162;
  const rowPitch = 0.164;
  const totalCols = 15;
  const startX = -(totalCols * unit) / 2;
  const startZ = -((KEY_ROWS.length - 1) * rowPitch) / 2;

  KEY_ROWS.forEach((row, rIdx) => {
    let cursorU = 0;
    const z = startZ + rIdx * rowPitch;
    row.forEach((spec) => {
      const centerX = startX + (cursorU + spec.widthU * 0.5) * unit;
      flatKeys.push({
        spec,
        x: centerX,
        z,
        w: spec.widthU * unit - 0.016,
      });
      cursorU += spec.widthU;
    });
  });

  // Single low-poly InstancedMesh for all 61 sculpted keycaps (1 draw call, crisp chamfered silhouette)
  const capGeo = createBeveledBoxGeometry(1, 0.056, 0.144, 0.022, 0.008, {
    bevelSegments: 1,
    curveSegments: 3,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.46,
    metalness: 0.04,
  });

  const keycapsMesh = new THREE.InstancedMesh(capGeo, capMat, flatKeys.length);
  // Tray casts shadow onto desk; skipping 61 tiny recessed caps saves vertex work in shadow pass
  keycapsMesh.castShadow = false;
  keycapsMesh.receiveShadow = true;
  keycapsMesh.name = 'keyboard_keycaps';

  const codeToIndex = new Map<string, number>();
  const pressDepth = new Float32Array(flatKeys.length);
  const baseY = 0.148;
  const dummy = new THREE.Object3D();

  const colorLight = new THREE.Color(palette.keycapLight);
  const colorDark = new THREE.Color(palette.keycapDark);
  const colorAccent = new THREE.Color(palette.accentPrimary);
  const colorGlow = new THREE.Color(palette.accentGlow);

  const writeMatrix = (idx: number) => {
    const key = flatKeys[idx];
    if (!key) return;
    const depth = pressDepth[idx] ?? 0;
    dummy.position.set(key.x, baseY - depth * 0.024, key.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(key.w, 1, 1);
    dummy.updateMatrix();
    keycapsMesh.setMatrixAt(idx, dummy.matrix);
  };

  flatKeys.forEach((fk, idx) => {
    codeToIndex.set(fk.spec.code, idx);
    writeMatrix(idx);
    const col =
      fk.spec.kind === 'accent'
        ? colorAccent
        : fk.spec.kind === 'glow'
          ? colorGlow
          : fk.spec.kind === 'dark'
            ? colorDark
            : colorLight;
    keycapsMesh.setColorAt(idx, col);
  });
  keycapsMesh.instanceMatrix.needsUpdate = true;
  if (keycapsMesh.instanceColor) keycapsMesh.instanceColor.needsUpdate = true;
  group.add(keycapsMesh);

  let anyActive = false;

  return {
    group,
    keycapsMesh,
    pressKeyByCode: (code: string) => {
      const idx = codeToIndex.get(code);
      if (idx === undefined) return;
      pressDepth[idx] = 1.0;
      writeMatrix(idx);
      keycapsMesh.instanceMatrix.needsUpdate = true;
      anyActive = true;
    },
    pressKeyByIndex: (idx: number) => {
      const fk = flatKeys[idx];
      if (!fk) return null;
      pressDepth[idx] = 1.0;
      writeMatrix(idx);
      keycapsMesh.instanceMatrix.needsUpdate = true;
      anyActive = true;
      return fk.spec.char;
    },
    triggerRipple: (time: number) => {
      let changed = false;
      for (let i = 0; i < flatKeys.length; i++) {
        const fk = flatKeys[i];
        if (!fk) continue;
        const wave = Math.sin(time * 4.2 - fk.x * 2.4 - fk.z * 2.0);
        const depth = wave > 0.72 ? (wave - 0.72) / 0.28 : 0;
        if (Math.abs((pressDepth[i] ?? 0) - depth) > 0.015) {
          pressDepth[i] = depth;
          writeMatrix(i);
          changed = true;
          anyActive = true;
        }
      }
      if (changed) keycapsMesh.instanceMatrix.needsUpdate = true;
    },
    update: (dt: number) => {
      if (!anyActive) return;
      let stillMoving = false;
      const decay = Math.exp(-16 * dt);
      for (let i = 0; i < flatKeys.length; i++) {
        const cur = pressDepth[i] ?? 0;
        if (cur > 0.004) {
          pressDepth[i] = cur * decay;
          writeMatrix(i);
          stillMoving = true;
        } else if (cur !== 0) {
          pressDepth[i] = 0;
          writeMatrix(i);
        }
      }
      keycapsMesh.instanceMatrix.needsUpdate = true;
      anyActive = stillMoving;
    },
    dispose: () => {
      trayGeo.dispose();
      rearBarGeo.dispose();
      frontPadGeo.dispose();
      wellGeo.dispose();
      plateGeo.dispose();
      capGeo.dispose();
      capMat.dispose();
    },
  };
}
