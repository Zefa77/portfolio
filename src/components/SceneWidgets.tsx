import { useEffect, useState } from 'react';

/* ─── 1. FOXBACK: Live Meltdown Detector & Secret Scrubber ─── */
const FOXBACK_SCENARIOS = {
  retry: {
    label: 'Retry Loop',
    sig: 'ERR_MODULE_NOT_FOUND :: src/auth.ts',
    steps: [
      'step 14: vitest run -> FAIL (sig #8a2c)',
      'step 15: edit src/auth.ts -> vitest FAIL (sig #8a2c)',
      'step 16: identical failure 3x · $0.42 burned',
    ],
    rescue:
      'STOP retrying src/auth.ts. Check tsconfig paths first. Key [REDACTED] scrubbed.',
  },
  thinking: {
    label: 'Thinking Spiral',
    sig: 'Jaccard 0.71 >= 0.58 · 6-gram loop',
    steps: [
      'step 08: "Wait, let me re-verify the lockfile..."',
      'step 09: "Actually let me re-verify the lockfile..."',
      'step 10: cross-turn Jaccard 0.71 -> THINKING SPIRAL',
    ],
    rescue:
      'Break reasoning loop. Pick option A, write minimal patch, run npm test once.',
  },
  risky: {
    label: 'Risky Shortcut',
    sig: 'git reset --hard + test skip detected',
    steps: [
      'step 21: agent proposes --no-verify commit',
      'step 22: mass deletion flagged (14 files)',
      'step 23: RED MELTDOWN -> OS alert + undo command ready',
    ],
    rescue:
      'Blocked destructive step. Run: git checkout -- src/ && keep full test suite.',
  },
} as const;

type FoxbackKey = keyof typeof FOXBACK_SCENARIOS;

export function FoxbackWidget() {
  const [scenario, setScenario] = useState<FoxbackKey>('retry');
  const [stepCount, setStepCount] = useState(2);
  const [rescued, setRescued] = useState(false);

  const cur = FOXBACK_SCENARIOS[scenario];
  const severity = stepCount >= 3 ? 'danger' : stepCount === 2 ? 'warn' : 'ok';
  const statusLabel =
    severity === 'danger'
      ? 'RED MELTDOWN'
      : severity === 'warn'
        ? 'YELLOW WARN'
        : 'NOMINAL';

  return (
    <div className="mini-console" aria-label="Foxback meltdown detector simulator">
      <div className="mini-console__top">
        <span className="mini-console__status">
          <span
            className={`mini-console__dot ${
              severity === 'danger'
                ? 'mini-console__dot--danger'
                : severity === 'warn'
                  ? 'mini-console__dot--warn'
                  : ''
            }`}
          />
          {statusLabel}
        </span>
        <span>{cur.sig}</span>
      </div>

      <div className="mini-console__tabs">
        {(Object.keys(FOXBACK_SCENARIOS) as FoxbackKey[]).map((k) => (
          <button
            key={k}
            type="button"
            className={`mini-btn ${scenario === k ? 'mini-btn--active' : ''}`}
            onClick={() => {
              setScenario(k);
              setStepCount(2);
              setRescued(false);
            }}
          >
            {FOXBACK_SCENARIOS[k].label}
          </button>
        ))}
      </div>

      <div className="mini-console__readout">
        {cur.steps.slice(0, stepCount).map((line, i) => (
          <div
            key={line}
            className={
              i === 2 ? 'mini-console__danger' : i === 1 ? 'mini-console__warn' : ''
            }
          >
            {line}
          </div>
        ))}
        {rescued && (
          <div className="mini-console__accent" style={{ marginTop: 6 }}>
            [r] {cur.rescue}
          </div>
        )}
      </div>

      <div className="mini-console__tabs" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className="mini-btn"
          onClick={() => {
            setStepCount((s) => (s >= 3 ? 1 : s + 1));
            setRescued(false);
          }}
        >
          {stepCount >= 3 ? 'Reset Stream' : `Inject Step (${stepCount}/3)`}
        </button>
        <button
          type="button"
          className="mini-btn mini-btn--primary"
          onClick={() => setRescued(true)}
        >
          Generate [r] Rescue
        </button>
      </div>
    </div>
  );
}

