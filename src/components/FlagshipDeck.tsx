import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Flame,
  Gauge,
  Radar,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { FLAGSHIP_PROJECTS, type FlagshipProject } from '../data/projects';
import { sound } from '../lib/sound';
import { ViralGraphs } from './ViralGraphs';
import { VocabTrainingSection } from './VocabTrainingSection';
import { DynamicSwitcher } from './motion/DynamicSwitcher';
import { FoxbackDemo } from './demos/FoxbackDemo';
import { LynxpaceDemo } from './demos/LynxpaceDemo';
import { GhostcheckDemo } from './demos/GhostcheckDemo';

interface FlagshipDeckProps {
  externalIndex?: number;
}

/** True brand colors matching the intro 1:1 */
const WORLD_STYLES: Record<
  FlagshipProject['id'],
  {
    backdrop: string;
    word: string;
    wordColor: string;
    cardBg: string;
    cardInk: string;
    cardMuted: string;
    cardSurface: string;
    cardBorder: string;
    accent: string;
    accentInk: string;
    pillBg: string;
    pillInk: string;
    stats: Array<{ value: string; label: string }>;
    graphTitle: string;
    graphSub: string;
  }
> = {
  foxback: {
    backdrop: '#F97316',
    word: 'foxback',
    wordColor: 'rgba(124, 45, 18, 0.32)',
    cardBg: '#0B0E14',
    cardInk: '#FFFFFF',
    cardMuted: '#94A3B8',
    cardSurface: '#131822',
    cardBorder: 'rgba(255, 255, 255, 0.1)',
    accent: '#FF9F0A',
    accentInk: '#0B0E14',
    pillBg: 'rgba(255, 159, 10, 0.14)',
    pillInk: '#FFB732',
    stats: [
      { value: '5 Agents', label: 'Read-only tail' },
      { value: '62 Tests', label: 'Vitest suite' },
      { value: '$0 / mo', label: '100% local' },
    ],
    graphTitle: 'Anomaly Phase-Space & Burn Telemetry',
    graphSub:
      'Tracks token burn velocity against edit entropy, spectral anomaly heatmaps, and retry-loop probabilities in real time.',
  },
  lynxpace: {
    backdrop: '#56B4FF',
    word: 'LYNXPACE',
    wordColor: 'rgba(255, 255, 255, 0.36)',
    cardBg: '#FFFFFF',
    cardInk: '#0B2545',
    cardMuted: '#486581',
    cardSurface: '#F0F7FF',
    cardBorder: 'rgba(11, 37, 69, 0.1)',
    accent: '#0284C7',
    accentInk: '#FFFFFF',
    pillBg: 'rgba(2, 132, 199, 0.1)',
    pillInk: '#0284C7',
    stats: [
      { value: '23.0s', label: 'Pro MAE accuracy' },
      { value: '1× – 11×', label: 'Local compute' },
      { value: '0 Keys', label: 'Offline RWKV-7' },
    ],
    graphTitle: 'Monte Carlo ETA Bands & Pareto Frontier',
    graphSub:
      'Forecasts remaining work first with lynxhorizon-1 (lite / flash / pro) across P10–P90 stochastic bands at 1×–11× local compute vs 1,359× cloud calls.',
  },
  ghostcheck: {
    backdrop: '#14B8A6',
    word: 'ghostcheck',
    wordColor: 'rgba(4, 47, 46, 0.32)',
    cardBg: '#0C1419',
    cardInk: '#F0FDFA',
    cardMuted: '#99B8B8',
    cardSurface: '#132028',
    cardBorder: 'rgba(240, 253, 250, 0.12)',
    accent: '#00F5D4',
    accentInk: '#061614',
    pillBg: 'rgba(0, 245, 212, 0.14)',
    pillInk: '#00F5D4',
    stats: [
      { value: '550+', label: 'Sites audited' },
      { value: '127.0.0.1', label: 'Zero tracking' },
      { value: 'JSON/PDF', label: 'Clean exports' },
    ],
    graphTitle: '550-Site OSINT Correlation & Entropy Telemetry',
    graphSub:
      'Streams concurrent checks across usernames, emails, OpenPGP, local .mbox archives, and breach catalogs strictly on localhost.',
  },
  'vocab-ai': {
    backdrop: '#7C3AED',
    word: 'VOCAB AI',
    wordColor: 'rgba(245, 243, 255, 0.24)',
    cardBg: '#FFFDF9',
    cardInk: '#1A1018',
    cardMuted: '#695562',
    cardSurface: '#F6F0E8',
    cardBorder: 'rgba(26, 16, 24, 0.1)',
    accent: '#9D174D',
    accentInk: '#FFFFFF',
    pillBg: 'rgba(157, 23, 77, 0.1)',
    pillInk: '#9D174D',
    stats: [
      { value: '0.8B', label: 'Qwen3.5 local' },
      { value: '100%', label: 'Protected tokens' },
      { value: '-55%', label: 'Perplexity drop' },
    ],
    graphTitle: 'Model Training & Evaluation',
    graphSub: 'Real before/after evaluation benchmarks from Qwen/Qwen3.5-0.8B fine-tuned on data_v2.',
  },
};

