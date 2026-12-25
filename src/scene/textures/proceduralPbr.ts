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

    // Crisp Warm Bone Silkscreen Legends (clear of CMOS cell at ~184,706 and front I/O sockets at ~915)
    aCtx.textAlign = 'left';
    aCtx.fillStyle = 'rgba(242, 239, 233, 0.94)';
    aCtx.font = '600 25px "JetBrains Mono", monospace';
    aCtx.fillText('ZEFA77 // LYNX-REV 2.4', 340, 638);
    aCtx.font = '500 20px "JetBrains Mono", monospace';
    aCtx.fillStyle = 'rgba(242, 239, 233, 0.8)';
    aCtx.fillText('U1 LYNXHORIZON', 420, 275);
    aCtx.fillText('CLK 24.000M', 598, 128);
    aCtx.fillText('SQLITE WAL', 110, 185);

    // Port silkscreens cleanly ABOVE the 3 front sockets (y = 812, clear of socket bodies at y ~ 865..965)
    aCtx.textAlign = 'center';
    aCtx.font = '600 24px "JetBrains Mono", monospace';
    aCtx.fillStyle = '#F2EFE9';
    aCtx.fillText('CLAUDE', 220, 812);
    aCtx.fillText('CODEX', 512, 812);
    aCtx.fillText('GEMINI', 804, 812);
    aCtx.textAlign = 'left';

    // Warm bone silkscreen border lines
    aCtx.strokeStyle = 'rgba(242, 239, 233, 0.42)';
    aCtx.lineWidth = 3;
    aCtx.strokeRect(356, 292, 312, 278);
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

/** RF / OSINT Transceiver PCB with gold meander PCB antenna */
export function createRfPcbTexture(palette: WorkstationPalette): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 768);
  const draw = () => {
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
    ctx.strokeStyle = 'rgba(242, 239, 233, 0.55)';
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
      ctx.fillStyle = '#0D1F18';
      ctx.beginPath();
      ctx.arc(62 + i * 35, 718, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Traces & silkscreen
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F2EFE9';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('OSINT-RF // 550', 48, 658);
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#F4C97A';
    ctx.fillText('127.0.0.1 LOOPBACK', 48, 686);
  };
  draw();
  return attachFontRepaint(toTexture(c, true), draw);
}

/** Stamped brushed-nickel EMI RF Shield Can */
export function createRfShieldTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const draw = () => {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#E2E4E8');
    grad.addColorStop(0.55, '#CBCFD6');
    grad.addColorStop(1, '#B6BBC4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(22, 23, 26, 0.24)';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, 472, 472);

    // Corner stamped dimples
    const d = [54, 458];
    d.forEach((x) =>
      d.forEach((y) => {
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(22, 23, 26, 0.22)';
        ctx.fill();
      }),
    );

    ctx.textAlign = 'center';
    ctx.fillStyle = '#16171A';
    ctx.font = '700 56px "Satoshi", sans-serif';
    ctx.fillText('Ghostcheck', 256, 232);

    ctx.fillStyle = '#E05A2B';
    ctx.font = '600 23px "JetBrains Mono", monospace';
    ctx.fillText('550 SITES · 0 DB', 256, 282);

    ctx.fillStyle = '#333740';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('NDJSON STREAM // Zefa77', 256, 392);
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
