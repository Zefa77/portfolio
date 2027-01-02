import { useEffect, useRef } from 'react';
import type { FlagshipProject } from '../data/projects';

interface ViralGraphsProps {
  projectId: FlagshipProject['id'];
}

/**
 * Overcomplicated, high-density scientific/quant Canvas visualizations
 * inspired by viral technical data-viz charts. Runs at 60fps via rAF,
 * pauses automatically when offscreen, and uses ResizeObserver for crisp DPR.
 */
export function ViralGraphs({ projectId }: ViralGraphsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let visible = true;

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.05 }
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

    const drawGrid = (x: number, y: number, w: number, h: number, color: string, cols = 6, rows = 4) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      for (let i = 0; i <= cols; i++) {
        const gx = x + (w * i) / cols;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx, y + h);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        const gy = y + (h * j) / rows;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x + w, gy);
        ctx.stroke();
      }
    };

    const drawLabel = (text: string, x: number, y: number, color: string, size = 10) => {
      ctx.fillStyle = color;
      ctx.font = `700 ${size * dpr}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(text, x, y);
    };

    const drawFoxback = (W: number, H: number) => {
      const pad = 12 * dpr;
      const topH = H * 0.54;
      const leftW = W * 0.54;

      // Panel 1: Phase-Space Anomaly Attractor (Top-Left)
      const p1x = pad, p1y = pad, p1w = leftW - pad * 1.5, p1h = topH - pad * 1.5;
      drawGrid(p1x, p1y, p1w, p1h, 'rgba(255,159,10,0.1)', 8, 5);
      drawLabel('PHASE SPACE // d(TOKENS)/dt vs ENTROPY', p1x + 6 * dpr, p1y + 5 * dpr, '#FF9F0A', 9.5);

      const cx = p1x + p1w * 0.5;
      const cy = p1y + p1h * 0.54;
      // Danger threshold ellipse
      ctx.strokeStyle = 'rgba(255,59,48,0.45)';
      ctx.setLineDash([4 * dpr, 4 * dpr]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, p1w * 0.36, p1h * 0.34, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Strange attractor loop trajectory
      ctx.strokeStyle = '#FF9F0A';
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const a = i * 0.14 + t * 0.9;
        const r = (0.15 + (i / 140) * 0.34) * Math.min(p1w, p1h);
        const px = cx + Math.cos(a) * r * 1.25 + Math.sin(a * 2.7) * 8 * dpr;
        const py = cy + Math.sin(a * 1.3) * r * 0.85;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Panel 2: 12x7 Spectral Risk Heatmap (Top-Right)
      const p2x = leftW + pad * 0.5, p2y = pad, p2w = W - leftW - pad * 1.5, p2h = topH - pad * 1.5;
      drawLabel('SPECTRAL ANOMALY MATRIX [12x7]', p2x + 4 * dpr, p2y + 5 * dpr, '#94A3B8', 9.5);
      const cols = 12, rows = 7;
      const cw = p2w / cols;
      const ch = (p2h - 20 * dpr) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const val = (Math.sin(c * 0.65 + t * 1.5) * Math.cos(r * 0.85 - t) + 1) * 0.5;
          ctx.fillStyle =
            val > 0.78
              ? `rgba(255,59,48,${0.4 + val * 0.5})`
              : val > 0.48
                ? `rgba(255,159,10,${0.25 + val * 0.55})`
                : `rgba(34,197,94,${0.12 + val * 0.3})`;
          ctx.fillRect(p2x + c * cw + 1.5 * dpr, p2y + 20 * dpr + r * ch + 1.5 * dpr, cw - 3 * dpr, ch - 3 * dpr);
        }
      }

      // Panel 3: Multi-Series Burn Derivative & Retry Probability (Bottom Full)
      const p3x = pad, p3y = topH + pad * 0.5, p3w = W - pad * 2, p3h = H - topH - pad * 1.5;
      drawGrid(p3x, p3y, p3w, p3h, 'rgba(255,255,255,0.06)', 12, 4);
      drawLabel('MULTI-SIGNAL TELEMETRY // BURN(t) · RETRY_P(t) · SCRUB_THRESHOLD', p3x + 6 * dpr, p3y + 5 * dpr, '#F1F5F9', 9.5);

      const series = [
        { color: '#FF9F0A', freq: 0.08, amp: 0.34, shift: 0 },
        { color: '#FF3B30', freq: 0.14, amp: 0.28, shift: 1.8 },
        { color: '#22C55E', freq: 0.05, amp: 0.22, shift: 3.1 },
      ];
      series.forEach((s) => {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 1.8 * dpr;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const x = p3x + (i / 100) * p3w;
          const n = Math.sin(i * s.freq + t * 2 + s.shift) * 0.6 + Math.cos(i * s.freq * 2.4 - t * 1.3) * 0.4;
          const y = p3y + p3h * 0.58 + n * p3h * s.amp;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    };

    const drawLynxpace = (W: number, H: number) => {
      const pad = 12 * dpr;
      const topH = H * 0.58;

      // Panel 1: Monte Carlo Quantile ETA Fan-Chart (P10..P90)
      const p1x = pad, p1y = pad, p1w = W - pad * 2, p1h = topH - pad * 1.5;
      drawGrid(p1x, p1y, p1w, p1h, 'rgba(11,37,69,0.08)', 10, 5);
      drawLabel('MONTE CARLO ETA FAN-CHART // P10–P90 STOCHASTIC BANDS (n=512)', p1x + 6 * dpr, p1y + 5 * dpr, '#0284C7', 9.5);

      const baseY = p1y + p1h * 0.78;
      // P10-P90 outer fan polygon
      ctx.fillStyle = 'rgba(2,132,199,0.14)';
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const f = i / 60;
        const x = p1x + f * p1w;
        const y = baseY - f * p1h * 0.55 - Math.pow(f, 1.3) * p1h * 0.22 + Math.sin(f * 6 + t) * 4 * dpr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = 60; i >= 0; i--) {
        const f = i / 60;
        const x = p1x + f * p1w;
        const y = baseY - f * p1h * 0.55 + Math.pow(f, 1.3) * p1h * 0.16;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();

      // 8 individual stochastic trajectory threads
      for (let k = 0; k < 8; k++) {
        ctx.strokeStyle = k === 4 ? '#0B2545' : 'rgba(2,132,199,0.45)';
        ctx.lineWidth = (k === 4 ? 2.2 : 1) * dpr;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const f = i / 60;
          const x = p1x + f * p1w;
          const spread = (k - 3.5) * 0.048 * Math.pow(f, 1.15);
          const jitter = Math.sin(f * 14 + k * 1.7 + t * 1.6) * 0.025 * f;
          const y = baseY - (f * 0.55 + spread + jitter) * p1h;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Panel 2 (Bottom-Left): Log-Scale Cost vs MAE Pareto Frontier
      const p2x = pad, p2y = topH + pad * 0.5, p2w = W * 0.52 - pad * 1.5, p2h = H - topH - pad * 1.5;
      drawGrid(p2x, p2y, p2w, p2h, 'rgba(11,37,69,0.08)', 6, 4);
      drawLabel('PARETO FRONTIER // LOG(COST) vs MAE(s)', p2x + 6 * dpr, p2y + 5 * dpr, '#0B2545', 9.5);

      const pts = [
        { x: 0.14, y: 0.36, lbl: 'lite 1x', c: '#0284C7' },
        { x: 0.32, y: 0.52, lbl: 'flash 4x', c: '#0369A1' },
        { x: 0.48, y: 0.68, lbl: 'pro 11x', c: '#0B2545' },
        { x: 0.82, y: 0.25, lbl: 'cloud 1,359x', c: '#EA580C' },
      ];
      ctx.strokeStyle = 'rgba(2,132,199,0.65)';
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      pts.slice(0, 3).forEach((pt, idx) => {
        const px = p2x + pt.x * p2w;
        const py = p2y + (1 - pt.y) * p2h;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      pts.forEach((pt) => {
        const px = p2x + pt.x * p2w;
        const py = p2y + (1 - pt.y) * p2h;
        ctx.fillStyle = pt.c;
        ctx.beginPath();
        ctx.arc(px, py, 4.2 * dpr, 0, Math.PI * 2);
        ctx.fill();
        drawLabel(pt.lbl, px + 6 * dpr, py - 5 * dpr, pt.c, 8.5);
      });

      // Panel 3 (Bottom-Right): Live Phase Velocity Histogram
      const p3x = W * 0.52 + pad * 0.5, p3y = topH + pad * 0.5, p3w = W * 0.48 - pad * 1.5, p3h = H - topH - pad * 1.5;
      drawLabel('VELOCITY SPECTRUM (tok/s)', p3x + 4 * dpr, p3y + 5 * dpr, '#486581', 9.5);
      const bars = 18;
      const bw = p3w / bars;
      for (let i = 0; i < bars; i++) {
        const hVal = (Math.sin(i * 0.55 + t * 2.2) * 0.35 + 0.55) * (p3h - 26 * dpr);
        ctx.fillStyle = i > 13 ? '#EA580C' : '#0284C7';
        ctx.globalAlpha = 0.45 + (i / bars) * 0.5;
        ctx.fillRect(p3x + i * bw + 2 * dpr, p3y + p3h - hVal, bw - 4 * dpr, hVal);
      }
      ctx.globalAlpha = 1;
    };

    const drawGhostcheck = (W: number, H: number) => {
      const pad = 12 * dpr;
      const leftW = W * 0.58;

      // Panel 1 (Left): Dense 550-Site Force-Directed Correlation Network
      const p1x = pad, p1y = pad, p1w = leftW - pad * 1.5, p1h = H - pad * 2;
      drawGrid(p1x, p1y, p1w, p1h, 'rgba(0,245,212,0.07)', 6, 6);
      drawLabel('550-SITE OSINT CORRELATION GRAPH // 127.0.0.1', p1x + 6 * dpr, p1y + 5 * dpr, '#00F5D4', 9.5);

      const cx = p1x + p1w * 0.5;
      const cy = p1y + p1h * 0.53;
      const nodes = Array.from({ length: 24 }, (_, i) => {
        const ring = i < 8 ? 0.22 : i < 16 ? 0.36 : 0.45;
        const a = (i / (i < 8 ? 8 : 16)) * Math.PI * 2 + t * (i % 2 === 0 ? 0.35 : -0.25);
        return {
          x: cx + Math.cos(a) * p1w * ring,
          y: cy + Math.sin(a) * p1h * ring * 0.85,
          confirmed: i % 3 !== 0,
        };
      });

      // Edges with traveling packet pulses
      nodes.forEach((n, i) => {
        const next = nodes[(i + 5) % nodes.length];
        ctx.strokeStyle = n.confirmed ? 'rgba(0,245,212,0.22)' : 'rgba(192,132,252,0.14)';
        ctx.lineWidth = 1 * dpr;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(n.x, n.y);
        ctx.lineTo(next.x, next.y);
        ctx.stroke();

        // Packet pulse along edge
        const p = (t * 0.8 + i * 0.17) % 1;
        ctx.fillStyle = '#00F5D4';
        ctx.beginPath();
        ctx.arc(cx + (n.x - cx) * p, cy + (n.y - cy) * p, 1.8 * dpr, 0, Math.PI * 2);
        ctx.fill();
      });

      nodes.forEach((n) => {
        ctx.fillStyle = n.confirmed ? '#00F5D4' : '#C084FC';
        ctx.beginPath();
        ctx.arc(n.x, n.y, (n.confirmed ? 3.5 : 2.3) * dpr, 0, Math.PI * 2);
        ctx.fill();
      });

      // Panel 2 (Top-Right): 8-Axis Shannon Entropy Spider Radar
      const p2x = leftW + pad * 0.5, p2y = pad, p2w = W - leftW - pad * 1.5, p2h = H * 0.52 - pad * 1.5;
      drawLabel('SHANNON ENTROPY RADAR', p2x + 4 * dpr, p2y + 5 * dpr, '#C084FC', 9.5);
      const rx = p2x + p2w * 0.5;
      const ry = p2y + p2h * 0.57;
      const rad = Math.min(p2w, p2h) * 0.36;
      const axes = 8;

      ctx.strokeStyle = 'rgba(192,132,252,0.22)';
      for (let ring = 1; ring <= 3; ring++) {
        ctx.beginPath();
        for (let i = 0; i <= axes; i++) {
          const a = (i / axes) * Math.PI * 2 - Math.PI / 2;
          const x = rx + Math.cos(a) * (rad * ring) / 3;
          const y = ry + Math.sin(a) * (rad * ring) / 3;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(0,245,212,0.22)';
      ctx.strokeStyle = '#00F5D4';
      ctx.lineWidth = 1.8 * dpr;
      ctx.beginPath();
      for (let i = 0; i <= axes; i++) {
        const a = (i / axes) * Math.PI * 2 - Math.PI / 2;
        const mag = 0.45 + 0.48 * Math.abs(Math.sin(i * 1.4 + t * 0.9));
        const x = rx + Math.cos(a) * rad * mag;
        const y = ry + Math.sin(a) * rad * mag;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.fill();
      ctx.stroke();

      // Panel 3 (Bottom-Right): Adapter Latency Density Bell Curve
      const p3x = leftW + pad * 0.5, p3y = H * 0.52 + pad * 0.5, p3w = W - leftW - pad * 1.5, p3h = H * 0.48 - pad * 1.5;
      drawGrid(p3x, p3y, p3w, p3h, 'rgba(255,255,255,0.06)', 5, 3);
      drawLabel('LATENCY PDF // p50:48ms p99:112ms', p3x + 4 * dpr, p3y + 5 * dpr, '#A398C4', 9);
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const f = i / 60;
        const x = p3x + f * p3w;
        const bell = Math.exp(-Math.pow((f - 0.36) / 0.16, 2)) + 0.28 * Math.exp(-Math.pow((f - 0.72) / 0.12, 2));
        const y = p3y + p3h - 10 * dpr - bell * (p3h - 32 * dpr) * (0.9 + Math.sin(t * 2 + f * 6) * 0.06);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    /**
     * MASSIVE 4-Panel Deep AI Lab Suite specifically built for Vocab AI (0.8B LLM):
     * 1. 12x12 Transformer Self-Attention Head Heatmap
     * 2. Latent Embedding Manifold (t-SNE / UMAP 180-vector clusters + sharpening trajectory)
     * 3. Dual Loss / Perplexity & KL-Divergence Convergence Surface
     * 4. Real-Time Top-K Token Logit Softmax Spectrum
     */
    const drawVocabAI = (W: number, H: number) => {
      const pad = 10 * dpr;
      const midX = W * 0.5;
      const midY = H * 0.52;

      // 1. Top-Left: 12x12 Transformer Self-Attention Head Matrix
      const p1x = pad, p1y = pad, p1w = midX - pad * 1.5, p1h = midY - pad * 1.5;
      drawLabel('ATTENTION HEADS [L12·H8] // CAUSAL MASK', p1x + 4 * dpr, p1y + 4 * dpr, '#9D174D', 9);
      const n = 12;
      const cw = p1w / n;
      const ch = (p1h - 18 * dpr) / n;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const masked = c > r;
          const weight = masked
            ? 0.04
            : Math.pow(Math.abs(Math.sin(r * 0.9 - c * 0.65 + t * 1.4)), 1.6);
          ctx.fillStyle = masked
            ? 'rgba(24,14,22,0.05)'
            : weight > 0.62
              ? `rgba(157,23,77,${0.35 + weight * 0.65})`
              : `rgba(67,56,202,${0.12 + weight * 0.65})`;
          ctx.fillRect(p1x + c * cw + 1 * dpr, p1y + 18 * dpr + r * ch + 1 * dpr, cw - 2 * dpr, ch - 2 * dpr);
        }
      }

      // 2. Top-Right: Latent Embedding Manifold (t-SNE / UMAP Clusters + Prompt Vector Shift)
      const p2x = midX + pad * 0.5, p2y = pad, p2w = W - midX - pad * 1.5, p2h = midY - pad * 1.5;
      drawGrid(p2x, p2y, p2w, p2h, 'rgba(24,14,22,0.08)', 6, 4);
      drawLabel('LATENT MANIFOLD (UMAP-2D) // 0.8B VECTORS', p2x + 5 * dpr, p2y + 4 * dpr, '#4338CA', 9);

      const clusters = [
        { cx: 0.28, cy: 0.66, c: '#665360' },
        { cx: 0.72, cy: 0.34, c: '#9D174D' },
        { cx: 0.62, cy: 0.74, c: '#4338CA' },
      ];
      for (let i = 0; i < 120; i++) {
        const cl = clusters[i % 3];
        const a = i * 2.399 + t * 0.3;
        const dist = ((i * 37) % 100) / 100;
        const px = p2x + (cl.cx + Math.cos(a) * 0.16 * dist) * p2w;
        const py = p2y + (cl.cy + Math.sin(a) * 0.2 * dist) * p2h;
        ctx.fillStyle = cl.c;
        ctx.globalAlpha = 0.28 + (1 - dist) * 0.55;
        ctx.beginPath();
        ctx.arc(px, py, 2.2 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Glowing sharpening trajectory arrow (raw -> sharpened cluster)
      const sx = p2x + 0.28 * p2w, sy = p2y + 0.66 * p2h;
      const ex = p2x + 0.72 * p2w, ey = p2y + 0.34 * p2h;
      ctx.strokeStyle = '#9D174D';
      ctx.lineWidth = 2.2 * dpr;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(p2x + 0.44 * p2w, p2y + 0.3 * p2h, ex, ey);
      ctx.stroke();

      // Animated traveling vector pulse
      const u = (t * 0.45) % 1;
      const qx = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * (p2x + 0.44 * p2w) + u * u * ex;
      const qy = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * (p2y + 0.3 * p2h) + u * u * ey;
      ctx.fillStyle = '#4338CA';
      ctx.beginPath();
      ctx.arc(qx, qy, 4.5 * dpr, 0, Math.PI * 2);
      ctx.fill();

      // 3. Bottom-Left: Loss, Perplexity & KL-Divergence Convergence Curves
      const p3x = pad, p3y = midY + pad * 0.5, p3w = midX - pad * 1.5, p3h = H - midY - pad * 1.5;
      drawGrid(p3x, p3y, p3w, p3h, 'rgba(24,14,22,0.08)', 6, 4);
      drawLabel('LOSS · PERPLEXITY · KL-DIVERGENCE (10k STEPS)', p3x + 4 * dpr, p3y + 4 * dpr, '#180E16', 8.5);

      const curves = [
        { c: '#9D174D', k: 3.4, shift: 0 },
        { c: '#4338CA', k: 2.1, shift: 0.14 },
        { c: '#0D9488', k: 4.8, shift: -0.08 },
      ];
      curves.forEach((cv) => {
        ctx.strokeStyle = cv.c;
        ctx.lineWidth = 1.9 * dpr;
        ctx.beginPath();
        for (let i = 0; i <= 70; i++) {
          const f = i / 70;
          const x = p3x + f * p3w;
          const val = Math.exp(-f * cv.k) * 0.72 + 0.12 + cv.shift + Math.sin(f * 26 + t * 2) * 0.025 * (1 - f);
          const y = p3y + p3h - 8 * dpr - Math.max(0.05, val) * (p3h - 26 * dpr);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      // 4. Bottom-Right: Top-K Token Logit Softmax Distribution
      const p4x = midX + pad * 0.5, p4y = midY + pad * 0.5, p4w = W - midX - pad * 1.5, p4h = H - midY - pad * 1.5;
      drawLabel('TOP-K TOKEN LOGITS // SOFTMAX τ=0.35', p4x + 4 * dpr, p4y + 4 * dpr, '#9D174D', 8.5);
      const tokens = ['virtualize', 'memoize', 'profile', 'transform', 'strict', 'bounds', 'stream', 'atomic', 'batch', 'cache'];
      const bw = p4w / tokens.length;
      tokens.forEach((tok, i) => {
        const prob = Math.exp(-i * 0.28) * (0.82 + Math.sin(t * 2.4 + i) * 0.16);
        const bh = prob * (p4h - 32 * dpr);
        ctx.fillStyle = i < 3 ? '#9D174D' : '#4338CA';
        ctx.globalAlpha = 0.35 + prob * 0.65;
        ctx.fillRect(p4x + i * bw + 3 * dpr, p4y + p4h - 14 * dpr - bh, bw - 6 * dpr, bh);
        ctx.globalAlpha = 1;
        if (i % 2 === 0) {
          drawLabel(tok.slice(0, 4), p4x + i * bw + 3 * dpr, p4y + p4h - 11 * dpr, '#665360', 7.5);
        }
      });
    };

    const render = () => {
      if (visible) {
        const W = canvas.width;
        const H = canvas.height;
        ctx.clearRect(0, 0, W, H);
        t += 0.016;

        if (projectId === 'foxback') drawFoxback(W, H);
        else if (projectId === 'lynxpace') drawLynxpace(W, H);
        else if (projectId === 'ghostcheck') drawGhostcheck(W, H);
        else drawVocabAI(W, H);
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

  return (
    <div className={`viral-graphs viral-graphs--${projectId}`}>
      <canvas ref={canvasRef} className="viral-graphs__canvas" aria-label={`${projectId} advanced live telemetry graphs`} />
    </div>
  );
}
