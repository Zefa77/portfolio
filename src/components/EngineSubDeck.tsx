import { useState } from 'react';
import { Cpu, Lock, Zap } from 'lucide-react';
import { sound } from '../lib/sound';
import { ViralGraphs } from './ViralGraphs';

interface SubPanel {
  id: 'telemetry' | 'models' | 'local';
  index: string;
  title: string;
  subtitle: string;
  body: string;
  tools: string[];
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  spineBg: string;
  spineInk: string;
  graphProject: 'foxback' | 'vocab-ai' | 'ghostcheck';
  stats: Array<{ k: string; v: string }>;
}

const SUB_PANELS: SubPanel[] = [
  {
    id: 'telemetry',
    index: '01/03',
    title: 'Shared Agent Telemetry',
    subtitle: 'One read-only JSONL protocol powering both Foxback and Lynxpace.',
    body: 'Instead of injecting invasive hooks or proxying your API keys, Foxback and Lynxpace tail local session logs across Claude Code, Codex CLI, Cursor, Gemini CLI, and Antigravity directly from disk — catching meltdowns and forecasting ETAs simultaneously.',
    tools: ['Foxback', 'Lynxpace', 'Claude Code', 'Codex CLI', 'Cursor', 'Gemini CLI', 'Antigravity'],
    bg: '#141210',
    ink: '#F6F2EA',
    muted: 'rgba(246, 242, 234, 0.72)',
    accent: '#FF9F0A',
    spineBg: '#1C1915',
    spineInk: '#FF9F0A',
    graphProject: 'foxback',
    stats: [
      { k: '5 Agents', v: 'Watched simultaneously' },
      { k: '0 Hooks', v: '100% read-only tail' },
      { k: '62+ Tests', v: 'Vitest verified' },
    ],
  },
  {
    id: 'models',
    index: '02/03',
    title: 'Offline Local Models',
    subtitle: 'Sub-100ms inference with lynxhorizon-1 and vocab-0.8b — zero cloud API keys.',
    body: 'Both Lynxpace and Vocab AI ship compact, purpose-built models that run directly on your CPU or local GPU. Get 23.0s MAE ETA forecasts and high-precision prompt rewrites at 1×–11× local compute instead of 1,359× frontier cloud calls.',
    tools: ['Lynxpace', 'Vocab AI', 'lynxhorizon-1', 'RWKV-7 0.4B / 1.5B', 'vocab-0.8b'],
    bg: '#F2EFE9',
    ink: '#17111C',
    muted: 'rgba(23, 17, 28, 0.68)',
    accent: '#9D174D',
    spineBg: '#E7E1D6',
    spineInk: '#9D174D',
    graphProject: 'vocab-ai',
    stats: [
      { k: '23.0s MAE', v: 'lynxhorizon-1 pro' },
      { k: '0.8B Params', v: 'Vocab AI rewriter' },
      { k: '$0.00', v: 'API bill forever' },
    ],
  },
  {
    id: 'local',
    index: '03/03',
    title: '127.0.0.1 Zero-Tracking',
    subtitle: 'No database, no telemetry, no accounts — built to own on your own machine.',
    body: 'From Ghostcheck auditing 550+ OSINT sources strictly from localhost to Lynxpace storing history in native node:sqlite, every tool in this suite treats your code, prompts, and footprint as private by default.',
    tools: ['Ghostcheck', 'Foxback', 'Lynxpace', 'Vocab AI', 'node:sqlite', '127.0.0.1'],
    bg: '#0C1322',
    ink: '#EEF6FF',
    muted: 'rgba(238, 246, 255, 0.72)',
    accent: '#00F5D4',
    spineBg: '#121C30',
    spineInk: '#00F5D4',
    graphProject: 'ghostcheck',
    stats: [
      { k: '550+ Sites', v: 'Audited locally' },
      { k: '0 Bytes', v: 'Sent to third parties' },
      { k: 'Node 22+', v: 'Native SQLite' },
    ],
  },
];

export function EngineSubDeck() {
  const [active, setActive] = useState(0);

  return (
    <section id="engine" className="subdeck-section" aria-label="How the four tools work together">
      <div className="subdeck-head">
        <span className="subdeck-head__label">UNDER THE HOOD</span>
        <span className="subdeck-head__meta">How Foxback, Lynxpace, Ghostcheck &amp; Vocab AI are engineered</span>
      </div>

      <div className="subdeck-stage" role="tablist" aria-label="Architecture pillars">
        {SUB_PANELS.map((panel, idx) => {
          const isActive = idx === active;
          return (
            <article
              key={panel.id}
              className={`subdeck-panel ${isActive ? 'subdeck-panel--active' : 'subdeck-panel--spine'}`}
              style={
                {
                  '--sd-bg': panel.bg,
                  '--sd-ink': panel.ink,
                  '--sd-muted': panel.muted,
                  '--sd-accent': panel.accent,
                  '--sd-spine-bg': panel.spineBg,
                  '--sd-spine-ink': panel.spineInk,
                } as React.CSSProperties
              }
            >
              {!isActive ? (
                <button
                  type="button"
                  role="tab"
                  aria-selected={false}
                  className="subdeck-spine-btn"
                  onClick={() => {
                    sound.playPanelSwitch(idx);
                    setActive(idx);
                  }}
                >
                  <span className="tabular">{panel.index}</span>
                  <span className="subdeck-spine-title">{panel.title}</span>
                  <span className="subdeck-spine-dot" aria-hidden="true" />
                </button>
              ) : (
                <div role="tabpanel" className="subdeck-body">
                  <div className="subdeck-copy">
                    <div className="subdeck-kicker">
                      {panel.id === 'telemetry' && <Zap size={14} />}
                      {panel.id === 'models' && <Cpu size={14} />}
                      {panel.id === 'local' && <Lock size={14} />}
                      <span className="tabular">{panel.index}</span>
                    </div>

                    <h3 className="subdeck-title">{panel.title}</h3>
                    <p className="subdeck-lead">{panel.subtitle}</p>
                    <p className="subdeck-text">{panel.body}</p>

                    <div className="subdeck-stats tabular">
                      {panel.stats.map((s) => (
                        <div key={s.k}>
                          <strong>{s.k}</strong>
                          <span>{s.v}</span>
                        </div>
                      ))}
                    </div>

                    <div className="subdeck-chips">
                      {panel.tools.map((t) => (
                        <span key={t} className="subdeck-chip">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="subdeck-viz">
                    <ViralGraphs projectId={panel.graphProject} />
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
