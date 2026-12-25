import * as THREE from 'three';
import type { WorkstationPalette } from '../types';

export interface PcbTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface AnodizedTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D canvas context');
  return [canvas, ctx];
}

function toTexture(canvas: HTMLCanvasElement, isColor: boolean, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.25, 1.25);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Repaints a text-bearing procedural CanvasTexture once fonts ("Satoshi" + "JetBrains Mono")
 * finish loading, safely guarded against already-disposed textures.
 */
function attachFontRepaint(tex: THREE.CanvasTexture, drawFn: () => void): THREE.CanvasTexture {
  if (typeof document === 'undefined' || !document.fonts?.ready) return tex;
  let disposed = false;
  const origDispose = tex.dispose.bind(tex);
  tex.dispose = () => {
    disposed = true;
    origDispose();
  };
  document.fonts.ready.then(() => {
    if (disposed) return;
    drawFn();
    tex.needsUpdate = true;
  });
  return tex;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Generates seamless tileable bead-blasted anodized graphite PBR textures
 * (albedo + roughness + bump) so the ZEFA-01 chassis carries genuine tactile
 * industrial grain under studio light with zero runtime cost.
 */
export function createAnodizedChassisTextures(palette: WorkstationPalette): AnodizedTextureSet {
  const S = 256;
  const [albedoC, aCtx] = makeCanvas(S, S);
  const [roughC, rCtx] = makeCanvas(S, S);
  const [bumpC, bCtx] = makeCanvas(S, S);

  const [baseR, baseG, baseB] = hexToRgb(palette.chassisPrimary);
  const aImg = aCtx.createImageData(S, S);
  const rImg = rCtx.createImageData(S, S);
  const bImg = bCtx.createImageData(S, S);

  const aData = aImg.data;
  const rData = rImg.data;
  const bData = bImg.data;

  // Deterministic fast 2D spatial hash for tileable bead-blasted grain + faint horizontal machining lines
  let seed = 0x5f3759df;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967295;
  };

  // Precompute subtle per-row anodized brushing variation
  const rowStreak = new Float32Array(S);
  for (let y = 0; y < S; y++) {
    rowStreak[y] = (nextRand() - 0.5) * 7;
  }

  for (let y = 0; y < S; y++) {
    const streak = rowStreak[y] ?? 0;
    for (let x = 0; x < S; x++) {
      const idx = (y * S + x) * 4;
      const fine = (nextRand() - 0.5) * 14;
      const microSpeck = nextRand() > 0.965 ? 9 : nextRand() < 0.035 ? -8 : 0;
      const delta = fine * 0.65 + streak * 0.45 + microSpeck * 0.5;

      // Albedo: rich matte anodized graphite micro-grain
      aData[idx] = Math.max(0, Math.min(255, Math.round(baseR + delta)));
      aData[idx + 1] = Math.max(0, Math.min(255, Math.round(baseG + delta)));
      aData[idx + 2] = Math.max(0, Math.min(255, Math.round(baseB + delta * 1.04)));
      aData[idx + 3] = 255;

      // Roughness: centered ~132 (~0.52) with bead-blast variation for organic specular breakup
      const rv = Math.max(92, Math.min(182, Math.round(132 - fine * 1.7 + streak * 1.1)));
      rData[idx] = rv;
      rData[idx + 1] = rv;
      rData[idx + 2] = rv;
      rData[idx + 3] = 255;

      // Bump: subtle micro-pitted anodized aluminum relief
      const bv = Math.max(64, Math.min(196, Math.round(128 + fine * 2.4 + microSpeck * 2.0)));
      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = toTexture(albedoC, true, true);
  const roughnessMap = toTexture(roughC, false, true);
  const bumpMap = toTexture(bumpC, false, true);

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates a detailed 1024x1024 4-map PBR Motherboard texture suite
 * (albedo + metalness + roughness + bump) with deep moss solder mask,
 * gold routed buses, pads, silkscreen annotations, and labeled agent port buses.
 */
export function createMotherboardTextures(palette: WorkstationPalette): PcbTextureSet {
  const S = 1024;
  const [albedoC, aCtx] = makeCanvas(S, S);
  const [metalC, mCtx] = makeCanvas(S, S);
  const [roughC, rCtx] = makeCanvas(S, S);
  const [bumpC, bCtx] = makeCanvas(S, S);

  // Base moss-green solder mask
  aCtx.fillStyle = palette.pcbSolderMask;
  aCtx.fillRect(0, 0, S, S);
  mCtx.fillStyle = '#161616';
  mCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#929292';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, S, S);

  // Subtle woven FR4 fiberglass grid micro-texture
  aCtx.strokeStyle = 'rgba(242, 239, 233, 0.038)';
  aCtx.lineWidth = 1;
  for (let i = 0; i < S; i += 16) {
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i, S);
    aCtx.stroke();
    aCtx.beginPath();
    aCtx.moveTo(0, i);
    aCtx.lineTo(S, i);
    aCtx.stroke();
  }

  const drawTrace = (points: Array<[number, number]>, width = 5, gold = true) => {
    const drawPath = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      points.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    };
    aCtx.strokeStyle = gold ? '#D8B35A' : '#2D5C49';
    drawPath(aCtx);
    mCtx.strokeStyle = gold ? '#e8e8e8' : '#303030';
    drawPath(mCtx);
    rCtx.strokeStyle = gold ? '#424242' : '#707070';
    drawPath(rCtx);
    bCtx.strokeStyle = gold ? '#d0d0d0' : '#787878';
    drawPath(bCtx);
  };

  // Top edge gold contact fingers
  for (let i = 0; i < 22; i++) {
    const x = 230 + i * 26;
    aCtx.fillStyle = '#DFBA62';
    aCtx.fillRect(x, 16, 15, 58);
    mCtx.fillStyle = '#ffffff';
    mCtx.fillRect(x, 16, 15, 58);
    rCtx.fillStyle = '#333333';
    rCtx.fillRect(x, 16, 15, 58);
    bCtx.fillStyle = '#e4e4e4';
    bCtx.fillRect(x, 16, 15, 58);
  }

  // Routed 45-degree bus traces from central CPU socket (512, 430) to 3 front ports
  const portCenters = [220, 512, 804];
  portCenters.forEach((px, pIdx) => {
    for (let j = -3; j <= 3; j++) {
      const sx = 512 + (pIdx - 1) * 95 + j * 12;
      const sy = 560;
      const ex = px + j * 14;
      const midY = 670 + Math.abs(j) * 14;
      drawTrace(
        [
          [sx, sy],
          [sx, midY],
          [ex, midY + 46],
          [ex, 845],
        ],
        4.5,
        true,
      );
    }
  });

  // Left & right memory / power buses
  for (let k = 0; k < 8; k++) {
    const y = 260 + k * 28;
    drawTrace(
      [
        [135, y],
        [240, y],
        [285, y + 32],
        [375, y + 32],
      ],
      4,
      k % 2 === 0,
    );
    drawTrace(
      [
        [650, y + 14],
        [755, y + 14],
        [795, y - 16],
        [905, y - 16],
      ],
      4,
      k % 2 === 0,
    );
  }

  // Upper clock traces
  for (let k = 0; k < 6; k++) {
    const x = 350 + k * 58;
    drawTrace(
      [
        [x, 76],
        [x, 165],
        [x + (k < 3 ? 26 : -26), 215],
        [x + (k < 3 ? 26 : -26), 295],
      ],
      4,
      true,
    );
  }

  // Via drill rings scattered along buses
  const vias: Array<[number, number]> = [
    [175, 220], [210, 220], [175, 580], [210, 620], [315, 725], [345, 725],
    [680, 725], [715, 725], [840, 210], [875, 210], [840, 595], [875, 620],
    [290, 145], [735, 145], [420, 660], [605, 660],
  ];
  vias.forEach(([vx, vy]) => {
    aCtx.beginPath();
    aCtx.arc(vx, vy, 9, 0, Math.PI * 2);
    aCtx.fillStyle = '#DFBA62';
    aCtx.fill();
    aCtx.beginPath();
    aCtx.arc(vx, vy, 4, 0, Math.PI * 2);
    aCtx.fillStyle = '#0D1F18';
    aCtx.fill();

    mCtx.beginPath();
    mCtx.arc(vx, vy, 9, 0, Math.PI * 2);
    mCtx.fillStyle = '#ffffff';
    mCtx.fill();
  });

  // 4 Gold mounting corner rings
  const corners: Array<[number, number]> = [
    [62, 62],
    [S - 62, 62],
    [62, S - 62],
    [S - 62, S - 62],
  ];
  corners.forEach(([cx, cy]) => {
    aCtx.beginPath();
    aCtx.arc(cx, cy, 34, 0, Math.PI * 2);
    aCtx.fillStyle = '#D9B45A';
    aCtx.fill();
    aCtx.beginPath();
    aCtx.arc(cx, cy, 18, 0, Math.PI * 2);
    aCtx.fillStyle = '#0A1712';
    aCtx.fill();
    mCtx.beginPath();
    mCtx.arc(cx, cy, 34, 0, Math.PI * 2);
    mCtx.fillStyle = '#ffffff';
    mCtx.fill();
  });

  const drawAlbedo = () => {
    // Base moss-green solder mask
    aCtx.fillStyle = palette.pcbSolderMask;
    aCtx.fillRect(0, 0, S, S);

    // Subtle woven FR4 fiberglass grid micro-texture
    aCtx.strokeStyle = 'rgba(242, 239, 233, 0.038)';
    aCtx.lineWidth = 1;
    for (let i = 0; i < S; i += 16) {
      aCtx.beginPath();
      aCtx.moveTo(i, 0);
      aCtx.lineTo(i, S);
      aCtx.stroke();
      aCtx.beginPath();
      aCtx.moveTo(0, i);
      aCtx.lineTo(S, i);
      aCtx.stroke();
    }

    const drawAlbedoTrace = (points: Array<[number, number]>, width = 5, gold = true) => {
      aCtx.beginPath();
      points.forEach(([x, y], idx) => {
        if (idx === 0) aCtx.moveTo(x, y);
        else aCtx.lineTo(x, y);
      });
      aCtx.lineWidth = width;
      aCtx.lineCap = 'round';
      aCtx.lineJoin = 'round';
      aCtx.strokeStyle = gold ? '#D8B35A' : '#2D5C49';
      aCtx.stroke();
    };

    // Top edge gold contact fingers
    for (let i = 0; i < 22; i++) {
      const x = 230 + i * 26;
      aCtx.fillStyle = '#DFBA62';
      aCtx.fillRect(x, 16, 15, 58);
    }

    // Routed 45-degree bus traces from central CPU socket (512, 430) to 3 front ports
    portCenters.forEach((px, pIdx) => {
      for (let j = -3; j <= 3; j++) {
        const sx = 512 + (pIdx - 1) * 95 + j * 12;
        const sy = 560;
        const ex = px + j * 14;
        const midY = 670 + Math.abs(j) * 14;
        drawAlbedoTrace(
          [
            [sx, sy],
            [sx, midY],
            [ex, midY + 46],
            [ex, 845],
          ],
          4.5,
          true,
        );
      }
    });

    // Left & right memory / power buses
    for (let k = 0; k < 8; k++) {
      const y = 260 + k * 28;
      drawAlbedoTrace(
        [
          [135, y],
          [240, y],
          [285, y + 32],
          [375, y + 32],
        ],
        4,
        k % 2 === 0,
      );
      drawAlbedoTrace(
        [
          [650, y + 14],
          [755, y + 14],
          [795, y - 16],
          [905, y - 16],
        ],
        4,
        k % 2 === 0,
      );
    }

    // Upper clock traces
    for (let k = 0; k < 6; k++) {
      const x = 350 + k * 58;
      drawAlbedoTrace(
        [
          [x, 76],
          [x, 165],
          [x + (k < 3 ? 26 : -26), 215],
          [x + (k < 3 ? 26 : -26), 295],
        ],
        4,
        true,
      );
    }

    // Via drill rings
    vias.forEach(([vx, vy]) => {
      aCtx.beginPath();
      aCtx.arc(vx, vy, 9, 0, Math.PI * 2);
      aCtx.fillStyle = '#DFBA62';
      aCtx.fill();
      aCtx.beginPath();
      aCtx.arc(vx, vy, 4, 0, Math.PI * 2);
      aCtx.fillStyle = '#0D1F18';
      aCtx.fill();
    });

    // 4 Gold mounting corner rings
    corners.forEach(([cx, cy]) => {
      aCtx.beginPath();
      aCtx.arc(cx, cy, 34, 0, Math.PI * 2);
      aCtx.fillStyle = '#D9B45A';
      aCtx.fill();
      aCtx.beginPath();
      aCtx.arc(cx, cy, 18, 0, Math.PI * 2);
      aCtx.fillStyle = '#0A1712';
      aCtx.fill();
    });

    // Crisp Warm Bone Silkscreen Legends & Component Designators
    aCtx.textAlign = 'left';
    aCtx.fillStyle = 'rgba(242, 239, 233, 0.94)';
    aCtx.font = '600 22px "JetBrains Mono", monospace';
    aCtx.fillText('ZEFA77 // LYNX-REV 2.4', 340, 628);
    aCtx.font = '500 17px "JetBrains Mono", monospace';
    aCtx.fillStyle = 'rgba(242, 239, 233, 0.82)';
    aCtx.fillText('U1 LYNXHORIZON', 428, 250);
    aCtx.fillText('Y1 24.000M', 636, 178);
    aCtx.fillText('VRM 8+2PH', 102, 198);
    aCtx.fillText('EPS_8P', 152, 118);
    aCtx.fillText('ATX_24P', 874, 240);
    aCtx.fillText('DIMM_A1  B1', 722, 196);
    aCtx.fillText('M2_NVME', 368, 688);
    aCtx.fillText('PCIEX16_1', 356, 756);
    aCtx.fillText('BAT1', 124, 650);

    // M.2 2280 lane silkscreen box & PCIe bus reference marks
    aCtx.strokeStyle = 'rgba(242, 239, 233, 0.36)';
    aCtx.lineWidth = 2.5;
    aCtx.strokeRect(354, 672, 318, 56);
    aCtx.strokeStyle = 'rgba(223, 186, 98, 0.65)';
    aCtx.lineWidth = 2;
    for (let p = 0; p < 16; p++) {
      aCtx.fillStyle = '#DFBA62';
      aCtx.fillRect(368 + p * 18, 766, 10, 14);
    }

    // Port silkscreens cleanly BELOW the 3 front sockets on the unobstructed bottom margin (y = 996, sockets end at y = 950)
    aCtx.textAlign = 'center';
    aCtx.font = '700 22px "JetBrains Mono", monospace';
    aCtx.fillStyle = '#F2EFE9';
    aCtx.fillText('CLAUDE', 221, 996);
    aCtx.fillText('CODEX', 512, 996);
    aCtx.fillText('GEMINI', 803, 996);
    aCtx.textAlign = 'left';

    // Warm bone silkscreen border lines around CPU socket
    aCtx.strokeStyle = 'rgba(242, 239, 233, 0.42)';
    aCtx.lineWidth = 3;
    aCtx.strokeRect(348, 266, 328, 304);
  };

  drawAlbedo();

  const map = attachFontRepaint(toTexture(albedoC, true), drawAlbedo);
  const metalnessMap = toTexture(metalC, false);
  const roughnessMap = toTexture(roughC, false);
  const bumpMap = toTexture(bumpC, false);

  return {
    map,
    metalnessMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      metalnessMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/** Laser-etched brushed aluminum CPU IHS texture */
export function createCpuIhsTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const draw = () => {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#E4E6EA');
    grad.addColorStop(0.5, '#D2D6DC');
    grad.addColorStop(1, '#BCC1C9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle horizontal brushed lines
    ctx.fillStyle = 'rgba(22, 23, 26, 0.04)';
    for (let y = 0; y < 512; y += 3) {
      ctx.fillRect(0, y, 512, 1);
    }

    // Border etch
    ctx.strokeStyle = 'rgba(22, 23, 26, 0.24)';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, 460, 460);

    // Pin 1 signal-amber triangle
    ctx.fillStyle = '#E05A2B';
    ctx.beginPath();
    ctx.moveTo(42, 470);
    ctx.lineTo(74, 470);
    ctx.lineTo(42, 438);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#16171A';
    ctx.font = '700 64px "Satoshi", sans-serif';
    ctx.fillText('Lynxpace', 256, 248);

    ctx.fillStyle = '#1f2127';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.fillText('lynxhorizon-1 · ETA', 256, 300);

    ctx.fillStyle = '#2c2f37';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText('Zefa77 // 50.4ms CPU', 256, 420);
  };
  draw();
  return attachFontRepaint(toTexture(c, true), draw);
}

/** High-Res 1024x1536 RF / OSINT Transceiver PCB with gold meander antenna,
 *  impedance-matched differential traces, keepout hatching, gold test pads, via arrays & crisp designators */
export function createRfPcbTexture(palette: WorkstationPalette): THREE.CanvasTexture {
  const W = 1024;
  const H = 1536;
  const [c, ctx] = makeCanvas(W, H);
  const draw = () => {
    // Deep moss solder mask base
    ctx.fillStyle = palette.pcbSolderMask;
    ctx.fillRect(0, 0, W, H);

    // Subtle FR4 fiberglass micro-weave
    ctx.strokeStyle = 'rgba(242, 239, 233, 0.032)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < H; i += 20) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(W, i);
      ctx.stroke();
    }
    for (let i = 0; i < W; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, H);
      ctx.stroke();
    }

    // Subtle copper ground-plane pour below antenna keepout zone
    ctx.fillStyle = 'rgba(38, 76, 61, 0.48)';
    ctx.fillRect(36, 332, W - 72, H - 486);

    // Antenna Keepout diagonal hatching band (top zone)
    ctx.save();
    ctx.beginPath();
    ctx.rect(40, 44, 650, 260);
    ctx.clip();
    ctx.strokeStyle = 'rgba(242, 239, 233, 0.075)';
    ctx.lineWidth = 4;
    for (let x = -280; x < 740; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 44);
      ctx.lineTo(x + 260, 304);
      ctx.stroke();
    }
    ctx.restore();

    // Sharp gold meander PCB antenna trace (left-to-center top band, clear of SMA bulkhead on upper right)
    ctx.strokeStyle = '#E4BF64';
    ctx.lineWidth = 22;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(76, 268);
    for (let i = 0; i < 5; i++) {
      const x = 76 + i * 116;
      ctx.lineTo(x, 76);
      ctx.lineTo(x + 58, 76);
      ctx.lineTo(x + 58, 250);
      if (i < 4) ctx.lineTo(x + 116, 250);
    }
    // Feed stub dropping down toward U1 LNA matching network
    ctx.lineTo(600, 250);
    ctx.lineTo(600, 345);
    ctx.stroke();

    // Antenna feed matching pad & keepout dashed border
    ctx.strokeStyle = 'rgba(242, 239, 233, 0.62)';
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(36, 316);
    ctx.lineTo(W - 36, 316);
    ctx.stroke();
    ctx.setLineDash([]);

    // Helper for crisp gold RF differential traces
    const drawRfTrace = (pts: Array<[number, number]>, width = 7, color = '#DFBA62') => {
      ctx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    };

    // Impedance-matched 50-ohm differential RF pairs (with serpentine phase-matching meanders)
    for (const off of [-10, 10]) {
      // Top-left LNA (U1) -> EMI shield feed
      drawRfTrace(
        [
          [230 + off, 430],
          [230 + off, 515],
          [285 + off, 565],
          [380 + off, 565],
          [380 + off, 650],
        ],
        6,
      );
      // Right RF U.FL feed -> SMA bulkhead coplanar waveguide
      drawRfTrace(
        [
          [680 + off, 468],
          [750 + off, 405],
          [825 + off, 405],
          [825 + off, 196],
        ],
        6.5,
      );
      // EMI shield -> U2 bridge & M.2 edge bus
      drawRfTrace(
        [
          [245 + off, 1095],
          [245 + off, 1265],
          [310 + off, 1325],
          [310 + off, 1425],
        ],
        5.5,
      );
    }

    // Serpentine length-matched differential pair from EMI shield down to bottom M.2 connector
    const laneXs = [415, 470, 525, 580, 635, 690];
    laneXs.forEach((lx, idx) => {
      const zig = idx % 2 === 0 ? 14 : -14;
      drawRfTrace(
        [
          [lx, 1070],
          [lx, 1140],
          [lx + zig, 1162],
          [lx - zig, 1188],
          [lx + zig, 1214],
          [lx, 1236],
          [lx, 1418],
        ],
        5.5,
        idx % 2 === 0 ? '#DFBA62' : '#31634E',
      );
    });

    // Side control traces from shield to 3-LED telemetry strip (lower right)
    [712, 816, 920].forEach((tx, idx) => {
      drawRfTrace(
        [
          [690 + idx * 18, 1060],
          [690 + idx * 18, 1185],
          [tx, 1240],
          [tx, 1310],
        ],
        5,
        '#DFBA62',
      );
    });

    // Stitching via fence arrays along RF ground shield & board rails
    const drawVia = (vx: number, vy: number, outer = 11, inner = 5) => {
      ctx.beginPath();
      ctx.arc(vx, vy, outer, 0, Math.PI * 2);
      ctx.fillStyle = '#E2BC60';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(vx, vy, inner, 0, Math.PI * 2);
      ctx.fillStyle = '#0D1F18';
      ctx.fill();
    };

    // Horizontal ground fence below keepout line
    for (let x = 86; x <= 938; x += 48) {
      drawVia(x, 344, 9, 4);
    }
    // Left & right EMI shield stitching via fences
    for (let y = 520; y <= 1060; y += 54) {
      drawVia(96, y, 9, 4);
      drawVia(928, y, 9, 4);
    }
    // RF waveguide guard vias flanking SMA feed
    for (let y = 215; y <= 385; y += 42) {
      drawVia(770, y, 8, 3.5);
      drawVia(882, y, 8, 3.5);
    }

    // Gold circular test pads (TP1..TP6)
    const testPads: Array<[number, number, string]> = [
      [112, 1140, 'TP1'],
      [112, 1205, 'TP2'],
      [112, 1270, 'TP3'],
      [912, 1125, 'TP4'],
      [912, 1185, 'TP5'],
      [624, 396, 'TP6'],
    ];
    testPads.forEach(([px, py, label]) => {
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#E5C167';
      ctx.fill();
      ctx.strokeStyle = 'rgba(242, 239, 233, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(242, 239, 233, 0.85)';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, px + 22, py + 6);
    });

    // 4 Corner brass mounting pad rings
    const cornerPads: Array<[number, number]> = [
      [76, 92],
      [W - 76, 92],
      [76, H - 92],
      [W - 76, H - 92],
    ];
    cornerPads.forEach(([cx, cy]) => {
      drawVia(cx, cy, 38, 20);
    });

    // Bottom M.2 gold pad backing strip (under 3D gold edge fingers)
    for (let i = 0; i < 18; i++) {
      if (i === 5) continue; // realistic M.2 key notch gap
      const fx = 114 + i * 44;
      ctx.fillStyle = '#DFBA62';
      ctx.fillRect(fx, 1412, 28, 108);
    }

    // Crisp White/Warm-Bone Silkscreen Designators & Technical Specs
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F2EFE9';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('J1 SMA 50Ω', 748, 86);
    ctx.fillText('J2 U.FL', 610, 446);
    ctx.fillText('U1', 152, 404);
    ctx.fillText('Y1 40.0M', 426, 404);
    ctx.fillText('U2', 172, 1218);

    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(242, 239, 233, 0.82)';
    ctx.fillText('L1  L2  L3  L4', 324, 514);
    ctx.fillText('C1..C12', 112, 1082);
    ctx.fillText('ANT KEEPOUT // 2.4-5.8G', 66, 304);

    // Telemetry LED silkscreen labels
    ctx.textAlign = 'center';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillStyle = '#F4C97A';
    ctx.fillText('TX', 710, 1272);
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('RX', 814, 1272);
    ctx.fillStyle = '#34D399';
    ctx.fillText('LNK', 918, 1272);

    // Bottom board revision & loopback banner
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F2EFE9';
    ctx.font = '700 32px "JetBrains Mono", monospace';
    ctx.fillText('OSINT-RF // 550', 148, 1348);
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillStyle = '#34D399';
    ctx.fillText('127.0.0.1 LOOPBACK', 148, 1386);
  };
  draw();
  return attachFontRepaint(toTexture(c, true), draw);
}

