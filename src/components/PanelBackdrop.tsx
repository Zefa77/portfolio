import { useEffect, useRef } from 'react';
import type { FlagshipProject } from '../data/projects';

interface PanelBackdropProps {
  projectId: FlagshipProject['id'];
}

/**
 * Full-bleed living background texture unique to each of the 4 project worlds:
 * - foxback:    Live CRT number-grid matrix (pulsing hex/token telemetry digits)
 * - lynxpace:   Swiss blueprint coordinate grid + rippling halftone dot wave
 * - ghostcheck: Polar radar coordinate rings + sweeping beam + drifting ping blips
 * - vocab-ai:   Graph-paper pixel-dithered neural attention mosaic (STUDIO/0 style)
 */
export function PanelBackdrop({ projectId }: PanelBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let visible = true;

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let t = 0;
    let rafId = 0;

    const drawFoxbackMatrix = (W: number, H: number) => {
      const cellW = 46 * dpr;
      const cellH = 26 * dpr;
      const cols = Math.ceil(W / cellW);
      const rows = Math.ceil(H / cellH);

      ctx.font = `600 ${10 * dpr}px "Geist Mono", monospace`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';

      const tokens = ['0xA4', '4.2k', '0.08', '18.9', 'OK', '96%', '0xF1', 'LOOP', '24ms', '0x0C'];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wave = Math.sin(c * 0.45 + t * 1.4) * Math.cos(r * 0.55 - t * 0.9);
          const hot = wave > 0.72;
          const idx = Math.abs(Math.floor(c * 7 + r * 13 + (hot ? t * 3 : 0))) % tokens.length;
          ctx.fillStyle = hot
            ? 'rgba(255, 159, 10, 0.34)'
            : wave < -0.75
              ? 'rgba(255, 59, 48, 0.24)'
              : 'rgba(241, 245, 249, 0.08)';
          ctx.fillText(tokens[idx], c * cellW + cellW * 0.5, r * cellH + cellH * 0.5);
        }
      }
    };

    const drawLynxpaceBlueprint = (W: number, H: number) => {
      const step = 28 * dpr;

      // Crisp minor blueprint grid
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.09)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Rippling halftone dot field
      const dotStep = 24 * dpr;
      const cx = W * 0.72;
      const cy = H * 0.5;
      for (let x = dotStep * 0.5; x < W; x += dotStep) {
        for (let y = dotStep * 0.5; y < H; y += dotStep) {
          const dist = Math.hypot(x - cx, y - cy);
          const ripple = (Math.sin(dist * 0.015 - t * 2.1) + 1) * 0.5;
          const r = (0.8 + ripple * 2.4) * dpr;
          ctx.fillStyle = `rgba(2, 132, 199, ${0.06 + ripple * 0.16})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const drawGhostcheckRadar = (W: number, H: number) => {
      const cx = W * 0.64;
      const cy = H * 0.52;
      const maxR = Math.hypot(W, H) * 0.65;

      // Concentric polar rings
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.09)';
      ctx.lineWidth = 1 * dpr;
      for (let r = 64 * dpr; r < maxR; r += 68 * dpr) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Radial spokes
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
        ctx.stroke();
      }

      // Slow rotating phosphor radar beam
      const sweep = t * 0.55;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(sweep);
      const grad = ctx.createLinearGradient(0, 0, maxR * 0.7, 0);
      grad.addColorStop(0, 'rgba(0, 245, 212, 0.02)');
      grad.addColorStop(1, 'rgba(0, 245, 212, 0.14)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR * 0.7, -0.28, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Drifting ping blips
      for (let i = 0; i < 18; i++) {
        const a = i * 1.9 + 0.4;
        const r = (90 + ((i * 83) % 340)) * dpr;
        const pulse = (Math.sin(t * 2 + i * 1.3) + 1) * 0.5;
        ctx.fillStyle = i % 3 === 0
          ? `rgba(192, 132, 252, ${0.14 + pulse * 0.32})`
          : `rgba(0, 245, 212, ${0.12 + pulse * 0.3})`;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, (2 + pulse * 2) * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawVocabMosaic = (W: number, H: number) => {
      const cell = 18 * dpr;
      const cols = Math.ceil(W / cell);
      const rows = Math.ceil(H / cell);

      // Architectural graph-paper grid (STUDIO/0 & ProjectOS aesthetic)
      ctx.strokeStyle = 'rgba(24, 14, 22, 0.055)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += cell) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += cell) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Shimmering pixel-dithered warm neural heatmap clusters
      const palette = [
        'rgba(157, 23, 77, ',
        'rgba(67, 56, 202, ',
        'rgba(245, 158, 11, ',
        'rgba(16, 185, 129, ',
      ];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const n =
            Math.sin(c * 0.24 + t * 0.8) * Math.cos(r * 0.26 - t * 0.6) +
            Math.sin((c + r) * 0.14 + t * 0.4) * 0.5;
          if (n > 0.42) {
            const alpha = Math.min(0.28, (n - 0.42) * 0.32);
            const pIdx = (c + r) % palette.length;
            ctx.fillStyle = `${palette[pIdx]}${alpha.toFixed(3)})`;
            ctx.fillRect(c * cell + 2 * dpr, r * cell + 2 * dpr, cell - 4 * dpr, cell - 4 * dpr);
          }
        }
      }
    };

    const render = () => {
      if (visible) {
        const W = canvas.width;
        const H = canvas.height;
        ctx.clearRect(0, 0, W, H);
        t += 0.015;

        if (projectId === 'foxback') drawFoxbackMatrix(W, H);
        else if (projectId === 'lynxpace') drawLynxpaceBlueprint(W, H);
        else if (projectId === 'ghostcheck') drawGhostcheckRadar(W, H);
        else drawVocabMosaic(W, H);
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
    };
  }, [projectId]);

  return <canvas ref={canvasRef} className="panel-backdrop" aria-hidden="true" />;
}
