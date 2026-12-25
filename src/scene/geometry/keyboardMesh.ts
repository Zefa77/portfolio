import * as THREE from 'three';
import type { KeyboardRig, WorkstationPalette } from '../types';
import {
  createBeveledBoxGeometry,
  createSculptedKeycapGeometry,
  createWindowFrameGeometry,
} from './primitives';

interface KeySpec {
  code: string;
  char: string;
  legend: string;
  subLegend?: string;
  widthU: number;
  kind: 'light' | 'dark' | 'accent' | 'glow';
  homing?: boolean;
}

const KEY_ROWS: KeySpec[][] = [
  [
    { code: 'Escape', char: 'ESC', legend: 'ESC', widthU: 1, kind: 'accent' },
    { code: 'Digit1', char: '1', legend: '1', subLegend: '!', widthU: 1, kind: 'light' },
    { code: 'Digit2', char: '2', legend: '2', subLegend: '@', widthU: 1, kind: 'light' },
    { code: 'Digit3', char: '3', legend: '3', subLegend: '#', widthU: 1, kind: 'light' },
    { code: 'Digit4', char: '4', legend: '4', subLegend: '$', widthU: 1, kind: 'light' },
    { code: 'Digit5', char: '5', legend: '5', subLegend: '%', widthU: 1, kind: 'light' },
    { code: 'Digit6', char: '6', legend: '6', subLegend: '^', widthU: 1, kind: 'light' },
    { code: 'Digit7', char: '7', legend: '7', subLegend: '&', widthU: 1, kind: 'light' },
    { code: 'Digit8', char: '8', legend: '8', subLegend: '*', widthU: 1, kind: 'light' },
    { code: 'Digit9', char: '9', legend: '9', subLegend: '(', widthU: 1, kind: 'light' },
    { code: 'Digit0', char: '0', legend: '0', subLegend: ')', widthU: 1, kind: 'light' },
    { code: 'Minus', char: '-', legend: '-', subLegend: '_', widthU: 1, kind: 'light' },
    { code: 'Equal', char: '=', legend: '=', subLegend: '+', widthU: 1, kind: 'light' },
    { code: 'Backspace', char: 'BKSP', legend: 'BKSP', widthU: 2, kind: 'dark' },
  ],
  [
    { code: 'Tab', char: 'TAB', legend: 'TAB', widthU: 1.5, kind: 'dark' },
    { code: 'KeyQ', char: 'q', legend: 'Q', widthU: 1, kind: 'light' },
    { code: 'KeyW', char: 'w', legend: 'W', widthU: 1, kind: 'light' },
    { code: 'KeyE', char: 'e', legend: 'E', widthU: 1, kind: 'light' },
    { code: 'KeyR', char: 'r', legend: 'R', widthU: 1, kind: 'light' },
    { code: 'KeyT', char: 't', legend: 'T', widthU: 1, kind: 'light' },
    { code: 'KeyY', char: 'y', legend: 'Y', widthU: 1, kind: 'light' },
    { code: 'KeyU', char: 'u', legend: 'U', widthU: 1, kind: 'light' },
    { code: 'KeyI', char: 'i', legend: 'I', widthU: 1, kind: 'light' },
    { code: 'KeyO', char: 'o', legend: 'O', widthU: 1, kind: 'light' },
    { code: 'KeyP', char: 'p', legend: 'P', widthU: 1, kind: 'light' },
    { code: 'BracketLeft', char: '[', legend: '[', subLegend: '{', widthU: 1, kind: 'light' },
    { code: 'BracketRight', char: ']', legend: ']', subLegend: '}', widthU: 1, kind: 'light' },
    { code: 'Backslash', char: '\\', legend: '\\', subLegend: '|', widthU: 1.5, kind: 'dark' },
  ],
  [
    { code: 'CapsLock', char: 'LOCK', legend: 'LOCK', widthU: 1.75, kind: 'dark' },
    { code: 'KeyA', char: 'a', legend: 'A', widthU: 1, kind: 'light' },
    { code: 'KeyS', char: 's', legend: 'S', widthU: 1, kind: 'light' },
    { code: 'KeyD', char: 'd', legend: 'D', widthU: 1, kind: 'light' },
    { code: 'KeyF', char: 'f', legend: 'F', widthU: 1, kind: 'light', homing: true },
    { code: 'KeyG', char: 'g', legend: 'G', widthU: 1, kind: 'light' },
    { code: 'KeyH', char: 'h', legend: 'H', widthU: 1, kind: 'light' },
    { code: 'KeyJ', char: 'j', legend: 'J', widthU: 1, kind: 'light', homing: true },
    { code: 'KeyK', char: 'k', legend: 'K', widthU: 1, kind: 'light' },
    { code: 'KeyL', char: 'l', legend: 'L', widthU: 1, kind: 'light' },
    { code: 'Semicolon', char: ';', legend: ';', subLegend: ':', widthU: 1, kind: 'light' },
    { code: 'Quote', char: "'", legend: "'", subLegend: '"', widthU: 1, kind: 'light' },
    { code: 'Enter', char: 'ENTER', legend: 'ENTER ↵', widthU: 2.25, kind: 'accent' },
  ],
  [
    { code: 'ShiftLeft', char: 'SHIFT', legend: 'SHIFT', widthU: 2.25, kind: 'dark' },
    { code: 'KeyZ', char: 'z', legend: 'Z', widthU: 1, kind: 'light' },
    { code: 'KeyX', char: 'x', legend: 'X', widthU: 1, kind: 'light' },
    { code: 'KeyC', char: 'c', legend: 'C', widthU: 1, kind: 'light' },
    { code: 'KeyV', char: 'v', legend: 'V', widthU: 1, kind: 'light' },
    { code: 'KeyB', char: 'b', legend: 'B', widthU: 1, kind: 'light' },
    { code: 'KeyN', char: 'n', legend: 'N', widthU: 1, kind: 'light' },
    { code: 'KeyM', char: 'm', legend: 'M', widthU: 1, kind: 'light' },
    { code: 'Comma', char: ',', legend: ',', subLegend: '<', widthU: 1, kind: 'light' },
    { code: 'Period', char: '.', legend: '.', subLegend: '>', widthU: 1, kind: 'light' },
    { code: 'Slash', char: '/', legend: '/', subLegend: '?', widthU: 1, kind: 'light' },
    { code: 'ShiftRight', char: 'MODE', legend: 'MODE', widthU: 2.75, kind: 'dark' },
  ],
  [
    { code: 'ControlLeft', char: 'CTRL', legend: 'CTRL', widthU: 1.25, kind: 'dark' },
    { code: 'MetaLeft', char: 'CMD', legend: 'CMD', widthU: 1.25, kind: 'dark' },
    { code: 'AltLeft', char: 'ALT', legend: 'ALT', widthU: 1.25, kind: 'dark' },
    { code: 'Space', char: ' ', legend: 'ZEFA-01', widthU: 6.25, kind: 'light' },
    { code: 'AltRight', char: 'FN', legend: 'FN', widthU: 1.25, kind: 'dark' },
    { code: 'ArrowLeft', char: 'RUN', legend: 'RUN', widthU: 1.25, kind: 'dark' },
    { code: 'ArrowRight', char: 'SHARPEN', legend: 'SHARPEN', widthU: 2.5, kind: 'glow' },
  ],
];

