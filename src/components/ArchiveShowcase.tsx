import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Flame,
  Gauge,
  Radar,
  Sparkles,
} from 'lucide-react';
import { ARCHIVE_PROJECTS, type ArchiveProject } from '../data/projects';
import { sound } from '../lib/sound';

function ProjectIcon({ kind }: { kind: ArchiveProject['icon'] }) {
  switch (kind) {
    case 'foxback':
      return <Flame size={15} strokeWidth={2} />;
    case 'lynxpace':
      return <Gauge size={15} strokeWidth={2} />;
    case 'ghostcheck':
      return <Radar size={15} strokeWidth={2} />;
    case 'vocab':
      return <Sparkles size={15} strokeWidth={2} />;
  }
}

function ArchiveVisual({ project }: { project: ArchiveProject }) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(950px) rotateY(${nx * 14}deg) rotateX(${-ny * 12}deg) translateZ(8px)`;
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = 'perspective(950px) rotateY(-6deg) rotateX(2deg) translateZ(0px)';
  };

  return (
    <div
      ref={cardRef}
      className="arch-mockup"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div className="arch-mockup__head">
        <span className="arch-dot" />
        <span className="arch-dot" />
        <span className="arch-dot" />
        <span className="arch-mono">{project.shortLabel.toLowerCase()} · live capture</span>
      </div>
      <div className="arch-shot-wrap">
        <img
          src={project.shotUrl}
          alt={`${project.name} screenshot`}
          className="arch-shot-img"
          loading="lazy"
        />
      </div>
    </div>
  );
}

export function ArchiveShowcase() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [waveKey, setWaveKey] = useState(0);
  const prevIdxRef = useRef(0);
  const lockUntilRef = useRef(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onScroll = () => {
      if (performance.now() < lockUntilRef.current) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const progress = Math.min(0.9999, Math.max(0, -rect.top / totalScrollable));
      const next = Math.min(
        ARCHIVE_PROJECTS.length - 1,
        Math.floor(progress * ARCHIVE_PROJECTS.length)
      );
      if (next !== prevIdxRef.current) {
        prevIdxRef.current = next;
        setActiveIdx(next);
        setWaveKey((k) => k + 1);
        sound.playTick(480 + next * 70);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const jumpTo = (idx: number) => {
    const el = containerRef.current;
    if (!el) return;
    sound.playPanelSwitch(idx);
    lockUntilRef.current = performance.now() + 720;
    const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetY =
      el.offsetTop + ((idx + 0.16) / ARCHIVE_PROJECTS.length) * totalScrollable;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
    prevIdxRef.current = idx;
    setActiveIdx(idx);
    setWaveKey((k) => k + 1);
  };

  const current = ARCHIVE_PROJECTS[activeIdx];

  return (
    <>
      <nav className="projects-ribbon" aria-label="Core four tools quick navigation">
        <span className="projects-ribbon__label">DEEP DIVE · 04 TOOLS</span>
        <div className="projects-ribbon__items">
          {ARCHIVE_PROJECTS.map((proj, idx) => (
            <button
              key={proj.id}
              type="button"
              className={`ribbon-pill pressable ${
                idx === activeIdx ? 'ribbon-pill--active' : ''
              }`}
              style={
                {
                  '--r-flood': proj.flood,
                  '--r-pop': proj.pop,
                } as React.CSSProperties
              }
              onClick={() => jumpTo(idx)}
            >
              <span className="ribbon-pill__swatch" aria-hidden="true" />
              <ProjectIcon kind={proj.icon} />
              <span>{proj.shortLabel}</span>
            </button>
          ))}
        </div>
      </nav>

      <section
        id="other"
        ref={containerRef}
        className="archive-track"
        aria-label="Core four tools full-bleed showcase"
      >
        <div
          className="archive-stage"
          style={
            {
              '--flood': current.flood,
              '--flood-deep': current.floodDeep,
              '--on': current.on,
              '--muted': current.muted,
              '--pop': current.pop,
              '--pop-ink': current.popInk,
              '--card-bg': current.cardBg,
            } as React.CSSProperties
          }
        >
          <div className="archive-grid-overlay" aria-hidden="true" />

          {waveKey > 0 && (
            <div key={waveKey} className="archive-liquid-wipe" aria-hidden="true">
              <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
                <path
                  fill="var(--pop)"
                  d="M0,192 C240,64 480,288 720,160 C960,32 1200,256 1440,128 L1440,320 L0,320 Z"
                />
              </svg>
            </div>
          )}

          <div className="archive-inner">
            <div className="archive-top">
              <span className="archive-counter tabular">
                0{activeIdx + 1} / 0{ARCHIVE_PROJECTS.length}
              </span>
              <div className="archive-dots" role="tablist" aria-label="Select tool">
                {ARCHIVE_PROJECTS.map((proj, idx) => (
                  <button
                    key={proj.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIdx}
                    className={`archive-jump pressable ${
                      idx === activeIdx ? 'archive-jump--active' : ''
                    }`}
                    onClick={() => jumpTo(idx)}
                  >
                    <ProjectIcon kind={proj.icon} />
                    <span>{proj.shortLabel}</span>
                  </button>
                ))}
              </div>
            </div>

            <div key={current.id} className="archive-card">
              <div className="archive-copy">
                <p className="archive-lead">{current.lead}</p>
                <p className="archive-body">{current.body}</p>

                <div className="archive-stack">
                  {current.stack.map((tech) => (
                    <span key={tech} className="archive-tag">
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="archive-links">
                  {current.liveUrl && (
                    <a
                      href={current.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="archive-btn archive-btn--pop pressable"
                      onClick={() => sound.playTick(700)}
                    >
                      <span>{current.liveLabel ?? 'Live'}</span>
                      <ArrowUpRight size={14} strokeWidth={2.3} />
                    </a>
                  )}
                  <a
                    href={current.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="archive-btn archive-btn--ghost pressable"
                    onClick={() => sound.playTick(620)}
                  >
                    <span>Repo</span>
                    <ArrowUpRight size={14} strokeWidth={2.3} />
                  </a>
                  <span className="archive-year tabular">{current.year}</span>
                </div>
              </div>

              <div className="archive-visual">
                <ArchiveVisual project={current} />
              </div>
            </div>

            <h2 key={`title-${current.id}`} className="archive-giant-title">
              {current.name}
            </h2>
          </div>
        </div>
      </section>
    </>
  );
}
