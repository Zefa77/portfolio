import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, ShieldAlert, Zap } from 'lucide-react';
import { sound } from '../../lib/sound';

type FaultMode = 'healthy' | 'retry' | 'spike' | 'delete';

interface FaultPreset {
  id: FaultMode;
  label: string;
  agent: string;
  status: string;
  severity: 'ok' | 'warn' | 'crit';
  tokensPerMin: string;
  riskScore: number;
  waveAmp: number;
  waveColor: string;
  logs: Array<{ ts: string; tag: string; msg: string; level: 'ok' | 'warn' | 'crit' }>;
  rescue: string;
}

const PRESETS: Record<FaultMode, FaultPreset> = {
  healthy: {
    id: 'healthy',
    label: 'Healthy',
    agent: 'Claude Code',
    status: 'NOMINAL',
    severity: 'ok',
    tokensPerMin: '4.2k / min',
    riskScore: 8,
    waveAmp: 0.22,
    waveColor: '#22C55E',
    logs: [
      { ts: '09:14:02', tag: 'WATCH', msg: 'Tail ~/.claude/projects/zefa77.jsonl (read-only)', level: 'ok' },
      { ts: '09:14:06', tag: 'TOOL', msg: 'edit_file src/parser.ts (+14 -3)', level: 'ok' },
      { ts: '09:14:11', tag: 'TEST', msg: 'vitest run -> 62 passed (0 failed)', level: 'ok' },
      { ts: '09:14:15', tag: 'SCRUB', msg: '0 leaked tokens · 0 destructive ops', level: 'ok' },
    ],
    rescue: 'Session healthy. No intervention needed.',
  },
  retry: {
    id: 'retry',
    label: 'Retry Loop',
    agent: 'Codex CLI',
    status: 'LOOP DETECTED',
    severity: 'warn',
    tokensPerMin: '18.9k / min',
    riskScore: 76,
    waveAmp: 0.68,
    waveColor: '#FF9F0A',
    logs: [
      { ts: '09:15:01', tag: 'TOOL', msg: 'run_command npm test -> FAIL (TS2345)', level: 'warn' },
      { ts: '09:15:09', tag: 'TOOL', msg: 'edit_file src/schema.ts (reverted same hunk)', level: 'warn' },
      { ts: '09:15:18', tag: 'ALERT', msg: '4x identical edit/fail cycle in 24s', level: 'crit' },
      { ts: '09:15:19', tag: 'FOXBACK', msg: 'Suggested pause + clean handoff prompt ready', level: 'warn' },
    ],
    rescue:
      'Stop editing src/schema.ts. Summarize the TS2345 type mismatch from the last test output, inspect types.ts first, then propose one minimal fix.',
  },
  spike: {
    id: 'spike',
    label: 'Token Spike',
    agent: 'Cursor',
    status: 'CONTEXT THRASH',
    severity: 'warn',
    tokensPerMin: '64.3k / min',
    riskScore: 84,
    waveAmp: 0.85,
    waveColor: '#FF9F0A',
    logs: [
      { ts: '09:16:04', tag: 'READ', msg: 'Loaded package-lock.json (142k chars) into context', level: 'warn' },
      { ts: '09:16:08', tag: 'SPIKE', msg: '3.8x rolling baseline burn (+58k input tokens)', level: 'crit' },
      { ts: '09:16:10', tag: 'SCRUB', msg: 'Masked 1 AWS_SECRET pattern in terminal output', level: 'ok' },
      { ts: '09:16:11', tag: 'FOXBACK', msg: 'Recommend compacting thread before next turn', level: 'warn' },
    ],
    rescue:
      'Drop lockfiles from context, keep only src/auth.ts and test output, and continue with a fresh compacted summary.',
  },
  delete: {
    id: 'delete',
    label: 'Mass Delete',
    agent: 'Gemini CLI',
    status: 'RISKY EDIT',
    severity: 'crit',
    tokensPerMin: '11.4k / min',
    riskScore: 96,
    waveAmp: 0.96,
    waveColor: '#FF3B30',
    logs: [
      { ts: '09:17:02', tag: 'DIFF', msg: 'Staged deletion of 14 files in src/legacy/', level: 'crit' },
      { ts: '09:17:03', tag: 'ALERT', msg: 'Mass deletion threshold (>10 files) breached', level: 'crit' },
      { ts: '09:17:04', tag: 'GUARD', msg: 'Flagged git snapshot checkpoint before apply', level: 'warn' },
      { ts: '09:17:05', tag: 'FOXBACK', msg: 'Rescue prompt generated — review diff first', level: 'crit' },
    ],
    rescue:
      'Halt file deletions immediately. Run git status, list all 14 files scheduled for removal, and wait for explicit approval per directory.',
  },
};

