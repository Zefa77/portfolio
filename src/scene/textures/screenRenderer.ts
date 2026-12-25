import * as THREE from 'three';

export type ScreenMode = 'hero' | 'foxback' | 'night';

export interface ScreenRenderer {
  texture: THREE.CanvasTexture;
  setMode: (mode: ScreenMode) => void;
  setTerminalState: (lines: string[], currentInput: string) => void;
  update: (elapsedSec: number) => void;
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
  texture.anisotropy = 8;

  let mode: ScreenMode = 'hero';
  let terminalLines: string[] = [
    'It still works.',
    '> projects',
    'foxback  lynxpace  cozy-twilight-globe',
    'ghostcheck  vocab-ai  nulan  +2 more',
    'Type a command (help, how foxback, github):',
  ];
  let currentInput = '';
  let lastCursorOn = true;
  let lastHeroChars = -1;
  let dirty = true;
  let foxbackPhase = 0;

  const drawScanlinesAndVignette = (isNight: boolean) => {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      60,
      width * 0.5,
      height * 0.5,
      width * 0.62,
    );
    grad.addColorStop(0, isNight ? '#0C1A30' : '#0B162B');
    grad.addColorStop(1, '#040812');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let y = 0; y < height; y += 5) {
      ctx.fillRect(0, y, width, 2);
    }

    // Phosphor bezel edge sheen
    ctx.strokeStyle = isNight
      ? 'rgba(56, 242, 230, 0.26)'
      : 'rgba(178, 245, 255, 0.14)';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, width - 20, height - 20);
  };

  const renderHero = (chars: number, cursorOn: boolean) => {
    drawScanlinesAndVignette(false);

    // Subtle status bar at top of workstation OLED
    ctx.fillStyle = 'rgba(178, 245, 255, 0.52)';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('ZEFA-01 // LOCAL WORKSTATION', 54, 66);
    ctx.fillStyle = '#38F2E6';
    ctx.fillText('● ONLINE', width - 190, 66);

    const visible = HERO_FULL_TEXT.slice(0, chars);
    const lines = visible.split('\n');

    ctx.fillStyle = '#EEF6FF';
    ctx.font = '600 72px "Archivo", sans-serif';
    const startY = 232;
    const lineH = 92;

    lines.forEach((line, idx) => {
      ctx.fillText(line, 54, startY + idx * lineH);
    });

    if (cursorOn) {
      const lastLine = lines[lines.length - 1] ?? '';
      const lastWidth = ctx.measureText(lastLine).width;
      const cy = startY + (lines.length - 1) * lineH - 58;
      ctx.fillStyle = '#38F2E6';
      ctx.fillRect(54 + lastWidth + 8, cy, 26, 68);
    }

    // Bottom quiet hint
    ctx.fillStyle = 'rgba(179, 197, 230, 0.64)';
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.fillText('5 HARDWARE MODULES · ZERO CLOUD · @Zefa77', 54, height - 56);
  };

  const renderFoxbackHud = (phase: number) => {
    drawScanlinesAndVignette(true);

    // Top telemetry header
    ctx.fillStyle = '#0F203D';
    ctx.fillRect(28, 28, width - 56, 60);
    ctx.fillStyle = '#38F2E6';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText('FOXBACK // AGENT SMOKE DETECTOR', 48, 66);
    ctx.fillStyle = '#FFD166';
    ctx.fillText('READ-ONLY · 0 HOOKS', width - 340, 66);

    // 5 Watched Agent Rows
    const agents = [
      { name: 'Claude Code', status: 'RETRY LOOP (3/3)', color: '#FF6B7F', pct: 0.86 },
      { name: 'Codex CLI', status: 'NOMINAL · 42 tok/s', color: '#38F2E6', pct: 0.34 },
      { name: 'Cursor', status: 'NOMINAL · 19 steps', color: '#38F2E6', pct: 0.28 },
      { name: 'Gemini CLI', status: 'THINKING CHECK', color: '#FFD166', pct: 0.58 },
      { name: 'Antigravity', status: 'NOMINAL · 0 alerts', color: '#38F2E6', pct: 0.22 },
    ];

    agents.forEach((ag, idx) => {
      const y = 132 + idx * 72;
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(36, y, width - 72, 56);

      ctx.fillStyle = '#EEF4FF';
      ctx.font = '600 24px "JetBrains Mono", monospace';
      ctx.fillText(ag.name, 56, y + 36);

      // Bar
      const bx = 300;
      const bw = 310;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(bx, y + 20, bw, 16);
      const pulse = ag.pct + Math.sin(phase * 2.5 + idx) * 0.03;
      ctx.fillStyle = ag.color;
      ctx.fillRect(bx, y + 20, bw * Math.max(0.1, Math.min(0.98, pulse)), 16);

      ctx.fillStyle = ag.color;
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText(ag.status, 636, y + 36);
    });

    // Bottom recovery bar
    ctx.fillStyle = 'rgba(56, 242, 230, 0.14)';
    ctx.fillRect(36, 514, width - 72, 82);
    ctx.strokeStyle = '#38F2E6';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 514, width - 72, 82);

    ctx.fillStyle = '#38F2E6';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('[r] RESCUE PROMPT   [h] HANDOFF   [u] GIT UNDO', 56, 550);
    ctx.fillStyle = '#DBE7FF';
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillText('SCRUBBER: sk-ant-*** -> [REDACTED] · 62 TESTS PASSING', 56, 582);
  };

  const renderNightTerminal = (cursorOn: boolean) => {
    drawScanlinesAndVignette(true);

    // Subtle terminal header bar
    ctx.fillStyle = 'rgba(56, 242, 230, 0.12)';
    ctx.fillRect(24, 24, width - 48, 44);
    ctx.fillStyle = '#38F2E6';
    ctx.font = '600 21px "JetBrains Mono", monospace';
    ctx.fillText('zefa77@zefa-01 ~ %', 42, 53);
    ctx.fillStyle = '#B3C5E6';
    ctx.fillText('LIVE TTY', width - 160, 53);

    const visibleLines = terminalLines.slice(-11);
    const startY = 114;
    const lineH = 40;

    visibleLines.forEach((line, idx) => {
      const y = startY + idx * lineH;
      if (line.startsWith('> ')) {
        ctx.fillStyle = '#38F2E6';
      } else if (line.startsWith('  0') || line.startsWith('[')) {
        ctx.fillStyle = '#9FD6FF';
      } else {
        ctx.fillStyle = '#EEF4FF';
      }
      ctx.font = '500 25px "JetBrains Mono", monospace';
      ctx.fillText(line.slice(0, 56), 44, y);
    });

    // Active prompt line
    const promptY = startY + visibleLines.length * lineH + 10;
    const promptPrefix = '> ';
    ctx.fillStyle = '#38F2E6';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.fillText(promptPrefix, 44, promptY);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(currentInput.slice(-46), 78, promptY);

    if (cursorOn) {
      const w = ctx.measureText(currentInput.slice(-46)).width;
      ctx.fillStyle = '#38F2E6';
      ctx.fillRect(82 + w, promptY - 22, 14, 28);
    }
  };

  const redraw = (elapsedSec: number) => {
    const cursorOn = Math.floor(elapsedSec * 1.9) % 2 === 0;
    const heroChars = Math.min(
      HERO_FULL_TEXT.length,
      Math.max(4, Math.floor(4 + elapsedSec * 24)),
    );

    if (mode === 'hero') {
      if (!dirty && cursorOn === lastCursorOn && heroChars === lastHeroChars) return;
      lastCursorOn = cursorOn;
      lastHeroChars = heroChars;
      dirty = false;
      renderHero(heroChars, cursorOn);
      texture.needsUpdate = true;
    } else if (mode === 'foxback') {
      if (!dirty && Math.abs(elapsedSec - foxbackPhase) < 0.25) return;
      foxbackPhase = elapsedSec;
      dirty = false;
      renderFoxbackHud(elapsedSec);
      texture.needsUpdate = true;
    } else {
      if (!dirty && cursorOn === lastCursorOn) return;
      lastCursorOn = cursorOn;
      dirty = false;
      renderNightTerminal(cursorOn);
      texture.needsUpdate = true;
    }
  };

  // Initial frame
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
    update: (elapsedSec: number) => {
      redraw(elapsedSec);
    },
    dispose: () => {
      texture.dispose();
    },
  };
}
