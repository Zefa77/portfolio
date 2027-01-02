import { useEffect, useRef, useState } from 'react';
import { Gauge, Layers, Radio } from 'lucide-react';
import { sound } from '../../lib/sound';

type WorkloadKey = 'refactor' | 'tests' | 'spike';
type ModelTier = 'lite' | 'flash' | 'pro';

const WORKLOADS: Record<
  WorkloadKey,
  {
    label: string;
    phase: string;
    remainingSteps: number;
    remainingTokens: string;
    etaSec: number;
    bandLow: number;
    bandHigh: number;
    cost: string;
    progress: number;
    alert?: string;
  }
> = {
  refactor: {
    label: 'Auth Refactor',
    phase: 'Editing 6 modules',
    remainingSteps: 11,
    remainingTokens: '14.8k',
    etaSec: 84,
    bandLow: 66,
    bandHigh: 105,
    cost: '$0.07',
    progress: 0.62,
  },
  tests: {
    label: 'Vitest Suite',
    phase: 'Running assertions',
    remainingSteps: 4,
    remainingTokens: '5.1k',
    etaSec: 29,
    bandLow: 22,
    bandHigh: 37,
    cost: '$0.02',
    progress: 0.84,
  },
  spike: {
    label: 'Scope Spike',
    phase: 'New migration added',
    remainingSteps: 23,
    remainingTokens: '38.4k',
    etaSec: 196,
    bandLow: 158,
    bandHigh: 248,
    cost: '$0.19',
    progress: 0.31,
    alert: 'Scope expanded +140% mid-flight',
  },
};

const TIERS: Record<
  ModelTier,
  { label: string; arch: string; mae: string; speedMult: number; costMult: string }
> = {
  lite: {
    label: 'lite',
    arch: 'CPU XGBoost + BGE-small',
    mae: '27.1s MAE',
    speedMult: 1,
    costMult: '1x',
  },
  flash: {
    label: 'flash',
    arch: 'RWKV-7 0.4B local',
    mae: '24.4s MAE',
    speedMult: 0.96,
    costMult: '4x',
  },
  pro: {
    label: 'pro',
    arch: 'RWKV-7 1.5B local',
    mae: '23.0s MAE',
    speedMult: 0.92,
    costMult: '11x',
  },
};

function formatEta(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}m ${s.toString().padStart(2, '0')}s` : `${s}s`;
}

export function LynxpaceDemo() {
  const [workload, setWorkload] = useState<WorkloadKey>('refactor');
  const [tier, setTier] = useState<ModelTier>('pro');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(WORKLOADS.refactor.progress);

  const w = WORKLOADS[workload];
  const t = TIERS[tier];
  progressRef.current = w.progress;

  const adjustedEta = Math.round(w.etaSec * t.speedMult);
  const adjustedLow = Math.round(w.bandLow * t.speedMult);
  const adjustedHigh = Math.round(w.bandHigh * t.speedMult);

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

    let angle = 0;
    let currentP = progressRef.current;
    let rafId = 0;

    const draw = () => {
      const cw = canvas.width;
      const ch = canvas.height;
      const cx = cw * 0.5;
      const cy = ch * 0.52;
      const maxR = Math.min(cw, ch) * 0.4;

      ctx.clearRect(0, 0, cw, ch);
      currentP += (progressRef.current - currentP) * 0.08;
      angle += 0.025;

      // Concentric radar ticks
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 1 * dpr;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (maxR * i) / 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crosshairs
      ctx.beginPath();
      ctx.moveTo(cx - maxR - 8 * dpr, cy);
      ctx.lineTo(cx + maxR + 8 * dpr, cy);
      ctx.moveTo(cx, cy - maxR - 8 * dpr);
      ctx.lineTo(cx, cy + maxR + 8 * dpr);
      ctx.stroke();

      // Rotating sonar sweep wedge
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(0, 0, maxR, 0);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.02)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0.36)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, -0.35, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Glowing progress arc
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3.5 * dpr;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, maxR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * currentP);
      ctx.stroke();

      // Tip beacon
      const tipA = -Math.PI / 2 + Math.PI * 2 * currentP;
      ctx.fillStyle = '#F0F9FF';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(tipA) * maxR, cy + Math.sin(tipA) * maxR, 3.5 * dpr, 0, Math.PI * 2);
      ctx.fill();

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
    <div className="demo-card demo-lynxpace">
      <div className="demo-bar">
        <div className="demo-bar__left">
          <Radio size={13} className="lynx-pulse-icon" />
          <span className="demo-mono">lynxhorizon-1 · {t.arch}</span>
        </div>
        <span className="lynx-mae tabular">{t.mae}</span>
      </div>

      <div className="demo-controls" role="group" aria-label="Select agent workload">
        {(['refactor', 'tests', 'spike'] as WorkloadKey[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`demo-chip demo-chip--arctic pressable ${
              workload === key ? 'demo-chip--active-arctic' : ''
            }`}
            onClick={() => {
              sound.playTick(600);
              setWorkload(key);
            }}
          >
            {WORKLOADS[key].label}
          </button>
        ))}
      </div>

      {/* Avionics HUD + live 60fps Radar */}
      <div className="lynx-hud">
        <div className="lynx-radar-box">
          <canvas ref={canvasRef} className="lynx-radar-canvas" aria-hidden="true" />
          <div className="lynx-radar-center tabular">{Math.round(w.progress * 100)}%</div>
        </div>

        <div className="lynx-eta-col">
          <span className="lynx-label">PREDICTED FINISH</span>
          <div className="lynx-eta-value tabular">{formatEta(adjustedEta)}</div>
          <div className="lynx-band tabular">
            [{formatEta(adjustedLow)} – {formatEta(adjustedHigh)}]
          </div>
          <div className="lynx-mini-stats tabular">
            <span>{w.remainingSteps} tools</span>
            <span>{w.remainingTokens} tok</span>
            <span>{w.cost}</span>
          </div>
        </div>
      </div>

      {w.alert && <div className="lynx-alert">{w.alert}</div>}

      <div className="lynx-tiers">
        <div className="lynx-tiers__head">
          <Layers size={12} />
          <span>Local checkpoint</span>
          <Gauge size={12} style={{ marginLeft: 'auto' }} />
          <span className="tabular">Compute {t.costMult}</span>
        </div>
        <div className="lynx-tiers__row">
          {(['lite', 'flash', 'pro'] as ModelTier[]).map((m) => (
            <button
              key={m}
              type="button"
              className={`lynx-tier-btn pressable ${
                tier === m ? 'lynx-tier-btn--active' : ''
              }`}
              onClick={() => {
                sound.playTick(720);
                setTier(m);
              }}
            >
              <strong>{TIERS[m].label}</strong>
              <span className="tabular">{TIERS[m].mae}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