export function FoxbackDemo() {
  const [mode, setMode] = useState<FaultMode>('healthy');
  const [showRescue, setShowRescue] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<FaultMode>('healthy');

  const active = PRESETS[mode];
  modeRef.current = mode;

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

    let phase = 0;
    let rafId = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const spec = PRESETS[modeRef.current];
      ctx.clearRect(0, 0, w, h);

      // Subtle oscilloscope grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 28 * dpr) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      // Animated live telemetry waveform
      phase += spec.severity === 'ok' ? 0.05 : 0.14;
      ctx.strokeStyle = spec.waveColor;
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();

      const steps = 90;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * w;
        const envelope = Math.sin(t * Math.PI);
        const harmonic =
          Math.sin(t * 18 + phase) * 0.6 +
          Math.sin(t * 42 - phase * 1.7) * 0.3 +
          (spec.severity !== 'ok' ? Math.sin(t * 76 + phase * 3) * 0.35 : 0);
        const y = h / 2 + harmonic * (h * 0.38) * spec.waveAmp * envelope;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Soft glow fill under trace
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, `${spec.waveColor}33`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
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

  const handleSelect = (next: FaultMode) => {
    setMode(next);
    setShowRescue(false);
    if (next === 'healthy') {
      sound.playTick(680);
    } else {
      sound.playAlert();
    }
  };

  return (
    <div className="demo-card demo-foxback">
      <div className="demo-bar">
        <div className="demo-bar__left">
          <span className={`status-dot status-dot--${active.severity}`} />
          <span className="demo-mono">foxback · {active.agent}</span>
        </div>
        <span className={`fox-pill fox-pill--${active.severity}`}>
          {active.severity === 'ok' ? (
            <CheckCircle2 size={11} />
          ) : active.severity === 'warn' ? (
            <AlertTriangle size={11} />
          ) : (
            <ShieldAlert size={11} />
          )}
          {active.status}
        </span>
      </div>

      {/* Live 60fps Oscilloscope */}
      <div className="fox-scope">
        <canvas ref={canvasRef} className="fox-scope__canvas" aria-hidden="true" />
        <div className="fox-scope__overlay tabular">
          <span>{active.tokensPerMin}</span>
          <span>SMOKE {active.riskScore}%</span>
        </div>
      </div>

      <div className="demo-controls" role="group" aria-label="Simulate agent fault">
        {(['healthy', 'retry', 'spike', 'delete'] as FaultMode[]).map((id) => (
          <button
            key={id}
            type="button"
            className={`demo-chip pressable ${mode === id ? 'demo-chip--active' : ''}`}
            onClick={() => handleSelect(id)}
          >
            {PRESETS[id].label}
          </button>
        ))}
      </div>

      <div className="fox-log" role="log" aria-live="polite">
        {active.logs.map((entry, idx) => (
          <div key={`${mode}-${idx}`} className={`fox-log__row fox-log__row--${entry.level}`}>
            <span className="fox-log__ts tabular">{entry.ts}</span>
            <span className="fox-log__tag">{entry.tag}</span>
            <span className="fox-log__msg">{entry.msg}</span>
          </div>
        ))}
      </div>

      <div className="fox-footer">
        <button
          type="button"
          className="fox-rescue-btn pressable"
          onClick={() => {
            sound.playTick(760);
            setShowRescue((v) => !v);
          }}
        >
          <Zap size={12} strokeWidth={2.3} />
          <span>{showRescue ? 'Hide rescue prompt' : 'Generate rescue handoff'}</span>
        </button>

        {mode !== 'healthy' && (
          <button
            type="button"
            className="fox-reset-btn pressable"
            onClick={() => handleSelect('healthy')}
            aria-label="Reset to healthy session"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        )}
      </div>

      {showRescue && (
        <div className="fox-rescue-box">
          <span className="fox-rescue-box__title">ONE-KEY RESCUE HANDOFF</span>
          <p className="fox-rescue-box__text">{active.rescue}</p>
        </div>
      )}
    </div>
  );
}
