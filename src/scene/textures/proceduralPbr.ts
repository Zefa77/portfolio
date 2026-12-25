import * as THREE from 'three';
import type { WorkstationPalette } from '../types';

export interface PcbTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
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

function toTexture(canvas: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a detailed 1024x1024 4-map PBR Motherboard texture suite
 * (albedo + metalness + roughness + bump) with gold routed buses, pads,
 * silkscreen annotations, and labeled agent port buses.
 */
export function createMotherboardTextures(palette: WorkstationPalette): PcbTextureSet {
  const S = 1024;
  const [albedoC, aCtx] = makeCanvas(S, S);
  const [metalC, mCtx] = makeCanvas(S, S);
  const [roughC, rCtx] = makeCanvas(S, S);
  const [bumpC, bCtx] = makeCanvas(S, S);

  // Base solder mask
  aCtx.fillStyle = palette.pcbSolderMask;
  aCtx.fillRect(0, 0, S, S);
  mCtx.fillStyle = '#161616';
  mCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#8e8e8e';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, S, S);

  // Subtle woven FR4 grid micro-texture
  aCtx.strokeStyle = 'rgba(255,255,255,0.035)';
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
    aCtx.strokeStyle = gold ? '#D4AF5A' : '#167063';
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
    aCtx.fillStyle = '#071c19';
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
    aCtx.fillStyle = '#061311';
    aCtx.fill();
    mCtx.beginPath();
    mCtx.arc(cx, cy, 34, 0, Math.PI * 2);
    mCtx.fillStyle = '#ffffff';
    mCtx.fill();
  });

  // Crisp White Silkscreen Legends
  aCtx.fillStyle = 'rgba(240, 248, 255, 0.9)';
  aCtx.font = '700 26px "JetBrains Mono", monospace';
  aCtx.fillText('ZEFA77 // LYNX-REV 2.4', 110, 748);
  aCtx.font = '600 20px "JetBrains Mono", monospace';
  aCtx.fillStyle = 'rgba(240, 248, 255, 0.78)';
  aCtx.fillText('U1 LYNXHORIZON', 420, 275);
  aCtx.fillText('CLK 24.000M', 710, 185);
  aCtx.fillText('SQLITE WAL', 110, 185);

  // Port silkscreens below the 3 front sockets
  aCtx.textAlign = 'center';
  aCtx.font = '700 24px "JetBrains Mono", monospace';
  aCtx.fillStyle = '#EAF7FF';
  aCtx.fillText('CLAUDE', 220, 976);
  aCtx.fillText('CODEX', 512, 976);
  aCtx.fillText('GEMINI', 804, 976);
  aCtx.textAlign = 'left';

  // White silkscreen border lines
  aCtx.strokeStyle = 'rgba(240, 248, 255, 0.45)';
  aCtx.lineWidth = 3;
  aCtx.strokeRect(356, 292, 312, 278);

  const map = toTexture(albedoC, true);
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
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#E4EBF5');
  grad.addColorStop(0.5, '#CFD8E6');
  grad.addColorStop(1, '#BAC5D6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal brushed lines
  ctx.fillStyle = 'rgba(10, 15, 30, 0.035)';
  for (let y = 0; y < 512; y += 3) {
    ctx.fillRect(0, y, 512, 1);
  }

  // Border etch
  ctx.strokeStyle = 'rgba(10, 15, 30, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, 460, 460);

  // Pin 1 triangle
  ctx.fillStyle = '#1442D4';
  ctx.beginPath();
  ctx.moveTo(42, 470);
  ctx.lineTo(74, 470);
  ctx.lineTo(42, 438);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0A0F1E';
  ctx.font = '800 66px "Archivo", sans-serif';
  ctx.fillText('Lynxpace', 256, 248);

  ctx.fillStyle = '#2B354B';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText('lynxhorizon-1 · ETA', 256, 298);

  ctx.fillStyle = '#4E5B75';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('Zefa77 // 50.4ms CPU', 256, 420);

  return toTexture(c, true);
}

