import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { sound } from '../../lib/sound';

interface PromptSample {
  id: string;
  label: string;
  raw: string;
  sharpened: string;
  beforeScore: number;
  afterScore: number;
  tokensSaved: string;
}

const SAMPLES: PromptSample[] = [
  {
    id: 'bug',
    label: 'Fix slow app',
    raw: 'make my react table faster it lags when i scroll',
    sharpened:
      'Profile the React list render path, virtualize rows above 50 items, memoize cell comparators, and replace layout-triggering hover transitions with GPU transforms.',
    beforeScore: 31,
    afterScore: 94,
    tokensSaved: '+63 clarity',
  },
  {
    id: 'cli',
    label: 'Build CLI',
    raw: 'write a node cli to watch logs and tell me errors',
    sharpened:
      'Create a read-only Node.js 22+ CLI using fs.watch and streaming JSONL parsing that flags retry loops and token spikes without modifying target sessions.',
    beforeScore: 38,
    afterScore: 96,
    tokensSaved: '+58 clarity',
  },
  {
    id: 'design',
    label: 'Portfolio motion',
    raw: 'add cool animations to my site so it feels smooth',
    sharpened:
      'Use custom cubic-bezier(0.23, 1, 0.32, 1) transitions on transform and clip-path under 300ms, gate hover states by pointer capability, and respect prefers-reduced-motion.',
    beforeScore: 29,
    afterScore: 95,
    tokensSaved: '+66 clarity',
  },
];

export function VocabAiDemo() {
  const [selected, setSelected] = useState<PromptSample>(SAMPLES[0]);
  const [pulse, setPulse] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulseRef = useRef(0);
  const cursorRef = useRef({ x: 0.5, y: 0.5, active: false });

  useEffect(() => {
    pulseRef.current = 1;
  }, [pulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();

    const particles = Array.from({ length: 160 }, (_, i) => ({
      angle: (i / 160) * Math.PI * 2 * 5,
      radius: 10 + (i / 160) * 92,
      speed: 0.007 + (i % 9) * 0.0022,
      size: 1.3 + (i % 3) * 0.75,
      indigo: i % 3 === 0,
    }));

    let rafId = 0;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w * (cursorRef.current.active ? 0.5 + (cursorRef.current.x - 0.5) * 0.16 : 0.5);
      const cy = h * (cursorRef.current.active ? 0.5 + (cursorRef.current.y - 0.5) * 0.16 : 0.5);

      ctx.clearRect(0, 0, w, h);

      pulseRef.current *= 0.93;
      const boost = 1 + pulseRef.current * 6.5;

      // Precision orbital rings
      ctx.strokeStyle = 'rgba(157, 23, 77, 0.14)';
      ctx.lineWidth = 1 * dpr;
      for (let r = 22; r <= 90; r += 22) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * dpr, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const p of particles) {
        if (!prefersReduced) {
          p.angle += p.speed * boost;
        }
        const dynamicR = Math.max(6, p.radius - pulseRef.current * 24) * dpr;
        const x = cx + Math.cos(p.angle) * dynamicR;
        const y = cy + Math.sin(p.angle) * dynamicR * 0.68;

        ctx.fillStyle = p.indigo ? '#4338CA' : '#9D174D';
        ctx.globalAlpha = 0.35 + (1 - p.radius / 105) * 0.6;
        ctx.beginPath();
        ctx.arc(x, y, p.size * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="demo-card demo-vocab">
      <div className="demo-bar">
        <div className="demo-bar__left">
          <Sparkles size={13} style={{ color: '#9D174D' }} />
          <span className="demo-mono">vocab-0.8b · Neural Vortex (160 particles)</span>
        </div>
        <span className="vocab-delta tabular">{selected.tokensSaved}</span>
      </div>

      <div
        className="vocab-vortex-wrap"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          cursorRef.current = {
            x: (e.clientX - rect.left) / rect.width,
            y: (e.clientY - rect.top) / rect.height,
            active: true,
          };
        }}
        onPointerLeave={() => {
          cursorRef.current.active = false;
        }}
      >
        <canvas ref={canvasRef} className="vocab-canvas" aria-hidden="true" />
        <div className="vocab-score-pill tabular">
          <span>Specificity</span>
          <strong>
            {selected.beforeScore} → {selected.afterScore}
          </strong>
        </div>
      </div>

      <div className="demo-controls" role="group" aria-label="Choose vague prompt">
        {SAMPLES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`demo-chip demo-chip--vocab pressable ${
              selected.id === s.id ? 'demo-chip--active-vocab' : ''
            }`}
            onClick={() => {
              sound.playTick(760);
              setSelected(s);
              setPulse((p) => p + 1);
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="vocab-compare">
        <div className="vocab-box vocab-box--raw">
          <span className="vocab-box__label">RAW INPUT</span>
          <p>{selected.raw}</p>
        </div>
        <div className="vocab-box vocab-box--sharp">
          <span className="vocab-box__label">SHARPENED BY 0.8B</span>
          <p>{selected.sharpened}</p>
        </div>
      </div>
    </div>
  );
}
