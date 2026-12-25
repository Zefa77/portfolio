import { useEffect, useRef, useState, type RefObject } from 'react';

/* ─── Shared Visibility, Reduced-Motion & Interaction-Aware Auto-Play Hook ─── */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function useSceneAutoPlay(
  containerRef: RefObject<HTMLDivElement | null>,
  manualPauseUntil: number,
  hoveredOrFocused: boolean,
  forcePlay = false,
): { isPlaying: boolean; isPausedByUser: boolean; reducedMotion: boolean } {
  const reducedMotion = usePrefersReducedMotion();
  const [sceneVisible, setSceneVisible] = useState(true);
  const [docVisible, setDocVisible] = useState(() =>
    typeof document !== 'undefined' ? !document.hidden : true,
  );
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const onVis = () => setDocVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const sceneEl = el.closest<HTMLElement>('.stage-scene');
    if (sceneEl) {
      const sync = () => setSceneVisible(sceneEl.dataset.active === 'true');
      sync();
      const mo = new MutationObserver(sync);
      mo.observe(sceneEl, { attributes: true, attributeFilter: ['data-active'] });
      return () => mo.disconnect();
    }

    const io = new IntersectionObserver(
      (entries) => {
        setSceneVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [containerRef]);

  useEffect(() => {
    const remaining = manualPauseUntil - Date.now();
    if (remaining <= 0) return;
    const id = window.setTimeout(() => setNowTick(Date.now()), remaining + 40);
    return () => window.clearTimeout(id);
  }, [manualPauseUntil]);

  const inManualPause = manualPauseUntil > nowTick;
  const isPausedByUser = !forcePlay && (hoveredOrFocused || inManualPause);
  const isPlaying =
    !reducedMotion && sceneVisible && docVisible && (forcePlay || !isPausedByUser);

  return { isPlaying, isPausedByUser, reducedMotion };
}

/* ─── 1. FOXBACK: Auto-Playing Meltdown Detector & Secret Scrubber ─── */
const FOXBACK_ORDER = ['retry', 'thinking', 'risky'] as const;

const FOXBACK_SCENARIOS = {
  retry: {
    label: 'Retry Loop',
    sig: 'ERR_MODULE_NOT_FOUND · src/auth.ts',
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
    sig: 'git reset --hard + test skip',
    steps: [
      'step 21: agent proposes --no-verify commit',
      'step 22: mass deletion flagged (14 files)',
      'step 23: RED MELTDOWN -> OS alert + undo command ready',
    ],
    rescue:
      'Blocked destructive step. Run: git checkout -- src/ && keep full test suite.',
  },
} as const;

type FoxbackKey = (typeof FOXBACK_ORDER)[number];

export function FoxbackWidget() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const reducedInit = usePrefersReducedMotion();

  const [scenario, setScenario] = useState<FoxbackKey>('retry');
  const [stepCount, setStepCount] = useState(() => (reducedInit ? 3 : 1));
  const [rescued, setRescued] = useState(() => reducedInit);
  const [hovered, setHovered] = useState(false);
  const [manualPauseUntil, setManualPauseUntil] = useState(0);
  const [replaying, setReplaying] = useState(false);

  const { isPlaying, isPausedByUser, reducedMotion } = useSceneAutoPlay(
    rootRef,
    manualPauseUntil,
    hovered,
    replaying,
  );

  useEffect(() => {
    if (reducedMotion) {
      setStepCount(3);
      setRescued(true);
      setReplaying(false);
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (!isPlaying) return;

    const delay =
      !rescued && stepCount < 3
        ? replaying
          ? 700
          : 1150
        : !rescued && stepCount >= 3
          ? replaying
            ? 800
            : 1250
          : 2800;

    const id = window.setTimeout(() => {
      if (stepCount < 3) {
        setStepCount((s) => s + 1);
      } else if (!rescued) {
        setRescued(true);
        if (replaying) {
          setReplaying(false);
        }
      } else {
        const nextIdx = (FOXBACK_ORDER.indexOf(scenario) + 1) % FOXBACK_ORDER.length;
        setScenario(FOXBACK_ORDER[nextIdx]!);
        setStepCount(1);
        setRescued(false);
      }
    }, delay);

    return () => window.clearTimeout(id);
  }, [isPlaying, scenario, stepCount, rescued, replaying]);

  const pauseBriefly = () => {
    setReplaying(false);
    setManualPauseUntil(Date.now() + 6500);
  };

  const cur = FOXBACK_SCENARIOS[scenario];
  const severity = stepCount >= 3 ? 'danger' : stepCount === 2 ? 'warn' : 'ok';
  const statusLabel =
    severity === 'danger'
      ? 'RED MELTDOWN'
      : severity === 'warn'
        ? 'YELLOW WARN'
        : 'NOMINAL';

  const cycleRatio = (stepCount + (rescued ? 1 : 0)) / 4;

  return (
    <div
      ref={rootRef}
      className="mini-console"
      data-project="foxback"
      aria-label="Foxback automatic meltdown detector simulation"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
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
        <div className="mini-console__right-meta">
          <span className="mini-console__meta">{cur.sig}</span>
          {!reducedMotion && (
            <span
              className="mini-console__state"
              data-paused={isPausedByUser ? 'true' : 'false'}
            >
              {isPausedByUser ? 'PAUSED' : 'LIVE'}
            </span>
          )}
        </div>
      </div>

      <div className="mini-console__tabs">
        {FOXBACK_ORDER.map((k) => (
          <button
            key={k}
            type="button"
            className={`mini-btn ${scenario === k ? 'mini-btn--active' : ''}`}
            onClick={() => {
              pauseBriefly();
              setScenario(k);
              setStepCount(3);
              setRescued(true);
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
          <div className="mini-console__accent" style={{ marginTop: 8 }}>
            [r] {cur.rescue}
          </div>
        )}
      </div>

      <div className="mini-console__actions">
        <button
          type="button"
          className="mini-btn"
          onClick={() => {
            setManualPauseUntil(0);
            setStepCount(1);
            setRescued(false);
            setReplaying(true);
          }}
        >
          Replay Stream
        </button>
        <button
          type="button"
          className="mini-btn mini-btn--primary"
          onClick={() => {
            pauseBriefly();
            setStepCount(3);
            setRescued(true);
          }}
        >
          [r] Scrubbed Rescue
        </button>
      </div>

      <div className="mini-progress" aria-hidden="true">
        <div
          className="mini-progress__fill"
          style={{ transform: `scaleX(${cycleRatio.toFixed(2)})` }}
        />
      </div>
    </div>
  );
}

/* ─── 2. LYNXPACE: Live 1 Hz Work-First ETA Speedometer + Scope Spike Loop ─── */
interface LynxTickState {
  tick: number;
  remTokens: number;
  tokPerSec: number;
  remSteps: number;
  spikeSec: number;
  deltaLabel: string;
}

const INITIAL_LYNX_STATE: LynxTickState = {
  tick: 0,
  remTokens: 3100,
  tokPerSec: 54,
  remSteps: 7,
  spikeSec: 0,
  deltaLabel: 'lite CPU · 1 Hz',
};

export function LynxpaceWidget() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<LynxTickState>(INITIAL_LYNX_STATE);
  const [hovered, setHovered] = useState(false);
  const [manualPauseUntil, setManualPauseUntil] = useState(0);

  const { isPlaying, isPausedByUser, reducedMotion } = useSceneAutoPlay(
    rootRef,
    manualPauseUntil,
    hovered,
  );

  useEffect(() => {
    if (!isPlaying) return;

    const id = window.setInterval(() => {
      setState((prev) => {
        const nextTick = (prev.tick + 1) % 16;

        if (nextTick === 0) {
          return INITIAL_LYNX_STATE;
        }

        if (nextTick === 5) {
          return {
            tick: nextTick,
            remTokens: Math.min(7200, prev.remTokens + 960),
            tokPerSec: 46,
            remSteps: Math.min(12, prev.remSteps + 2),
            spikeSec: 24,
            deltaLabel: '+24s scope spike',
          };
        }

        if (nextTick === 9) {
          return {
            tick: nextTick,
            remTokens: Math.max(600, prev.remTokens - 320),
            tokPerSec: 60,
            remSteps: Math.max(2, prev.remSteps - 1),
            spikeSec: 0,
            deltaLabel: '-18s recovered',
          };
        }

        const speedWave = [54, 56, 52, 58, 55, 46, 48, 52, 56, 60, 62, 58, 56, 54, 58, 54];
        const nextSpeed = speedWave[nextTick] ?? 54;
        const nextTokens = Math.max(600, prev.remTokens - 180);
        const nextSteps =
          nextTick % 2 === 0 ? Math.max(1, prev.remSteps - 1) : prev.remSteps;

        return {
          tick: nextTick,
          remTokens: nextTokens,
          tokPerSec: nextSpeed,
          remSteps: nextSteps,
          spikeSec: prev.spikeSec,
          deltaLabel: prev.spikeSec > 0 ? `+${prev.spikeSec}s scope spike` : 'lite CPU · 1 Hz',
        };
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [isPlaying]);

  const pauseBriefly = () => setManualPauseUntil(Date.now() + 7000);

  const etaSec = Math.round(
    state.remTokens / state.tokPerSec + state.remSteps * 4.5 + state.spikeSec,
  );
  const p20 = Math.max(8, Math.round(etaSec * 0.78));
  const p80 = Math.round(etaSec * 1.24);
  const estCost = ((state.remTokens / 1000) * 0.015).toFixed(3);

  const thinkingPct = state.spikeSec > 0 ? 32 : 20;
  const readingPct = state.spikeSec > 0 ? 28 : 24;
  const codingPct = 100 - thinkingPct - readingPct - 16;

  return (
    <div
      ref={rootRef}
      className="mini-console"
      data-project="lynxpace"
      aria-label="Lynxpace live 1 Hz ETA speedometer"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <div className="mini-console__top">
        <span className="mini-console__status">
          <span
            className={`mini-console__dot ${
              state.spikeSec > 0 ? 'mini-console__dot--warn' : ''
            }`}
          />
          ETA {etaSec}s [{p20}s–{p80}s]
        </span>
        <div className="mini-console__right-meta">
          <span className={state.spikeSec > 0 ? 'mini-console__danger' : 'mini-console__accent'}>
            ~${estCost} · {state.deltaLabel}
          </span>
          {!reducedMotion && (
            <span
              className="mini-console__state"
              data-paused={isPausedByUser ? 'true' : 'false'}
            >
              {isPausedByUser ? 'PAUSED' : 'LIVE'}
            </span>
          )}
        </div>
      </div>

      <label className="mini-slider-row">
        <span>Tokens</span>
        <input
          type="range"
          min={600}
          max={8000}
          step={200}
          value={state.remTokens}
          onChange={(e) => {
            pauseBriefly();
            const val = Number(e.target.value);
            setState((prev) => ({ ...prev, remTokens: val }));
          }}
        />
        <span>{state.remTokens}</span>
      </label>

      <label className="mini-slider-row">
        <span>Speed</span>
        <input
          type="range"
          min={20}
          max={90}
          step={2}
          value={state.tokPerSec}
          onChange={(e) => {
            pauseBriefly();
            const val = Number(e.target.value);
            setState((prev) => ({ ...prev, tokPerSec: val }));
          }}
        />
        <span>{state.tokPerSec}/s</span>
      </label>

      <label className="mini-slider-row">
        <span>Steps</span>
        <input
          type="range"
          min={1}
          max={14}
          step={1}
          value={state.remSteps}
          onChange={(e) => {
            pauseBriefly();
            const val = Number(e.target.value);
            setState((prev) => ({ ...prev, remSteps: val }));
          }}
        />
        <span>{state.remSteps}</span>
      </label>

      <div className="mini-bar" aria-hidden="true">
        <span className="mini-bar__seg--1" style={{ width: `${thinkingPct}%` }} />
        <span className="mini-bar__seg--2" style={{ width: `${readingPct}%` }} />
        <span className="mini-bar__seg--3" style={{ width: `${codingPct}%` }} />
        <span className="mini-bar__seg--4" style={{ width: '16%' }} />
      </div>

      <div className="mini-bar-legend" aria-label="Phase breakdown">
        <span>
          <i className="mini-bar-legend__dot mini-bar__seg--1" />
          Think
        </span>
        <span>
          <i className="mini-bar-legend__dot mini-bar__seg--2" />
          Read
        </span>
        <span>
          <i className="mini-bar-legend__dot mini-bar__seg--3" />
          Code
        </span>
        <span>
          <i className="mini-bar-legend__dot mini-bar__seg--4" />
          Shell
        </span>
      </div>

      <div className="mini-console__actions">
        <button
          type="button"
          className={`mini-btn ${state.spikeSec > 0 ? 'mini-btn--active' : ''}`}
          onClick={() => {
            pauseBriefly();
            setState((prev) => ({
              ...prev,
              spikeSec: prev.spikeSec > 0 ? 0 : 24,
              deltaLabel: prev.spikeSec > 0 ? 'recovered' : '+24s scope spike',
            }));
          }}
        >
          {state.spikeSec > 0 ? 'Clear Scope Spike' : 'Trigger Scope Spike (+24s)'}
        </button>
      </div>
    </div>
  );
}

/* ─── 3. GHOSTCHECK: Auto-Sweeping 550-Site NDJSON Dot-Matrix Scanner ─── */
const TOTAL_CELLS = 28;

const GHOST_PROFILES = [
  {
    id: 'handle',
    label: 'Scan @Zefa77',
    target: '@Zefa77',
    hits: new Set([1, 4, 7, 11, 16, 19, 24]),
    verified: 'GitHub, DEV, HN, Keybase, NPM verified',
  },
  {
    id: 'mx',
    label: 'Audit MX + OpenPGP',
    target: 'zefa77 · MX + OpenPGP',
    hits: new Set([2, 6, 12, 18, 22]),
    verified: 'MX records, OpenPGP key, Gravatar verified',
  },
] as const;

export function GhostcheckWidget() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const reducedInit = usePrefersReducedMotion();

  const [profileIdx, setProfileIdx] = useState(0);
  const [progress, setProgress] = useState(() => (reducedInit ? TOTAL_CELLS : 4));
  const [hovered, setHovered] = useState(false);
  const [manualPauseUntil, setManualPauseUntil] = useState(0);

  const scanning = progress < TOTAL_CELLS;

  // Sweep always completes even while hovered; hover only pauses switching to next profile
  const { isPlaying, isPausedByUser, reducedMotion } = useSceneAutoPlay(
    rootRef,
    manualPauseUntil,
    hovered,
    scanning,
  );

  useEffect(() => {
    if (reducedMotion) {
      setProgress(TOTAL_CELLS);
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (!isPlaying) return;

    if (progress < TOTAL_CELLS) {
      const id = window.setTimeout(() => {
        setProgress((p) => Math.min(TOTAL_CELLS, p + 2));
      }, 95);
      return () => window.clearTimeout(id);
    }

    const holdId = window.setTimeout(() => {
      setProfileIdx((idx) => (idx + 1) % GHOST_PROFILES.length);
      setProgress(1);
    }, 2600);
    return () => window.clearTimeout(holdId);
  }, [isPlaying, progress, profileIdx]);

  const profile = GHOST_PROFILES[profileIdx]!;
  const scannedSites = Math.round((progress / TOTAL_CELLS) * 550);
  const confirmed = Array.from(profile.hits).filter((i) => i < progress).length;

  const startManualScan = (idx: number) => {
    setManualPauseUntil(0);
    setProfileIdx(idx);
    setProgress(1);
  };

  return (
    <div
      ref={rootRef}
      className="mini-console"
      data-project="ghostcheck"
      aria-label="Ghostcheck automatic 550-site NDJSON scan simulation"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <div className="mini-console__top">
        <span className="mini-console__status">
          <span className={`mini-console__dot ${scanning ? 'mini-console__dot--warn' : ''}`} />
          127.0.0.1:4177 · 0 DB rows
        </span>
        <div className="mini-console__right-meta">
          <span className="mini-console__accent">
            {scannedSites}/550 · {confirmed} hits
          </span>
          {!reducedMotion && (
            <span
              className="mini-console__state"
              data-paused={isPausedByUser ? 'true' : 'false'}
            >
              {isPausedByUser ? 'PAUSED' : 'LIVE'}
            </span>
          )}
        </div>
      </div>

      <div className="mini-dot-grid" aria-hidden="true">
        {Array.from({ length: TOTAL_CELLS }).map((_, i) => {
          const state =
            i < progress
              ? profile.hits.has(i)
                ? 'found'
                : 'missing'
              : scanning && i < progress + 3
                ? 'scanning'
                : 'idle';
          return <span key={i} className="mini-dot-cell" data-state={state} />;
        })}
      </div>

      <div className="mini-console__readout">
        Target <strong>{profile.target}</strong> · NDJSON batch=6 · 5 workers ·{' '}
        <span className="mini-console__accent">{profile.verified}</span>
      </div>

      <div className="mini-console__actions">
        {GHOST_PROFILES.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            className={`mini-btn ${profileIdx === idx ? 'mini-btn--active' : ''}`}
            onClick={() => startManualScan(idx)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="mini-progress" aria-hidden="true">
        <div
          className="mini-progress__fill"
          style={{ transform: `scaleX(${(progress / TOTAL_CELLS).toFixed(3)})` }}
        />
      </div>
    </div>
  );
}

/* ─── 4. VOCAB AI: Auto-Cycling Protected-Token Prompt Sharpener ─── */
const VOCAB_ORDER = ['Technical', 'Concise', 'Spec'] as const;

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

type VocabModeKey = (typeof VOCAB_ORDER)[number];

export function VocabWidget() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const manualMaskTimerRef = useRef<number | null>(null);

  const [mode, setMode] = useState<VocabModeKey>('Technical');
  const [phase, setPhase] = useState<'mask' | 'restored'>('restored');
  const [hovered, setHovered] = useState(false);
  const [manualPauseUntil, setManualPauseUntil] = useState(0);

  const { isPlaying, isPausedByUser, reducedMotion } = useSceneAutoPlay(
    rootRef,
    manualPauseUntil,
    hovered,
  );

  useEffect(() => {
    return () => {
      if (manualMaskTimerRef.current !== null) {
        window.clearTimeout(manualMaskTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setPhase('restored');
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (!isPlaying) return;

    const delay = phase === 'mask' ? 900 : 2700;
    const id = window.setTimeout(() => {
      if (phase === 'mask') {
        setPhase('restored');
      } else {
        const nextIdx = (VOCAB_ORDER.indexOf(mode) + 1) % VOCAB_ORDER.length;
        setMode(VOCAB_ORDER[nextIdx]!);
        setPhase('mask');
      }
    }, delay);

    return () => window.clearTimeout(id);
  }, [isPlaying, mode, phase]);

  const handleModeClick = (m: VocabModeKey) => {
    if (manualMaskTimerRef.current !== null) {
      window.clearTimeout(manualMaskTimerRef.current);
      manualMaskTimerRef.current = null;
    }
    setManualPauseUntil(Date.now() + 6500);
    setMode(m);
    if (reducedMotion) {
      setPhase('restored');
      return;
    }
    setPhase('mask');
    manualMaskTimerRef.current = window.setTimeout(() => {
      setPhase('restored');
      manualMaskTimerRef.current = null;
    }, 550);
  };

  const cur = VOCAB_MODES[mode];
  const modeIndex = VOCAB_ORDER.indexOf(mode);
  const cycleRatio = (modeIndex + (phase === 'restored' ? 1 : 0.45)) / VOCAB_ORDER.length;

  return (
    <div
      ref={rootRef}
      className="mini-console"
      data-project="vocab-ai"
      aria-label="Vocab AI automatic protected-token prompt sharpener"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <div className="mini-console__top">
        <span className="mini-console__status">
          <span
            className={`mini-console__dot ${
              phase === 'mask' ? 'mini-console__dot--warn' : ''
            }`}
          />
          Qwen3.5-0.8B LoRA · 509.9 MiB
        </span>
        <div className="mini-console__right-meta">
          <span className="mini-console__accent">
            {phase === 'mask' ? 'Locking __KEEP_N__...' : '100% token lock'}
          </span>
          {!reducedMotion && (
            <span
              className="mini-console__state"
              data-paused={isPausedByUser ? 'true' : 'false'}
            >
              {isPausedByUser ? 'PAUSED' : 'LIVE'}
            </span>
          )}
        </div>
      </div>

      <div className="mini-console__tabs">
        {VOCAB_ORDER.map((m) => (
          <button
            key={m}
            type="button"
            className={`mini-btn ${mode === m ? 'mini-btn--active' : ''}`}
            onClick={() => handleModeClick(m)}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="mini-console__readout mini-console__readout--flush">
        <div className="mini-console__input-line">Input: {cur.raw}</div>
        <div>
          Output: <strong>{cur.out}</strong>{' '}
          <span className="token-pill">
            {phase === 'mask' ? '__KEEP_0__' : cur.token1}
          </span>{' '}
          <span className="token-pill">
            {phase === 'mask' ? '__KEEP_1__' : cur.token2}
          </span>{' '}
          {cur.tail}
        </div>
      </div>

      <div className="mini-progress" aria-hidden="true">
        <div
          className="mini-progress__fill"
          style={{ transform: `scaleX(${cycleRatio.toFixed(2)})` }}
        />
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
    case 'ghostcheck':
      return <GhostcheckWidget />;
    case 'vocab-ai':
      return <VocabWidget />;
    default:
      return null;
  }
}