/* ─── 2. LYNXPACE: Work-First ETA Speedometer ─── */
export function LynxpaceWidget() {
  const [remTokens, setRemTokens] = useState(2800);
  const [tokPerSec, setTokPerSec] = useState(52);
  const [remSteps, setRemSteps] = useState(6);
  const [spikeSec, setSpikeSec] = useState(0);

  const etaSec = Math.round(remTokens / tokPerSec + remSteps * 4.5 + spikeSec);
  const p20 = Math.max(8, Math.round(etaSec * 0.78));
  const p80 = Math.round(etaSec * 1.24);
  const estCost = ((remTokens / 1000) * 0.015).toFixed(3);

  return (
    <div className="mini-console" aria-label="Lynxpace live ETA formula calculator">
      <div className="mini-console__top">
        <span className="mini-console__status">
          <span className="mini-console__dot" />
          ETA {etaSec}s [{p20}s–{p80}s]
        </span>
        <span className="mini-console__accent">
          ~${estCost} {spikeSec > 0 ? `(+${spikeSec}s spike)` : '· lite CPU'}
        </span>
      </div>

      <label className="mini-slider-row">
        <span>Rem tokens</span>
        <input
          type="range"
          min={600}
          max={8000}
          step={200}
          value={remTokens}
          onChange={(e) => setRemTokens(Number(e.target.value))}
        />
        <span>{remTokens}</span>
      </label>

      <label className="mini-slider-row">
        <span>Live tok/s</span>
        <input
          type="range"
          min={20}
          max={90}
          step={2}
          value={tokPerSec}
          onChange={(e) => setTokPerSec(Number(e.target.value))}
        />
        <span>{tokPerSec}/s</span>
      </label>

      <label className="mini-slider-row">
        <span>Tool steps</span>
        <input
          type="range"
          min={1}
          max={14}
          step={1}
          value={remSteps}
          onChange={(e) => setRemSteps(Number(e.target.value))}
        />
        <span>{remSteps}</span>
      </label>

      <div className="mini-bar" aria-hidden="true">
        <span style={{ width: '24%', background: '#38F2E6' }} />
        <span style={{ width: '28%', background: '#6FA8FF' }} />
        <span style={{ width: '32%', background: '#A9BFFF' }} />
        <span style={{ width: '16%', background: '#FFD166' }} />
      </div>

      <div className="mini-console__tabs" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className={`mini-btn ${spikeSec > 0 ? 'mini-btn--active' : ''}`}
          onClick={() => setSpikeSec((v) => (v > 0 ? 0 : 24))}
        >
          {spikeSec > 0 ? 'Clear Scope Spike' : 'Trigger Scope Spike (+24s)'}
        </button>
      </div>
    </div>
  );
}

/* ─── 3. COZY TWILIGHT GLOBE: Logarithmic Altitude & Float64 ENU Scrubber ─── */
const GLOBE_STOPS = [
  { alt: '16,000 km', frame: 'Spherical Globe (Natural Earth 50m)', tier: 'Tier 0 · 133 Cities', pitch: '0°' },
  { alt: '480 km', frame: 'Spherical Globe + Fresnel Atmosphere', tier: 'Tier 1 · 300K -> 100K', pitch: '4°' },
  { alt: '42 km', frame: 'Float64 ENU Handoff (<80 km)', tier: 'Tier 4 · 5K -> 2K Split', pitch: '18°' },
  { alt: '1.8 km', frame: 'Local ENU (1 unit = 1 m, 0 jitter)', tier: 'Tier 7 · 350 -> 50 Lots', pitch: '34°' },
  { alt: '5 m', frame: 'Procedural Neighborhood Doorstep', tier: 'Tier 8 · Individual Home', pitch: '40°' },
] as const;

export function GlobeWidget() {
  const [idx, setIdx] = useState(2);
  const stop = GLOBE_STOPS[idx]!;

  return (
    <div className="mini-console" aria-label="Cozy Twilight Globe altitude and ENU frame scrubber">
      <div className="mini-console__top">
        <span className="mini-console__status">
          <span className="mini-console__dot" />
          ALTITUDE {stop.alt}
        </span>
        <span className="mini-console__accent">PITCH {stop.pitch}</span>
      </div>

      <label className="mini-slider-row">
        <span>Log zoom</span>
        <input
          type="range"
          min={0}
          max={GLOBE_STOPS.length - 1}
          step={1}
          value={idx}
          onChange={(e) => setIdx(Number(e.target.value))}
        />
        <span>{stop.alt}</span>
      </label>

      <div className="mini-console__readout" style={{ marginBottom: 0 }}>
        <div>
          Frame: <strong className="mini-console__accent">{stop.frame}</strong>
        </div>
        <div>
          Spatial LOD: <strong>{stop.tier}</strong> · 0 external map tiles
        </div>
      </div>
    </div>
  );
}

/* ─── 4. GHOSTCHECK: Live 550-Site NDJSON Stream Simulator ─── */
const TOTAL_CELLS = 28;
const FOUND_INDEXES = new Set([1, 4, 7, 11, 16, 19, 24]);

