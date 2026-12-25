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
      width * 0.5,
      height * 0.45,
      60,
      width * 0.5,
      height * 0.5,
      width * 0.64,
    );
    grad.addColorStop(0, isNight ? '#17191F' : '#15171C');
    grad.addColorStop(1, '#0D0E11');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle warm OLED scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    for (let y = 0; y < height; y += 5) {
      ctx.fillRect(0, y, width, 2);
    }

    // Phosphor bezel edge sheen (warm amber-cream)
    ctx.strokeStyle = isNight
      ? 'rgba(244, 201, 122, 0.26)'
      : 'rgba(244, 201, 122, 0.14)';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, width - 20, height - 20);
  };

  const renderHero = (chars: number, cursorOn: boolean, elapsedSec: number) => {
    drawScanlinesAndVignette(false);

    // Subtle status bar at top of workstation OLED
    ctx.fillStyle = 'rgba(244, 201, 122, 0.72)';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('ZEFA-01 // Zefa77', 54, 66);

    ctx.fillStyle = '#E05A2B';
    ctx.fillText('● ONLINE', width - 196, 66);

    const visible = HERO_FULL_TEXT.slice(0, chars);
    const lines = visible.split('\n');

    ctx.fillStyle = '#F2EFE9';
    ctx.font = '700 72px "Satoshi", sans-serif';
    const startY = 226;
    const lineH = 92;

    lines.forEach((line, idx) => {
      ctx.fillText(line, 54, startY + idx * lineH);
    });

    if (cursorOn) {
      const lastLine = lines[lines.length - 1] ?? '';
      const lastWidth = ctx.measureText(lastLine).width;
      const cy = startY + (lines.length - 1) * lineH - 58;
      ctx.fillStyle = '#E05A2B';
      ctx.fillRect(54 + lastWidth + 10, cy, 24, 66);
    }

    // Automatic subtle live telemetry sparkline bars (proves workstation is alive on load)
    const barCount = 24;
    const barBaseY = height - 118;
    for (let i = 0; i < barCount; i++) {
      const wave =
        0.28 +
        0.52 * Math.abs(Math.sin(elapsedSec * 1.65 + i * 0.42)) *
          (0.65 + 0.35 * Math.cos(elapsedSec * 0.9 - i * 0.25));
      const bh = Math.round(8 + wave * 28);
      ctx.fillStyle = i % 7 === 0 ? '#E05A2B' : 'rgba(244, 201, 122, 0.48)';
      ctx.fillRect(54 + i * 16, barBaseY - bh, 9, bh);
    }

    // Bottom quiet hint
    ctx.fillStyle = 'rgba(242, 239, 233, 0.66)';
    ctx.font = '500 23px "JetBrains Mono", monospace';
    ctx.fillText('4 MODULES · LOCAL-FIRST · github.com/Zefa77', 54, height - 54);
  };

  const renderFoxbackHud = (phase: number) => {
    drawScanlinesAndVignette(true);

    // Top telemetry header
    ctx.fillStyle = '#1B1D22';
    ctx.fillRect(28, 28, width - 56, 60);
    ctx.fillStyle = '#F4C97A';
    ctx.font = '600 25px "JetBrains Mono", monospace';
    ctx.fillText('FOXBACK // AGENT SMOKE DETECTOR', 48, 66);
    ctx.fillStyle = '#E05A2B';
    ctx.fillText('READ-ONLY · 0 HOOKS', width - 344, 66);

    // Cycle which alert pulses automatically so screen feels continuously live
    const alertCycle = Math.floor(phase / 3.4) % 2;

    const agents = [
      {
        name: 'Claude Code',
        status: alertCycle === 0 ? 'RETRY LOOP (3/3)' : 'RESCUE READY [r]',
        color: '#E05A2B',
        pct: alertCycle === 0 ? 0.88 : 0.64,
      },
      { name: 'Codex CLI', status: 'NOMINAL · 42 tok/s', color: '#F4C97A', pct: 0.36 },
      { name: 'Cursor', status: 'NOMINAL · 19 steps', color: '#F2EFE9', pct: 0.29 },
      {
        name: 'Gemini CLI',
        status: alertCycle === 1 ? 'THINKING SPIRAL' : 'THINKING CHECK',
        color: alertCycle === 1 ? '#E05A2B' : '#F4C97A',
        pct: alertCycle === 1 ? 0.78 : 0.56,
      },
      { name: 'Antigravity', status: 'NOMINAL · 0 alerts', color: '#F2EFE9', pct: 0.24 },
    ];

    agents.forEach((ag, idx) => {
      const y = 132 + idx * 72;
      ctx.fillStyle = 'rgba(242, 239, 233, 0.045)';
      ctx.fillRect(36, y, width - 72, 56);

      ctx.fillStyle = '#F2EFE9';
      ctx.font = '600 23px "JetBrains Mono", monospace';
      ctx.fillText(ag.name, 56, y + 36);

      // Animated live telemetry bar
      const bx = 300;
      const bw = 310;
      ctx.fillStyle = 'rgba(242, 239, 233, 0.1)';
      ctx.fillRect(bx, y + 20, bw, 16);
      const pulse = ag.pct + Math.sin(phase * 2.4 + idx * 1.1) * 0.055;
      ctx.fillStyle = ag.color;
      ctx.fillRect(bx, y + 20, bw * Math.max(0.1, Math.min(0.98, pulse)), 16);

      ctx.fillStyle = ag.color;
      ctx.font = '600 21px "JetBrains Mono", monospace';
      ctx.fillText(ag.status, 634, y + 36);
    });

    // Bottom recovery bar
    ctx.fillStyle = 'rgba(224, 90, 43, 0.14)';
    ctx.fillRect(36, 514, width - 72, 82);
    ctx.strokeStyle = '#E05A2B';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 514, width - 72, 82);

    ctx.fillStyle = '#F4C97A';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('[r] RESCUE PROMPT   [h] HANDOFF   [u] GIT UNDO', 56, 550);
    ctx.fillStyle = '#F2EFE9';
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillText('SCRUBBER: sk-ant-*** -> [REDACTED] · 62 TESTS PASSING', 56, 582);
  };

  const renderNightTerminal = (cursorOn: boolean) => {
    drawScanlinesAndVignette(true);

    // Subtle terminal header bar
    ctx.fillStyle = 'rgba(244, 201, 122, 0.11)';
    ctx.fillRect(24, 24, width - 48, 44);
    ctx.fillStyle = '#F4C97A';
    ctx.font = '600 21px "JetBrains Mono", monospace';
    ctx.fillText('zefa77@zefa-01 ~ %', 42, 53);
    ctx.fillStyle = '#E05A2B';
    ctx.fillText('LIVE TTY', width - 160, 53);

    const visibleLines = terminalLines.slice(-11);
    const startY = 114;
    const lineH = 40;

    visibleLines.forEach((line, idx) => {
      const y = startY + idx * lineH;
      if (line.startsWith('> ')) {
        ctx.fillStyle = '#E05A2B';
      } else if (line.startsWith('  0') || line.startsWith('[')) {
        ctx.fillStyle = '#F4C97A';
      } else {
        ctx.fillStyle = '#F2EFE9';
      }
      ctx.font = '500 24px "JetBrains Mono", monospace';
      ctx.fillText(line.slice(0, 56), 44, y);
    });

    // Active prompt line
    const promptY = startY + visibleLines.length * lineH + 10;
    ctx.fillStyle = '#E05A2B';
    ctx.font = '600 25px "JetBrains Mono", monospace';
    ctx.fillText('> ', 44, promptY);

    ctx.fillStyle = '#F2EFE9';
    ctx.fillText(currentInput.slice(-46), 78, promptY);

    if (cursorOn) {
      const w = ctx.measureText(currentInput.slice(-46)).width;
      ctx.fillStyle = '#F4C97A';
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
