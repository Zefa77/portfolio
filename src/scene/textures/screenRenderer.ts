import * as THREE from 'three';

export type ScreenMode = 'hero' | 'foxback' | 'night';

export interface ScreenRenderer {
  texture: THREE.CanvasTexture;
  setMode: (mode: ScreenMode) => void;
  setTerminalState: (lines: string[], currentInput: string) => void;
  /** Returns true when canvas actually redrew and re-uploaded the texture */
  update: (elapsedSec: number) => boolean;
  dispose: () => void;
}

const HERO_FULL_TEXT = 'Hi.\nScroll to open me';

export function createScreenRenderer(): ScreenRenderer {
  const width = 1024;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize OLED screen 2D canvas');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  let mode: ScreenMode = 'hero';
  let terminalLines: string[] = [
    'It still works.',
    '> projects',
    'foxback  lynxpace  ghostcheck  vocab-ai',
    'Type a command (help, how foxback, github):',
  ];
  let currentInput = '';
  let lastCursorOn = true;
  let lastHeroChars = -1;
  let lastHeroPulseTime = -1;
  let dirty = true;
  let disposed = false;
  let foxbackPhase = -1;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      if (!disposed) {
        dirty = true;
      }
    });
  }

  const drawScanlinesAndVignette = (isNight: boolean) => {
    const grad = ctx.createRadialGradient(
      width * 0.48,
      height * 0.42,
      40,
      width * 0.5,
      height * 0.5,
      width * 0.66,
    );
    grad.addColorStop(0, isNight ? '#0B1222' : '#091020');
    grad.addColorStop(0.65, '#060A14');
    grad.addColorStop(1, '#04060C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle precision OLED scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    for (let y = 0; y < height; y += 5) {
      ctx.fillRect(0, y, width, 2);
    }

    // Crisp luminous cyan/amber inner screen edge frame + corner registration ticks
    ctx.strokeStyle = isNight
      ? 'rgba(244, 201, 122, 0.34)'
      : 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, width - 24, height - 24);

    // Precision micro L-ticks at all 4 screen corners
    ctx.strokeStyle = 'rgba(226, 238, 255, 0.36)';
    ctx.lineWidth = 2;
    const tLen = 16;
    const pad = 22;
    const corners: Array<[number, number, number, number]> = [
      [pad, pad, 1, 1],
      [width - pad, pad, -1, 1],
      [pad, height - pad, 1, -1],
      [width - pad, height - pad, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * tLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * tLen, cy);
      ctx.stroke();
    }
  };

  const MODULE_ACCENTS = ['#FF6B4A', '#38BDF8', '#34D399', '#A78BFA'] as const;

  const renderHero = (chars: number, cursorOn: boolean, elapsedSec: number) => {
    drawScanlinesAndVignette(false);

    // Subtle translucent OLED top telemetry bar
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.fillRect(28, 28, width - 56, 54);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 28, width - 56, 54);

    ctx.fillStyle = '#E2ECFF';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('ZEFA-01 // Zefa77', 50, 62);

    // 4 signature module status dots (Foxback coral, Lynxpace cyan, Ghostcheck emerald, Vocab violet)
    MODULE_ACCENTS.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(width - 282 + i * 20, 55, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });

    ctx.fillStyle = '#34D399';
    ctx.fillText('● ONLINE', width - 190, 62);

    const visible = HERO_FULL_TEXT.slice(0, chars);
    const lines = visible.split('\n');

    ctx.fillStyle = '#F8FAFF';
    ctx.font = '700 74px "Satoshi", sans-serif';
    const startY = 236;
    const lineH = 92;

    lines.forEach((line, idx) => {
      ctx.fillText(line, 54, startY + idx * lineH);
    });

    if (cursorOn) {
      const lastLine = lines[lines.length - 1] ?? '';
      const lastWidth = ctx.measureText(lastLine).width;
      const cy = startY + (lines.length - 1) * lineH - 60;
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(54 + lastWidth + 10, cy, 22, 68);
    }

    // Vibrant 4-module live telemetry equalizer bars
    const barCount = 24;
    const barBaseY = height - 114;
    ctx.fillStyle = 'rgba(186, 208, 255, 0.16)';
    ctx.fillRect(54, barBaseY + 2, barCount * 16 - 7, 2);

    for (let i = 0; i < barCount; i++) {
      const wave =
        0.28 +
        0.58 * Math.abs(Math.sin(elapsedSec * 1.65 + i * 0.42)) *
          (0.65 + 0.35 * Math.cos(elapsedSec * 0.9 - i * 0.25));
      const bh = Math.round(10 + wave * 34);
      const bandColor = MODULE_ACCENTS[Math.floor(i / 6) % 4]!;
      ctx.fillStyle = bandColor;
      ctx.globalAlpha = i % 3 === 0 ? 0.96 : 0.62;
      ctx.fillRect(54 + i * 16, barBaseY - bh, 9, bh);
    }
    ctx.globalAlpha = 1;

    // Live micro-telemetry readout beside sparkline
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('ETA 50.4ms', 476, barBaseY - 12);
    ctx.fillStyle = '#34D399';
    ctx.fillText('OSINT 550', 626, barBaseY - 12);
    ctx.fillStyle = '#A78BFA';
    ctx.fillText('0.8B LOCAL', 768, barBaseY - 12);

    // Bottom status hint
    ctx.fillStyle = 'rgba(216, 228, 255, 0.72)';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('4 MODULES · LOCAL-FIRST · github.com/Zefa77', 54, height - 50);
  };

  const renderFoxbackHud = (phase: number) => {
    drawScanlinesAndVignette(true);

    // Top telemetry header with signature Foxback coral left accent bar
    ctx.fillStyle = '#1B1D22';
    ctx.fillRect(28, 28, width - 56, 60);
    ctx.fillStyle = '#FF6B4A';
    ctx.fillRect(28, 28, 6, 60);
    ctx.fillStyle = '#F4C97A';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('FOXBACK // AGENT SMOKE DETECTOR', 50, 66);
    ctx.fillStyle = '#34D399';
    ctx.fillText('● READ-ONLY · 0 HOOKS', width - 368, 66);

    // Cycle which alert pulses automatically so screen feels continuously live
    const alertCycle = Math.floor(phase / 3.4) % 2;

    const agents = [
      {
        name: 'Claude Code',
        status: alertCycle === 0 ? 'RETRY LOOP (3/3)' : 'RESCUE READY [r]',
        color: alertCycle === 0 ? '#FF6B4A' : '#A78BFA',
        pct: alertCycle === 0 ? 0.88 : 0.64,
      },
      { name: 'Codex CLI', status: 'NOMINAL · 42 tok/s', color: '#34D399', pct: 0.36 },
      { name: 'Cursor', status: 'NOMINAL · 19 steps', color: '#38BDF8', pct: 0.29 },
      {
        name: 'Gemini CLI',
        status: alertCycle === 1 ? 'THINKING SPIRAL' : 'THINKING CHECK',
        color: alertCycle === 1 ? '#FF6B4A' : '#F4C97A',
        pct: alertCycle === 1 ? 0.78 : 0.56,
      },
      { name: 'Antigravity', status: 'NOMINAL · 0 alerts', color: '#34D399', pct: 0.24 },
    ];

    agents.forEach((ag, idx) => {
      const y = 128 + idx * 72;
      ctx.fillStyle = 'rgba(242, 239, 233, 0.048)';
      ctx.fillRect(36, y, width - 72, 56);
      ctx.strokeStyle = 'rgba(242, 239, 233, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(36, y, width - 72, 56);

      // Left micro-status bar per agent
      ctx.fillStyle = ag.color;
      ctx.fillRect(36, y, 4, 56);

      ctx.fillStyle = '#F2EFE9';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText(ag.name, 56, y + 36);

      // Animated live segmented telemetry bar
      const bx = 296;
      const bw = 310;
      ctx.fillStyle = 'rgba(242, 239, 233, 0.09)';
      ctx.fillRect(bx, y + 20, bw, 16);
      const pulse = ag.pct + Math.sin(phase * 2.4 + idx * 1.1) * 0.055;
      const fillW = bw * Math.max(0.1, Math.min(0.98, pulse));
      ctx.fillStyle = ag.color;
      ctx.fillRect(bx, y + 20, fillW, 16);

      // Subtle segment divider hairlines for crisp OLED meter look
      ctx.fillStyle = '#15171C';
      for (let s = 1; s < 10; s++) {
        ctx.fillRect(bx + s * (bw / 10), y + 20, 2, 16);
      }

      ctx.fillStyle = ag.color;
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.fillText(ag.status, 628, y + 36);
    });

    // Bottom recovery bar
    ctx.fillStyle = 'rgba(255, 107, 74, 0.12)';
    ctx.fillRect(36, 512, width - 72, 84);
    ctx.strokeStyle = '#FF6B4A';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 512, width - 72, 84);

    ctx.fillStyle = '#F4C97A';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('[r] RESCUE PROMPT   [h] HANDOFF   [u] GIT UNDO', 56, 548);
    ctx.fillStyle = '#F2EFE9';
    ctx.font = '500 19px "JetBrains Mono", monospace';
    ctx.fillText('SCRUBBER: sk-ant-*** -> [REDACTED]', 56, 580);
    ctx.fillStyle = '#34D399';
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillText('● 62 TESTS PASSING', width - 294, 580);
  };

  const renderNightTerminal = (cursorOn: boolean) => {
    drawScanlinesAndVignette(true);

    // Subtle terminal header bar with 4 module signature dots
    ctx.fillStyle = 'rgba(244, 201, 122, 0.1)';
    ctx.fillRect(24, 24, width - 48, 44);
    ctx.fillStyle = '#F4C97A';
    ctx.font = '600 21px "JetBrains Mono", monospace';
    ctx.fillText('zefa77@zefa-01 ~ %', 42, 53);

    MODULE_ACCENTS.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(width - 264 + i * 18, 46, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });

    ctx.fillStyle = '#34D399';
    ctx.fillText('● LIVE TTY', width - 178, 53);

    const visibleLines = terminalLines.slice(-11);
    const startY = 114;
    const lineH = 40;

    visibleLines.forEach((line, idx) => {
      const y = startY + idx * lineH;
      if (line.startsWith('> ')) {
        ctx.fillStyle = '#FF6B4A';
      } else if (line.startsWith('  0') || line.startsWith('[')) {
        ctx.fillStyle = '#38BDF8';
      } else if (line.includes('foxback') && line.includes('vocab-ai')) {
        ctx.fillStyle = '#A78BFA';
      } else {
        ctx.fillStyle = '#F2EFE9';
      }
      ctx.font = '500 24px "JetBrains Mono", monospace';
      ctx.fillText(line.slice(0, 56), 44, y);
    });

    // Active prompt line
    const promptY = startY + visibleLines.length * lineH + 10;
    ctx.fillStyle = '#FF6B4A';
    ctx.font = '600 25px "JetBrains Mono", monospace';
    ctx.fillText('> ', 44, promptY);

    ctx.fillStyle = '#F2EFE9';
    ctx.fillText(currentInput.slice(-46), 78, promptY);

    if (cursorOn) {
      const w = ctx.measureText(currentInput.slice(-46)).width;
      ctx.fillStyle = '#34D399';
      ctx.fillRect(82 + w, promptY - 22, 14, 28);
    }
  };

  const redraw = (elapsedSec: number): boolean => {
    const cursorOn = Math.floor(elapsedSec * 1.8) % 2 === 0;
    const heroChars = Math.min(
      HERO_FULL_TEXT.length,
      Math.max(4, Math.floor(4 + elapsedSec * 22)),
    );

    if (mode === 'hero') {
      const typing = heroChars < HERO_FULL_TEXT.length;
      const pulseDue = elapsedSec - lastHeroPulseTime >= (typing ? 0.08 : 0.25);
      if (!dirty && cursorOn === lastCursorOn && heroChars === lastHeroChars && !pulseDue) {
        return false;
      }
      lastCursorOn = cursorOn;
      lastHeroChars = heroChars;
      lastHeroPulseTime = elapsedSec;
      dirty = false;
      renderHero(heroChars, cursorOn, elapsedSec);
      texture.needsUpdate = true;
      return true;
    }

    if (mode === 'foxback') {
      if (!dirty && Math.abs(elapsedSec - foxbackPhase) < 0.18) {
        return false;
      }
      foxbackPhase = elapsedSec;
      dirty = false;
      renderFoxbackHud(elapsedSec);
      texture.needsUpdate = true;
      return true;
    }

    // Night terminal mode: redraw strictly on input change or cursor blink (~2 Hz)
    if (!dirty && cursorOn === lastCursorOn) {
      return false;
    }
    lastCursorOn = cursorOn;
    dirty = false;
    renderNightTerminal(cursorOn);
    texture.needsUpdate = true;
    return true;
  };

  // Paint initial crisp hero frame synchronously
  redraw(2.0);

  return {
    texture,
    setMode: (nextMode: ScreenMode) => {
      if (mode !== nextMode) {
        mode = nextMode;
        dirty = true;
      }
    },
    setTerminalState: (lines: string[], input: string) => {
      terminalLines = lines;
      currentInput = input;
      dirty = true;
    },
    update: (elapsedSec: number) => redraw(elapsedSec),
    dispose: () => {
      disposed = true;
      texture.dispose();
    },
  };
}