interface FlatKey {
  spec: KeySpec;
  row: number;
  cursorU: number;
  x: number;
  z: number;
  w: number;
}

/**
 * Generates a razor-sharp 2048x768 transparent legend atlas packed in the exact
 * 5-row x 15u keyboard geometry so wide modifier keys have zero horizontal stretch.
 */
function createKeycapLegendAtlas(flatKeys: FlatKey[], totalCols: number): THREE.CanvasTexture {
  const W = 2048;
  const H = 768;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize keyboard legend atlas 2D canvas');

  const rowH = H / KEY_ROWS.length;
  const uPx = W / totalCols;

  const drawAtlas = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'middle';

    for (const fk of flatKeys) {
      const { spec, row, cursorU } = fk;
      const cx0 = cursorU * uPx;
      const cw = spec.widthU * uPx;
      const cy0 = row * rowH;
      const cx = cx0 + cw * 0.5;
      const cy = cy0 + rowH * 0.5;

      const inkColor =
        spec.kind === 'light'
          ? '#F0F5FF'
          : spec.kind === 'glow'
            ? '#08101C'
            : spec.kind === 'accent'
              ? '#FFFFFF'
              : '#B8C6DF';
      const subInkColor =
        spec.kind === 'light' ? 'rgba(184, 204, 240, 0.58)' : 'rgba(184, 204, 240, 0.45)';

      if (spec.code === 'Space') {
        // Tactile minimalist center bar + subtle ZEFA-01 wordmark on dark matte-PBT spacebar
        ctx.fillStyle = 'rgba(167, 139, 250, 0.36)';
        ctx.fillRect(cx - 110, cy + 20, 220, 5);
        ctx.fillStyle = 'rgba(220, 232, 255, 0.56)';
        ctx.font = '600 22px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('ZEFA-01 // 0.8B LOCAL', cx, cy - 12);
        continue;
      }

      if (spec.subLegend) {
        // Dual-legend key (numbers & symbols)
        ctx.fillStyle = subInkColor;
        ctx.font = '600 28px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(spec.subLegend, cx0 + 24, cy0 + rowH * 0.3);

        ctx.fillStyle = inkColor;
        ctx.font = '700 42px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(spec.legend, cx, cy0 + rowH * 0.64);
      } else if (spec.legend.length === 1) {
        // Single-character alpha keycap (crisp high-contrast dye-sub style)
        ctx.fillStyle = inkColor;
        ctx.font = '700 50px "Satoshi", "JetBrains Mono", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(spec.legend, cx, cy - 2);

        if (spec.homing) {
          // Precision tactile homing bar under F and J
          ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
          ctx.fillRect(cx - 20, cy0 + rowH * 0.78, 40, 5);
        }
      } else {
        // Modifier / action legend (ESC, TAB, LOCK, SHIFT, ENTER, CTRL, CMD, ALT, FN, RUN, SHARPEN)
        ctx.fillStyle = inkColor;
        const fontSize =
          spec.legend.length >= 7 ? 30 : spec.legend.length >= 5 ? 32 : 34;
        ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(spec.legend, cx, cy);

        // Subtle violet accent pip on SHARPEN (Vocab AI signature action key)
        if (spec.code === 'ArrowRight') {
          ctx.fillStyle = '#1E1B4B';
          ctx.beginPath();
          ctx.arc(cx0 + cw - 30, cy0 + 30, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  };

  drawAtlas();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    let disposed = false;
    const origDispose = tex.dispose.bind(tex);
    tex.dispose = () => {
      disposed = true;
      origDispose();
    };
    document.fonts.ready.then(() => {
      if (disposed) return;
      drawAtlas();
      tex.needsUpdate = true;
    });
  }

  return tex;
}

export function createMechanicalKeyboard(
  palette: WorkstationPalette,
  chassisMat: THREE.Material,
  darkTrimMat: THREE.Material,
  brassMat: THREE.Material,
  aluminumMat?: THREE.Material,
): KeyboardRig {
  const group = new THREE.Group();
  group.name = 'keyboard_module';

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTex.push(t);
    return t;
  };

  const alumMat =
    aluminumMat ??
    trackMat(
      new THREE.MeshStandardMaterial({
        color: palette.aluminumTrim,
        roughness: 0.42,
        metalness: 0.84,
      }),
    );

  // Milled CNC low-profile keyboard deck
  const trayGeo = trackGeo(createBeveledBoxGeometry(2.66, 0.12, 1.02, 0.08, 0.018));
  const tray = new THREE.Mesh(trayGeo, chassisMat);
  tray.position.y = 0.06;
  tray.castShadow = true;
  tray.receiveShadow = true;
  group.add(tray);

  // Chamfered anodized aluminum outer accent bezel rim framing the key well
  const bezelFrameGeo = trackGeo(
    createWindowFrameGeometry(2.63, 0.99, 2.50, 0.86, 0.016, 0.072, 0.026, 0.004, {
      bevelSegments: 1,
      curveSegments: 4,
    }),
  );
  const bezelFrame = new THREE.Mesh(bezelFrameGeo, alumMat);
  bezelFrame.rotation.x = Math.PI / 2;
  bezelFrame.position.y = 0.126;
  group.add(bezelFrame);

  // Machined dark-metal rear tilt foot bar + slim front contact rubber strip (grounds tilted deck flush on y = 0)
  const rearBarGeo = trackGeo(
    createBeveledBoxGeometry(2.28, 0.08, 0.06, 0.016, 0.008, {
      bevelSegments: 1,
      curveSegments: 3,
    }),
  );
  const rearBar = new THREE.Mesh(rearBarGeo, darkTrimMat);
  rearBar.position.set(0, -0.04, -0.39);
  rearBar.castShadow = true;
  rearBar.receiveShadow = true;
  group.add(rearBar);

  const frontPadGeo = trackGeo(new THREE.BoxGeometry(2.28, 0.006, 0.044));
  const frontPad = new THREE.Mesh(frontPadGeo, darkTrimMat);
  frontPad.position.set(0, -0.003, 0.44);
  group.add(frontPad);

  // Machined brass acoustic weight inlay on underside + rear chamfer badge bar
  const underWeightGeo = trackGeo(
    createBeveledBoxGeometry(1.36, 0.014, 0.34, 0.028, 0.004, {
      bevelSegments: 1,
      curveSegments: 3,
    }),
  );
  const underWeight = new THREE.Mesh(underWeightGeo, brassMat);
  underWeight.position.set(0, 0.002, -0.06);
  group.add(underWeight);

  const rearBrassStripGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.028, 0.014));
  const rearBrassStrip = new THREE.Mesh(rearBrassStripGeo, brassMat);
  rearBrassStrip.position.set(0.36, 0.056, -0.511);
  group.add(rearBrassStrip);

  // Recessed rear aluminum USB-C port collar + brass tongue + physical 3-way mode toggle switch
  const usbcCollarGeo = trackGeo(
    createWindowFrameGeometry(0.145, 0.056, 0.106, 0.032, 0.022, 0.024, 0.014, 0.004, {
      bevelSegments: 1,
      curveSegments: 4,
    }),
  );
  const usbcCollar = new THREE.Mesh(usbcCollarGeo, alumMat);
  usbcCollar.position.set(-0.62, 0.06, -0.51);
  group.add(usbcCollar);

  const usbcRecessGeo = trackGeo(new THREE.BoxGeometry(0.104, 0.03, 0.016));
  const usbcRecess = new THREE.Mesh(usbcRecessGeo, darkTrimMat);
  usbcRecess.position.set(-0.62, 0.06, -0.506);
  group.add(usbcRecess);

  const usbcTongueGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.007, 0.018));
  const usbcTongue = new THREE.Mesh(usbcTongueGeo, brassMat);
  usbcTongue.position.set(-0.62, 0.06, -0.512);
  group.add(usbcTongue);

  // Physical rear mode toggle switch (wired / 2.4G / local)
  const toggleTrackGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.036, 0.014));
  const toggleTrack = new THREE.Mesh(toggleTrackGeo, darkTrimMat);
  toggleTrack.position.set(-0.34, 0.06, -0.511);
  group.add(toggleTrack);

  const toggleNubGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.026, 0.028));
  const toggleNub = new THREE.Mesh(toggleNubGeo, alumMat);
  toggleNub.position.set(-0.31, 0.06, -0.518);
  group.add(toggleNub);

  // 3 Miniature Indicator LEDs (Caps / Layer / Local) on top-right bezel lip
  const ledBezelGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 10));
  const ledTipGeo = trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.01, 10));
  const ledColors = ['#FF6B4A', '#34D399', '#A78BFA'] as const;
  const ledXs = [0.96, 1.04, 1.12] as const;

  const ledBezels = new THREE.InstancedMesh(ledBezelGeo, darkTrimMat, 3);
  const dummy = new THREE.Object3D();
  ledXs.forEach((lx, i) => {
    dummy.position.set(lx, 0.135, -0.464);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ledBezels.setMatrixAt(i, dummy.matrix);

    const tipMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: ledColors[i],
        emissive: new THREE.Color(ledColors[i]),
        emissiveIntensity: i === 2 ? 1.4 : 0.75,
        roughness: 0.2,
      }),
    );
    const tip = new THREE.Mesh(ledTipGeo, tipMat);
    tip.position.set(lx, 0.137, -0.464);
    group.add(tip);
  });
  ledBezels.instanceMatrix.needsUpdate = true;
  group.add(ledBezels);

  // Recessed dark acoustic PCB liner beneath the brushed-brass switch plate
  const wellGeo = trackGeo(new THREE.BoxGeometry(2.5, 0.024, 0.86));
  const well = new THREE.Mesh(wellGeo, darkTrimMat);
  well.position.y = 0.106;
  group.add(well);

  // Exposed brushed-brass switch plate visible between keycaps
  const plateGeo = trackGeo(new THREE.BoxGeometry(2.52, 0.008, 0.88));
  const plate = new THREE.Mesh(plateGeo, brassMat);
  plate.position.y = 0.121;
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
        row: rIdx,
        cursorU,
        x: centerX,
        z,
        w: spec.widthU * unit - 0.016,
      });
      cursorU += spec.widthU;
    });
  });

  // Instanced Mechanical Switch Housings + Tactile Colored Stems beneath every keycap (2 draw calls)
  const switchHousingGeo = trackGeo(new THREE.BoxGeometry(0.114, 0.026, 0.114));
  const switchHousingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1C1E24',
      roughness: 0.42,
      metalness: 0.14,
    }),
  );
  const switchHousings = new THREE.InstancedMesh(
    switchHousingGeo,
    switchHousingMat,
    flatKeys.length,
  );
  switchHousings.castShadow = false;
  switchHousings.receiveShadow = true;

  const switchStemGeo = trackGeo(new THREE.BoxGeometry(0.052, 0.022, 0.052));
  const switchStemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#A78BFA',
      roughness: 0.36,
      metalness: 0.08,
    }),
  );
  const switchStems = new THREE.InstancedMesh(switchStemGeo, switchStemMat, flatKeys.length);
  switchStems.castShadow = false;

  flatKeys.forEach((fk, idx) => {
    dummy.position.set(fk.x, 0.136, fk.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    switchHousings.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(fk.x, 0.148, fk.z);
    dummy.updateMatrix();
    switchStems.setMatrixAt(idx, dummy.matrix);
  });
  switchHousings.instanceMatrix.needsUpdate = true;
  switchStems.instanceMatrix.needsUpdate = true;
  group.add(switchHousings);
  group.add(switchStems);

  // Single InstancedMesh for all 61 sculpted tapered keycaps (preserves exact raycasting contract!)
  const capGeo = trackGeo(createSculptedKeycapGeometry());
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.44,
      metalness: 0.04,
    }),
  );

  const keycapsMesh = new THREE.InstancedMesh(capGeo, capMat, flatKeys.length);
  keycapsMesh.castShadow = false;
  keycapsMesh.receiveShadow = true;
  keycapsMesh.name = 'keyboard_keycaps';

  // High-res single-draw-call legend overlay mesh (61 UV-mapped quads synced live with key press Y!)
  const legendAtlasTex = trackTex(createKeycapLegendAtlas(flatKeys, totalCols));
  const legendMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: legendAtlasTex,
      transparent: true,
      alphaTest: 0.06,
      depthWrite: false,
      roughness: 0.42,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );

  const keyCount = flatKeys.length;
  const legendPositions = new Float32Array(keyCount * 4 * 3);
  const legendNormals = new Float32Array(keyCount * 4 * 3);
  const legendUvs = new Float32Array(keyCount * 4 * 2);
  const legendIndices = new Uint16Array(keyCount * 6);

  const baseY = 0.158;
  const legendOffsetY = 0.0281;
  const rowCount = KEY_ROWS.length;

  flatKeys.forEach((fk, idx) => {
    const hw = Math.max(0.045, fk.w * 0.445);
    const hd = 0.052;
    const ly = baseY + legendOffsetY;

    const pBase = idx * 12;
    // v0: top-left (-X, -Z)
    legendPositions[pBase] = fk.x - hw;
    legendPositions[pBase + 1] = ly;
    legendPositions[pBase + 2] = fk.z - hd;
    // v1: bottom-left (-X, +Z)
    legendPositions[pBase + 3] = fk.x - hw;
    legendPositions[pBase + 4] = ly;
    legendPositions[pBase + 5] = fk.z + hd;
    // v2: bottom-right (+X, +Z)
    legendPositions[pBase + 6] = fk.x + hw;
    legendPositions[pBase + 7] = ly;
    legendPositions[pBase + 8] = fk.z + hd;
    // v3: top-right (+X, -Z)
    legendPositions[pBase + 9] = fk.x + hw;
    legendPositions[pBase + 10] = ly;
    legendPositions[pBase + 11] = fk.z - hd;

    for (let v = 0; v < 4; v++) {
      legendNormals[pBase + v * 3] = 0;
      legendNormals[pBase + v * 3 + 1] = 1;
      legendNormals[pBase + v * 3 + 2] = 0;
    }

    // Exact UV cell inside the 5-row x 15u legend atlas (small inset avoids bleed between neighbors)
    const padU = 0.04 / totalCols;
    const padV = 0.04 / rowCount;
    const u0 = fk.cursorU / totalCols + padU;
    const u1 = (fk.cursorU + fk.spec.widthU) / totalCols - padU;
    // Canvas y=0 -> v=1 (top of keycap, -Z), canvas y=H -> v=0 (bottom of keycap, +Z)
    const v1 = 1 - fk.row / rowCount - padV;
    const v0 = 1 - (fk.row + 1) / rowCount + padV;

    const uvBase = idx * 8;
    legendUvs[uvBase] = u0;
    legendUvs[uvBase + 1] = v1;
    legendUvs[uvBase + 2] = u0;
    legendUvs[uvBase + 3] = v0;
    legendUvs[uvBase + 4] = u1;
    legendUvs[uvBase + 5] = v0;
    legendUvs[uvBase + 6] = u1;
    legendUvs[uvBase + 7] = v1;

    const iBase = idx * 6;
    const vBase = idx * 4;
    legendIndices[iBase] = vBase;
    legendIndices[iBase + 1] = vBase + 1;
    legendIndices[iBase + 2] = vBase + 2;
    legendIndices[iBase + 3] = vBase;
    legendIndices[iBase + 4] = vBase + 2;
    legendIndices[iBase + 5] = vBase + 3;
  });

  const legendGeo = trackGeo(new THREE.BufferGeometry());
  const legendPosAttr = new THREE.BufferAttribute(legendPositions, 3);
  legendPosAttr.setUsage(THREE.DynamicDrawUsage);
  legendGeo.setAttribute('position', legendPosAttr);
  legendGeo.setAttribute('normal', new THREE.BufferAttribute(legendNormals, 3));
  legendGeo.setAttribute('uv', new THREE.BufferAttribute(legendUvs, 2));
  legendGeo.setIndex(new THREE.BufferAttribute(legendIndices, 1));

  const legendMesh = new THREE.Mesh(legendGeo, legendMat);
  legendMesh.castShadow = false;
  legendMesh.receiveShadow = true;
  legendMesh.renderOrder = 2;
  group.add(legendMesh);

  const codeToIndex = new Map<string, number>();
  const pressDepth = new Float32Array(flatKeys.length);

  const colorLight = new THREE.Color(palette.keycapLight);
  const colorDark = new THREE.Color(palette.keycapDark);
  const colorAccent = new THREE.Color(palette.accentPrimary);
  const colorGlow = new THREE.Color(palette.accentGlow);

  const writeMatrix = (idx: number) => {
    const key = flatKeys[idx];
    if (!key) return;
    const depth = pressDepth[idx] ?? 0;
    const y = baseY - depth * 0.02;
    dummy.position.set(key.x, y, key.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(key.w, 1, 1);
    dummy.updateMatrix();
    keycapsMesh.setMatrixAt(idx, dummy.matrix);

    // Sync corresponding legend quad Y in lockstep with keycap travel
    const ly = y + legendOffsetY;
    const pBase = idx * 12;
    legendPositions[pBase + 1] = ly;
    legendPositions[pBase + 4] = ly;
    legendPositions[pBase + 7] = ly;
    legendPositions[pBase + 10] = ly;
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
  legendPosAttr.needsUpdate = true;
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
      legendPosAttr.needsUpdate = true;
      anyActive = true;
    },
    pressKeyByIndex: (idx: number) => {
      const fk = flatKeys[idx];
      if (!fk) return null;
      pressDepth[idx] = 1.0;
      writeMatrix(idx);
      keycapsMesh.instanceMatrix.needsUpdate = true;
      legendPosAttr.needsUpdate = true;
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
      if (changed) {
        keycapsMesh.instanceMatrix.needsUpdate = true;
        legendPosAttr.needsUpdate = true;
      }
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
      legendPosAttr.needsUpdate = true;
      anyActive = stillMoving;
    },
    dispose: () => {
      ownedGeos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
      ownedTex.forEach((t) => t.dispose());
    },
  };
}