export function GhostcheckWidget() {
  const [handle, setHandle] = useState('@gretzky_demo');
  const [progress, setProgress] = useState(TOTAL_CELLS);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (!scanning) return;
    if (progress >= TOTAL_CELLS) {
      setScanning(false);
      return;
    }
    const id = window.setTimeout(() => {
      setProgress((p) => Math.min(TOTAL_CELLS, p + 4));
    }, 95);
    return () => window.clearTimeout(id);
  }, [scanning, progress]);

  const startScan = (nextHandle: string) => {
    setHandle(nextHandle);
    setProgress(0);
    setScanning(true);
  };

  const scannedSites = Math.round((progress / TOTAL_CELLS) * 550);
  const confirmed = Array.from(FOUND_INDEXES).filter((i) => i < progress).length;

  return (
    <div className="mini-console" aria-label="Ghostcheck 550-site NDJSON scan simulator">
      <div className="mini-console__top">
        <span className="mini-console__status">
          <span className={`mini-console__dot ${scanning ? 'mini-console__dot--warn' : ''}`} />
          127.0.0.1:4177 · 0 DB rows
        </span>
        <span className="mini-console__accent">
          {scannedSites}/550 · {confirmed} hits
        </span>
      </div>

      <div className="mini-dot-grid" aria-hidden="true">
        {Array.from({ length: TOTAL_CELLS }).map((_, i) => {
          const state =
            i < progress
              ? FOUND_INDEXES.has(i)
                ? 'found'
                : 'missing'
              : scanning && i < progress + 4
                ? 'scanning'
                : 'idle';
          return <span key={i} className="mini-dot-cell" data-state={state} />;
        })}
      </div>

      <div className="mini-console__readout">
        Target <strong>{handle}</strong> · NDJSON batch=6 · 5 workers ·{' '}
        <span className="mini-console__accent">GitHub, DEV, HN, Keybase verified</span>
      </div>

      <div className="mini-console__tabs" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className={`mini-btn ${handle === '@gretzky_demo' ? 'mini-btn--active' : ''}`}
          onClick={() => startScan('@gretzky_demo')}
        >
          Scan @gretzky_demo
        </button>
        <button
          type="button"
          className={`mini-btn ${handle === 'audit@example.dev' ? 'mini-btn--active' : ''}`}
          onClick={() => startScan('audit@example.dev')}
        >
          Audit Email + MX
        </button>
      </div>
    </div>
  );
}

/* ─── 5. VOCAB AI: Live Prompt Sharpener & Protected-Token Diff ─── */
const VOCAB_MODES = {
  Technical: {
    raw: 'fix the auth bug in `auth.ts` calling https://api.example.com/v2 asap',
    out: 'Diagnose and patch token refresh failures in',
    tail: 'preserving typed error handling and retry backoff.',
    token1: 'auth.ts',
    token2: 'https://api.example.com/v2',
  },
  Concise: {
    raw: 'make `C:\\app\\worker.py` faster and stop leaking memory maybe',
    out: 'Profile and eliminate memory leaks in',
    tail: 'with bounded batch queues and zero behavior change.',
    token1: 'C:\\app\\worker.py',
    token2: 'Q4_K_M 509.9 MiB',
  },
  Spec: {
    raw: 'build a dark chart for `metrics.json` without heavy libs',
    out: 'Implement a zero-dependency SVG time-series view reading',
    tail: 'with keyboard focus states and reduced-motion support.',
    token1: 'metrics.json',
    token2: '0 external deps',
  },
} as const;

type VocabModeKey = keyof typeof VOCAB_MODES;

export function VocabWidget() {
  const [mode, setMode] = useState<VocabModeKey>('Technical');
  const cur = VOCAB_MODES[mode];

  return (
    <div className="mini-console" aria-label="Vocab AI protected-token prompt sharpener">
      <div className="mini-console__top">
        <span className="mini-console__status">
          <span className="mini-console__dot" />
          Qwen3.5-0.8B LoRA · 509.9 MiB
        </span>
        <span className="mini-console__accent">100% token lock · -55.1% PPL</span>
      </div>

      <div className="mini-console__tabs">
        {(Object.keys(VOCAB_MODES) as VocabModeKey[]).map((m) => (
          <button
            key={m}
            type="button"
            className={`mini-btn ${mode === m ? 'mini-btn--active' : ''}`}
            onClick={() => setMode(m)}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="mini-console__readout" style={{ marginBottom: 0 }}>
        <div style={{ opacity: 0.72, marginBottom: 6 }}>Input: {cur.raw}</div>
        <div>
          Output: <strong>{cur.out}</strong>{' '}
          <span className="token-pill">{cur.token1}</span>{' '}
          <span className="token-pill">{cur.token2}</span> {cur.tail}
        </div>
      </div>
    </div>
  );
}

export function ProjectSceneWidget({ slug }: { slug: string }) {
  switch (slug) {
    case 'foxback':
      return <FoxbackWidget />;
    case 'lynxpace':
      return <LynxpaceWidget />;
    case 'cozy-twilight-globe':
      return <GlobeWidget />;
    case 'ghostcheck':
      return <GhostcheckWidget />;
    case 'vocab-ai':
      return <VocabWidget />;
    default:
      return null;
  }
}