/** Stamped brushed-nickel EMI RF Shield Can (1024x1024 crisp engraving + etched perforation vents) */
export function createRfShieldTexture(): THREE.CanvasTexture {
  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  const draw = () => {
    const grad = ctx.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, '#E5E7EB');
    grad.addColorStop(0.5, '#CFD3DA');
    grad.addColorStop(1, '#B8BDC6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    // Fine brushed nickel horizontal grain
    ctx.fillStyle = 'rgba(22, 23, 26, 0.035)';
    for (let y = 0; y < S; y += 4) {
      ctx.fillRect(0, y, S, 1.5);
    }

    // Stamped outer bevel groove + inner embossed step
    ctx.strokeStyle = 'rgba(22, 23, 26, 0.28)';
    ctx.lineWidth = 10;
    ctx.strokeRect(30, 30, S - 60, S - 60);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(46, 46, S - 92, S - 92);

    // Stamped corner registration dimples
    const d = [96, S - 96];
    d.forEach((x) =>
      d.forEach((y) => {
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(22, 23, 26, 0.24)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x - 4, y - 4, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fill();
      }),
    );

    // Etched thermal vent perforation grid along upper & lower shield bands
    for (const bandY of [158, 208, 816, 866]) {
      for (let x = 192; x <= 832; x += 64) {
        ctx.beginPath();
        ctx.arc(x, bandY, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#1C1F24';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Subtle Ghostcheck emerald accent bar
    ctx.fillStyle = '#10B981';
    ctx.fillRect(284, 344, 456, 8);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#14161A';
    ctx.font = '700 108px "Satoshi", sans-serif';
    ctx.fillText('Ghostcheck', 512, 488);

    ctx.fillStyle = '#E05A2B';
    ctx.font = '700 42px "JetBrains Mono", monospace';
    ctx.fillText('550 SITES · 0 DB', 512, 574);

    ctx.fillStyle = '#2B2F37';
    ctx.font = '600 32px "JetBrains Mono", monospace';
    ctx.fillText('NDJSON STREAM // Zefa77', 512, 692);
  };
  draw();
  return attachFontRepaint(toTexture(c, true), draw);
}

/** Rear OLED Display T-CON Timing Controller Driver PCB Texture */
export function createTconPcbTexture(palette: WorkstationPalette): THREE.CanvasTexture {
  const W = 512;
  const H = 160;
  const [c, ctx] = makeCanvas(W, H);
  const draw = () => {
    ctx.fillStyle = palette.pcbSolderMask;
    ctx.fillRect(0, 0, W, H);

    // Fine gold LVDS differential pairs fanning out from central T-CON controller
    ctx.strokeStyle = '#DFBA62';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 10; i++) {
      const y = 24 + i * 12;
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(175, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(337, y);
      ctx.lineTo(484, y);
      ctx.stroke();
    }

    // Gold test points
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(52 + i * 22, 140, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#E4BF64';
      ctx.fill();
    }

    ctx.fillStyle = '#F2EFE9';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TCON-OLED-1610', 22, 24);
    ctx.fillStyle = '#FF6B4A';
    ctx.textAlign = 'right';
    ctx.fillText('FOXBACK // eDP 1.4', W - 22, 144);
  };
  draw();
  return attachFontRepaint(toTexture(c, true), draw);
}

/** GPU Anodized Backplate & Shroud Accent Texture (ZEFA-01 Local Compute) */
export function createGpuPlateTexture(palette: WorkstationPalette): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  const draw = () => {
    ctx.fillStyle = palette.chassisSecondary;
    ctx.fillRect(0, 0, 1024, 512);

    // Diagonal architectural ventilation graphics
    ctx.strokeStyle = 'rgba(210, 214, 220, 0.14)';
    ctx.lineWidth = 10;
    for (let x = 660; x < 980; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 60);
      ctx.lineTo(x - 60, 452);
      ctx.stroke();
    }

    // Signal amber precision bar
    ctx.fillStyle = palette.accentPrimary;
    ctx.fillRect(44, 44, 936, 12);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F2EFE9';
    ctx.font = '700 52px "Satoshi", sans-serif';
    ctx.fillText('ZEFA-01 · LOCAL COMPUTE', 56, 206);

    ctx.fillStyle = palette.accentGlow;
    ctx.font = '600 25px "JetBrains Mono", monospace';
    ctx.fillText('VOCAB AI · 0.8B GGUF · Q4_K_M · 509.9 MiB', 56, 266);

    ctx.fillStyle = '#B8B2A6';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('ZERO CLOUD · LOCAL INFERENCE CORE // Zefa77', 56, 434);
  };
  draw();
  return attachFontRepaint(toTexture(c, true), draw);
}

/** Chassis badge / Monitor rear spec plaque */
export function createSerialPlaqueTexture(
  title: string,
  subtitle: string,
  dark = true,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  const draw = () => {
    ctx.fillStyle = dark ? '#17191D' : '#EFECE5';
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = dark ? 'rgba(242, 239, 233, 0.28)' : '#16171A';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 144);

    ctx.textAlign = 'left';
    ctx.fillStyle = dark ? '#F2EFE9' : '#16171A';
    ctx.font = '600 52px "JetBrains Mono", monospace';
    ctx.fillText(title, 34, 82);

    ctx.fillStyle = dark ? '#F4C97A' : '#E05A2B';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText(subtitle, 34, 124);
  };
  draw();
  return attachFontRepaint(toTexture(c, true), draw);
}

/** Radial soft contact ambient-occlusion plane texture */
export function createRadialGlowTexture(rgbaInner: string, rgbaOuter: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, rgbaInner);
  grad.addColorStop(0.55, rgbaInner);
  grad.addColorStop(1, rgbaOuter);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return toTexture(c, true);
}