function ToolIcon({ id }: { id: FlagshipProject['id'] }) {
  if (id === 'foxback') return <Flame size={15} strokeWidth={2.3} />;
  if (id === 'lynxpace') return <Gauge size={15} strokeWidth={2.3} />;
  if (id === 'ghostcheck') return <Radar size={15} strokeWidth={2.3} />;
  return <Sparkles size={15} strokeWidth={2.3} />;
}

export function FlagshipDeck({ externalIndex }: FlagshipDeckProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shotIndex, setShotIndex] = useState(0);

  const selectProject = useCallback(
    (idx: number) => {
      const normalized =
        ((idx % FLAGSHIP_PROJECTS.length) + FLAGSHIP_PROJECTS.length) %
        FLAGSHIP_PROJECTS.length;
      if (normalized === activeIndex) return;
      sound.playPanelSwitch(normalized);
      setActiveIndex(normalized);
      setShotIndex(0);
    },
    [activeIndex]
  );

  useEffect(() => {
    if (
      typeof externalIndex === 'number' &&
      externalIndex >= 0 &&
      externalIndex < FLAGSHIP_PROJECTS.length
    ) {
      selectProject(externalIndex);
    }
  }, [externalIndex, selectProject]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') selectProject(activeIndex + 1);
      else if (e.key === 'ArrowLeft') selectProject(activeIndex - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, selectProject]);

  const copyCommand = async (project: FlagshipProject) => {
    if (!project.installCmd) return;
    sound.playTick(740);
    try {
      await navigator.clipboard.writeText(project.installCmd);
    } catch {
      // ignore
    }
    setCopiedId(project.id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === project.id ? null : curr));
    }, 1800);
  };

  const project = FLAGSHIP_PROJECTS[activeIndex];
  const world = WORLD_STYLES[project.id];
  const currentShot = project.screenshots[shotIndex] ?? project.screenshots[0];

  const cssVars = {
    '--w-backdrop': world.backdrop,
    '--w-word-color': world.wordColor,
    '--w-card-bg': world.cardBg,
    '--w-card-ink': world.cardInk,
    '--w-card-muted': world.cardMuted,
    '--w-card-surface': world.cardSurface,
    '--w-card-border': world.cardBorder,
    '--w-accent': world.accent,
    '--w-accent-ink': world.accentInk,
    '--w-pill-bg': world.pillBg,
    '--w-pill-ink': world.pillInk,
    '--p-bg': world.cardBg,
    '--p-surface': world.cardSurface,
    '--p-surface-alt': world.cardSurface,
    '--p-ink': world.cardInk,
    '--p-muted': world.cardMuted,
    '--p-accent': world.accent,
    '--p-accent-ink': world.accentInk,
    '--p-border': world.cardBorder,
  } as React.CSSProperties;

  return (
    <section
      id="deck"
      className={`showcase-section ${project.fontClass}`}
      style={cssVars}
      aria-label="Core four tools deep dive"
    >
      {/* Smooth giant horizontal repeating project-name wallpaper */}
      <div key={`bg-${project.id}`} className="showcase-wallpaper" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6].map((row) => (
          <div
            key={row}
            className={`showcase-wallpaper__row ${
              row % 2 === 1 ? 'showcase-wallpaper__row--rev' : ''
            }`}
          >
            <span>{`${world.word}   ${world.word}   ${world.word}   `}</span>
            <span>{`${world.word}   ${world.word}   ${world.word}   `}</span>
          </div>
        ))}
      </div>

      <div className="showcase-shell">
        {/* ONE UNIFIED, EXPANSIVE DEEP-DIVE CANVAS (Zero boring top list — Dynamic Island sits right in the middle!) */}
        <article key={project.id} className="poster-card" role="tabpanel" aria-label={project.name}>
          {/* BAND 1: Hero Overview + Real Screenshot (or Clean Circle + Screenshot for Vocab AI) */}
          <div className="poster-hero-grid">
            <div className="poster-info">
              <div className="poster-badge-row">
                <span className="poster-badge">
                  <ToolIcon id={project.id} />
                  <span>{project.index}</span>
                </span>
                <span className="poster-year tabular">{project.year}</span>
              </div>

              <h2
                className={`poster-title ${
                  project.id === 'vocab-ai' ? 'poster-title--serif' : ''
                }`}
              >
                {project.name}
              </h2>

              <p className="poster-lead">{project.tagline}</p>
              <p className="poster-desc">{project.description}</p>

              <div className="poster-stats tabular">
                {world.stats.map((st) => (
                  <div key={st.label} className="poster-stat">
                    <strong>{st.value}</strong>
                    <span>{st.label}</span>
                  </div>
                ))}
              </div>

              {project.installCmd && (
                <button
                  type="button"
                  className="poster-cli pressable"
                  onClick={() => copyCommand(project)}
                  aria-label={`Copy ${project.installCmd}`}
                >
                  <Terminal size={14} strokeWidth={2.2} />
                  <code>{project.installCmd}</code>
                  <span className="poster-cli__copy">
                    {copiedId === project.id ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedId === project.id ? 'Copied' : 'Copy'}</span>
                  </span>
                </button>
              )}

              <div className="poster-actions">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="poster-btn poster-btn--primary pressable"
                  onClick={() => sound.playTick(700)}
                >
                  <span>Open live</span>
                  <ArrowUpRight size={15} strokeWidth={2.4} />
                </a>
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="poster-btn poster-btn--ghost pressable"
                  onClick={() => sound.playTick(620)}
                >
                  <span>GitHub</span>
                  <ArrowUpRight size={15} strokeWidth={2.4} />
                </a>
                {project.quickStartUrl && (
                  <a
                    href={project.quickStartUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="poster-btn poster-btn--ghost pressable"
                    onClick={() => sound.playTick(620)}
                  >
                    <span>Quickstart</span>
                    <ArrowUpRight size={15} strokeWidth={2.4} />
                  </a>
                )}
              </div>
            </div>

            {/* Right Hero Media: Clean Circle Orb (for Vocab AI) + Real Tool Screenshot */}
            <div className="poster-media-col">
              {project.id === 'vocab-ai' ? (
                <div className="vocab-circle-stage">
                  <div className="vocab-circle-orb" aria-hidden="true">
                    <span className="vocab-ring vocab-ring--1" />
                    <span className="vocab-ring vocab-ring--2" />
                    <span className="vocab-ring vocab-ring--3" />
                    <span className="vocab-core">0.8B</span>
                  </div>
                  <div className="vocab-circle-shot">
                    <img
                      src={currentShot.url}
                      alt={currentShot.caption}
                      className="poster-shot-img"
                      loading="eager"
                    />
                  </div>
                </div>
              ) : (
                <div className="poster-shot-wrap">
                  <div className="poster-shot-frame">
                    <img
                      src={currentShot.url}
                      alt={currentShot.caption}
                      className="poster-shot-img"
                      loading="eager"
                      onError={(e) => {
                        if (
                          currentShot.fallbackUrl &&
                          e.currentTarget.src !== currentShot.fallbackUrl
                        ) {
                          e.currentTarget.src = currentShot.fallbackUrl;
                        }
                      }}
                    />
                  </div>
                  {project.screenshots.length > 1 && (
                    <div className="poster-shots-row">
                      <span className="poster-shot-caption">{currentShot.caption}</span>
                      <div className="poster-shots">
                        {project.screenshots.map((s, sIdx) => (
                          <button
                            key={s.tag}
                            type="button"
                            className={`poster-shot-btn pressable ${
                              shotIndex === sIdx ? 'poster-shot-btn--active' : ''
                            }`}
                            onClick={() => {
                              sound.playTick(660);
                              setShotIndex(sIdx);
                            }}
                          >
                            {s.tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* MIDDLE INTERACTIVE SWITCHER: Viral X Dynamic-Island × Proximity Dock right in the center! */}
          <DynamicSwitcher activeIndex={activeIndex} onSelect={selectProject} />

          {/* BAND 2: Deep Dive — How It Works (3 crisp editorial columns right inside the same area) */}
          <div className="dd-band">
            <h3 className="dd-section-title">How {project.name} works</h3>
            <div className="dd-steps-grid">
              {project.howItWorks.map((item) => (
                <div key={item.step} className="dd-step">
                  <span className="dd-step__label">{item.step}</span>
                  <p className="dd-step__text">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* BAND 3: Detailed Training & Telemetry Graphs (Full-Width, Big, Uncramped) */}
          <div className="dd-band">
            {project.id === 'vocab-ai' ? (
              <VocabTrainingSection />
            ) : (
              <>
                <div className="dd-band-head">
                  <h3 className="dd-section-title">{world.graphTitle}</h3>
                  <p className="dd-section-sub">{world.graphSub}</p>
                </div>

                <div className="dd-split-deep">
                  <div className="dd-graph-big">
                    <ViralGraphs projectId={project.id} />
                  </div>
                  <div className="dd-sandbox-col">
                    {project.id === 'foxback' && <FoxbackDemo />}
                    {project.id === 'lynxpace' && <LynxpaceDemo />}
                    {project.id === 'ghostcheck' && <GhostcheckDemo />}
                  </div>
                </div>
              </>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