/** RF / OSINT Transceiver PCB with gold meander PCB antenna */
export function createRfPcbTexture(palette: WorkstationPalette): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 768);
  ctx.fillStyle = palette.pcbSolderMask;
  ctx.fillRect(0, 0, 512, 768);

  // Gold meander antenna trace along top band
  ctx.strokeStyle = '#E2BC60';
  ctx.lineWidth = 14;
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  ctx.moveTo(56, 170);
  for (let i = 0; i < 6; i++) {
    const x = 56 + i * 74;
    ctx.lineTo(x, 42);
    ctx.lineTo(x + 37, 42);
    ctx.lineTo(x + 37, 156);
    if (i < 5) ctx.lineTo(x + 74, 156);
  }
  ctx.stroke();

  // Keepout dotted line
  ctx.strokeStyle = 'rgba(245, 248, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(28, 200);
  ctx.lineTo(484, 200);
  ctx.stroke();
  ctx.setLineDash([]);

  // Bottom header pins
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = '#DFBA62';
    ctx.beginPath();
    ctx.arc(62 + i * 35, 718, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071c19';
    ctx.beginPath();
    ctx.arc(62 + i * 35, 718, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Traces & silkscreen
  ctx.fillStyle = '#F5F8FF';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('OSINT-RF // 550', 48, 658);
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#38F2E6';
  ctx.fillText('127.0.0.1 LOOPBACK', 48, 686);

  return toTexture(c, true);
}

/** Stamped brushed-nickel EMI RF Shield Can */
export function createRfShieldTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#DCE4F0');
  grad.addColorStop(0.55, '#C4CFDF');
  grad.addColorStop(1, '#AEB9CC');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(10, 15, 30, 0.24)';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 472, 472);

  // Corner stamped dimples
  const d = [54, 458];
  d.forEach((x) =>
    d.forEach((y) => {
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 15, 30, 0.22)';
      ctx.fill();
    }),
  );

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0A0F1E';
  ctx.font = '800 58px "Archivo", sans-serif';
  ctx.fillText('Ghostcheck', 256, 232);

  ctx.fillStyle = '#1442D4';
  ctx.font = '700 23px "JetBrains Mono", monospace';
  ctx.fillText('550 SITES · 0 DB', 256, 282);

  ctx.fillStyle = '#2B354B';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('NDJSON STREAM // Zefa77', 256, 392);

  return toTexture(c, true);
}

/** GPU Anodized Backplate & Shroud Accent Texture */
export function createGpuPlateTexture(palette: WorkstationPalette): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = '#141B2D';
  ctx.fillRect(0, 0, 1024, 512);

  // Diagonal architectural ventilation graphics
  ctx.strokeStyle = 'rgba(215, 224, 238, 0.14)';
  ctx.lineWidth = 10;
  for (let x = 640; x < 980; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 60);
    ctx.lineTo(x - 60, 452);
    ctx.stroke();
  }

  // Accent stripe
  ctx.fillStyle = palette.accentPrimary;
  ctx.fillRect(44, 44, 936, 12);

  ctx.fillStyle = '#F5F8FF';
  ctx.font = '800 54px "Archivo", sans-serif';
  ctx.fillText('COZY GLOBE', 56, 210);

  ctx.fillStyle = '#38F2E6';
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText('WEBGL2 · FLOAT64 ENU · 16,000KM -> 5M', 56, 266);

  ctx.fillStyle = '#9FB3D8';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText('ZEFA-GPU // SPATIAL COMPUTE CORE', 56, 434);

  return toTexture(c, true);
}

/** Chassis badge / Monitor rear spec plaque */
export function createSerialPlaqueTexture(
  title: string,
  subtitle: string,
  dark = true,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = dark ? '#0A0F1E' : '#F5F8FF';
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = dark ? 'rgba(245,248,255,0.28)' : '#0A0F1E';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = dark ? '#F5F8FF' : '#0A0F1E';
  ctx.font = '800 54px "JetBrains Mono", monospace';
  ctx.fillText(title, 34, 82);

  ctx.fillStyle = dark ? '#38F2E6' : '#1442D4';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, 34, 124);

  return toTexture(c, true);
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
