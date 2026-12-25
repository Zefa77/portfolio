import '../styles/showcase.css';
import {
  Fragment,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Cpu,
  ExternalLink,
  GitFork,
  Github,
  Sparkles,
} from 'lucide-react';
import { PROJECTS, type ProjectItem } from '../data/projects';
import { ArchitecturePipeline } from './ArchitecturePipeline';
import { ProjectSceneWidget } from './SceneWidgets';

interface ProjectShowcaseProps {
  onInspectIn3D: (slug: string) => void;
}

type ExplorerMode = 'architecture' | 'demo';

export function ProjectShowcase({ onInspectIn3D }: ProjectShowcaseProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    PROJECTS[0]?.slug ?? 'foxback',
  );
  const [explorerMode, setExplorerMode] = useState<ExplorerMode>('architecture');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const workbenchRef = useRef<HTMLDivElement | null>(null);
  const workbenchTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const modeTabRefs = useRef<Record<ExplorerMode, HTMLButtonElement | null>>({
    architecture: null,
    demo: null,
  });

  const selectedIndex = Math.max(
    0,
    PROJECTS.findIndex((p) => p.slug === selectedSlug),
  );
  const selectedProject: ProjectItem = PROJECTS[selectedIndex] ?? PROJECTS[0]!;

  const handleCopyCli = async (slug: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedSlug(slug);
      window.setTimeout(() => {
        setCopiedSlug((prev) => (prev === slug ? null : prev));
      }, 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleInspectArchitecture = (
    slug: string,
    scrollIntoView = false,
    mode?: ExplorerMode,
  ) => {
    setSelectedSlug(slug);
    if (mode) {
      setExplorerMode(mode);
    }
    if (scrollIntoView && workbenchRef.current) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      workbenchRef.current.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  };

  const handleWorkbenchTabKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (PROJECTS.length === 0) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (selectedIndex + 1) % PROJECTS.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (selectedIndex - 1 + PROJECTS.length) % PROJECTS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = PROJECTS.length - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      const target = PROJECTS[nextIdx];
      if (target) {
        setSelectedSlug(target.slug);
        workbenchTabRefs.current[nextIdx]?.focus();
      }
    }
  };

  const handleModeKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    let nextMode: ExplorerMode | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      nextMode = explorerMode === 'architecture' ? 'demo' : 'architecture';
    } else if (e.key === 'Home') {
      nextMode = 'architecture';
    } else if (e.key === 'End') {
      nextMode = 'demo';
    }
    if (nextMode) {
      e.preventDefault();
      setExplorerMode(nextMode);
      modeTabRefs.current[nextMode]?.focus();
    }
  };

  const isExplorerCliCopied = copiedSlug === `explorer-${selectedProject.slug}`;

  return (
    <section
      className="showcase-section"
      aria-label="Local-first projects and interactive architecture explorer"
    >
      <div className="showcase-inner">
        {/* 2x2 Detailed Engineering Showcase Grid */}
        <div className="showcase-grid">
          {PROJECTS.map((project) => {
            const isSelected = project.slug === selectedProject.slug;
            const isCopied = copiedSlug === project.slug;

            return (
              <article
                key={project.slug}
                className="showcase-card"
                data-project={project.slug}
                data-selected={isSelected ? 'true' : 'false'}
              >
                {/* Top Accent Header Bar */}
                <div className="showcase-card__topbar">
                  <div className="showcase-card__badges">
                    <span className="showcase-card__category">
                      <span className="showcase-card__dot" aria-hidden="true" />
                      {project.category}
                    </span>
                    <span className="showcase-card__hardware">
                      <Cpu size={13} aria-hidden="true" />
                      <span>{project.hardwareName}</span>
                    </span>
                  </div>

                  <div className="showcase-card__quick-links">
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="showcase-icon-link"
                      aria-label={`${project.name} GitHub repository`}
                      title="GitHub repository"
                    >
                      <Github size={15} aria-hidden="true" />
                    </a>
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="showcase-icon-link"
                        aria-label={`${project.name} live site`}
                        title={project.liveLabel ?? 'Live site'}
                      >
                        <ExternalLink size={15} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Title & Tagline */}
                <header className="showcase-card__head">
                  <h3 className="showcase-card__heading">
                    <button
                      type="button"
                      className="showcase-card__title-btn"
                      onClick={() => handleInspectArchitecture(project.slug, true)}
                    >
                      {project.name}
                    </button>
                  </h3>
                  <p className="showcase-card__tagline">{project.tagline}</p>
                </header>

                {/* Plain-English Structured Explanation Block */}
                <div className="showcase-card__explain">
                  <div className="showcase-card__block">
                    <span className="showcase-card__label">The problem</span>
                    <p className="showcase-card__prose">{project.problem}</p>
                  </div>

                  <div className="showcase-card__block">
                    <span className="showcase-card__label">What it does</span>
                    <p className="showcase-card__prose">{project.whatItDoes}</p>
                  </div>

                  <div className="showcase-card__block">
                    <span className="showcase-card__label">Key capabilities</span>
                    <ul
                      className="showcase-card__features"
                      aria-label={`${project.name} key capabilities`}
                    >
                      {project.keyFeatures.map((feature) => (
                        <li key={feature} className="showcase-card__feature">
                          <span
                            className="showcase-card__feature-icon"
                            aria-hidden="true"
                          >
                            <Check size={12} strokeWidth={2.8} />
                          </span>
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="showcase-card__example">
                    <span className="showcase-card__example-label">
                      In practice
                    </span>
                    <p className="showcase-card__example-text">
                      {project.exampleUseCase}
                    </p>
                  </div>
                </div>

                {/* 4-Step Pipeline + Metrics + Tech Stack Strip */}
                <div className="showcase-card__specs">
                  <div
                    className="showcase-card__flow"
                    aria-label={`${project.name} four-step pipeline`}
                  >
                    {project.howItWorks.map((step, stepIdx) => (
                      <Fragment key={step.shortVerb}>
                        <span className="showcase-card__verb">
                          <span className="showcase-card__verb-num">
                            0{stepIdx + 1}
                          </span>
                          <span>{step.shortVerb}</span>
                        </span>
                        {stepIdx < project.howItWorks.length - 1 && (
                          <ArrowRight
                            size={13}
                            className="showcase-card__flow-arrow"
                            aria-hidden="true"
                          />
                        )}
                      </Fragment>
                    ))}
                  </div>

                  <ul
                    className="showcase-card__metrics"
                    aria-label={`${project.name} key metrics`}
                  >
                    {project.metrics.map((metric) => (
                      <li key={metric} className="showcase-card__metric">
                        {metric}
                      </li>
                    ))}
                  </ul>

                  <ul
                    className="showcase-card__stack"
                    aria-label={`${project.name} technology stack`}
                  >
                    {project.stack.map((tech) => (
                      <li key={tech} className="showcase-card__stack-chip">
                        {tech}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Full-Width CLI + Footer Actions */}
                <div className="showcase-card__foot">
                  {project.cliCommand && (
                    <div className="showcase-cli">
                      <code className="showcase-cli__cmd">
                        <span className="showcase-cli__prompt" aria-hidden="true">
                          $
                        </span>{' '}
                        {project.cliCommand}
                      </code>
                      <button
                        type="button"
                        className="showcase-cli__copy"
                        data-copied={isCopied ? 'true' : 'false'}
                        onClick={() => handleCopyCli(project.slug, project.cliCommand!)}
                        aria-label={`Copy ${project.cliCommand}`}
                      >
                        {isCopied ? (
                          <Check size={14} aria-hidden="true" />
                        ) : (
                          <Copy size={14} aria-hidden="true" />
                        )}
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}

                  <div className="showcase-card__actions">
                    <div className="showcase-card__primary-actions">
                      <button
                        type="button"
                        className="showcase-how-btn"
                        data-active={isSelected ? 'true' : 'false'}
                        aria-pressed={isSelected}
                        onClick={() =>
                          handleInspectArchitecture(project.slug, true)
                        }
                      >
                        {isSelected ? 'Architecture & Demo ↓' : 'Architecture & Demo'}
                      </button>

                      <button
                        type="button"
                        className="showcase-card__3d-btn"
                        onClick={() => onInspectIn3D(project.slug)}
                      >
                        <span>3D View</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="showcase-card__ext-links">
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="showcase-ext-link"
                      >
                        <Github size={15} aria-hidden="true" />
                        <span>GitHub</span>
                      </a>
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="showcase-ext-link"
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                          <span>Live</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Interactive Deep-Dive Explorer (Architecture + Live Demo) */}
        <div
          ref={workbenchRef}
          className="showcase-explorer"
          data-project={selectedProject.slug}
          aria-label="Interactive architecture and live demo explorer"
        >
          <div className="showcase-explorer__frame">
            <header className="showcase-explorer__head">
              <div className="showcase-explorer__eyebrow">
                <span className="showcase-explorer__eyebrow-dot" aria-hidden="true" />
                <span>{selectedProject.category}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedProject.hardwareName}</span>
              </div>

              <h3 className="showcase-explorer__title">
                Inside {selectedProject.name}
              </h3>

              {/* 4-Project Tab Switcher — each lights up in its own signature gradient */}
              <div
                className="showcase-explorer__tabs"
                role="tablist"
                aria-label="Select project to inspect"
                onKeyDown={handleWorkbenchTabKeyDown}
              >
                {PROJECTS.map((project, idx) => {
                  const isSelected = project.slug === selectedProject.slug;
                  return (
                    <button
                      key={project.slug}
                      ref={(el) => {
                        workbenchTabRefs.current[idx] = el;
                      }}
                      id={`workbench-tab-${project.slug}`}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      aria-controls="workbench-panel"
                      tabIndex={isSelected ? 0 : -1}
                      data-project={project.slug}
                      data-active={isSelected ? 'true' : 'false'}
                      className="showcase-explorer__tab"
                      onClick={() => setSelectedSlug(project.slug)}
                    >
                      <span
                        className="showcase-explorer__tab-dot"
                        aria-hidden="true"
                      />
                      <span>{project.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Stack Chips */}
              <ul
                className="showcase-explorer__stack"
                aria-label={`${selectedProject.name} technology stack`}
              >
                {selectedProject.stack.map((tech) => (
                  <li key={tech} className="showcase-explorer__chip">
                    {tech}
                  </li>
                ))}
              </ul>

              {/* Why It Matters Banner */}
              <div className="showcase-explorer__why">
                <span className="showcase-explorer__why-tag">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>Why it matters</span>
                </span>
                <p className="showcase-explorer__why-text">
                  {selectedProject.whyItMatters}
                </p>
              </div>

              {/* Mode Switcher: 4-Step Architecture vs. Interactive Demo */}
              <div
                className="showcase-explorer__modes"
                role="tablist"
                aria-label={`${selectedProject.name} explorer mode`}
                onKeyDown={handleModeKeyDown}
              >
                <button
                  ref={(el) => {
                    modeTabRefs.current.architecture = el;
                  }}
                  id="explorer-mode-architecture"
                  type="button"
                  role="tab"
                  aria-selected={explorerMode === 'architecture'}
                  aria-controls="explorer-mode-panel"
                  tabIndex={explorerMode === 'architecture' ? 0 : -1}
                  data-active={explorerMode === 'architecture' ? 'true' : 'false'}
                  className="showcase-explorer__mode-btn"
                  onClick={() => setExplorerMode('architecture')}
                >
                  <GitFork size={15} aria-hidden="true" />
                  <span>4-Step Architecture</span>
                </button>
                <button
                  ref={(el) => {
                    modeTabRefs.current.demo = el;
                  }}
                  id="explorer-mode-demo"
                  type="button"
                  role="tab"
                  aria-selected={explorerMode === 'demo'}
                  aria-controls="explorer-mode-panel"
                  tabIndex={explorerMode === 'demo' ? 0 : -1}
                  data-active={explorerMode === 'demo' ? 'true' : 'false'}
                  className="showcase-explorer__mode-btn"
                  onClick={() => setExplorerMode('demo')}
                >
                  <Activity size={15} aria-hidden="true" />
                  <span>Interactive Demo</span>
                </button>
              </div>
            </header>

            <div
              id="workbench-panel"
              role="tabpanel"
              aria-labelledby={`workbench-tab-${selectedProject.slug}`}
            >
              <div
                id="explorer-mode-panel"
                role="tabpanel"
                aria-labelledby={
                  explorerMode === 'architecture'
                    ? 'explorer-mode-architecture'
                    : 'explorer-mode-demo'
                }
              >
                {explorerMode === 'architecture' ? (
                  <ArchitecturePipeline
                    project={selectedProject}
                    variant="wide"
                    onInspectIn3D={onInspectIn3D}
                  />
                ) : (
                  <div className="showcase-explorer__demo-grid">
                    <div className="showcase-explorer__demo-widget">
                      <ProjectSceneWidget
                        key={selectedProject.slug}
                        slug={selectedProject.slug}
                      />
                    </div>

                    <aside className="showcase-explorer__demo-aside">
                      <span className="showcase-explorer__demo-label">
                        Interactive simulation
                      </span>
                      <h4 className="showcase-explorer__demo-heading">
                        How {selectedProject.name} behaves live
                      </h4>
                      <p className="showcase-explorer__demo-summary">
                        {selectedProject.summary}
                      </p>

                      <ul
                        className="showcase-explorer__demo-metrics"
                        aria-label={`${selectedProject.name} verified metrics`}
                      >
                        {selectedProject.metrics.map((metric) => (
                          <li
                            key={metric}
                            className="showcase-explorer__demo-metric"
                          >
                            {metric}
                          </li>
                        ))}
                      </ul>

                      {selectedProject.cliCommand && (
                        <div className="showcase-cli">
                          <code className="showcase-cli__cmd">
                            <span
                              className="showcase-cli__prompt"
                              aria-hidden="true"
                            >
                              $
                            </span>{' '}
                            {selectedProject.cliCommand}
                          </code>
                          <button
                            type="button"
                            className="showcase-cli__copy"
                            data-copied={isExplorerCliCopied ? 'true' : 'false'}
                            onClick={() =>
                              handleCopyCli(
                                `explorer-${selectedProject.slug}`,
                                selectedProject.cliCommand!,
                              )
                            }
                            aria-label={`Copy ${selectedProject.cliCommand}`}
                          >
                            {isExplorerCliCopied ? (
                              <Check size={14} aria-hidden="true" />
                            ) : (
                              <Copy size={14} aria-hidden="true" />
                            )}
                            <span>{isExplorerCliCopied ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      )}

                      <div className="showcase-explorer__demo-actions">
                        <button
                          type="button"
                          className="arch-wide-3d-btn"
                          onClick={() => onInspectIn3D(selectedProject.slug)}
                        >
                          <span>Inspect in 3D</span>
                          <ArrowUpRight size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="showcase-card__3d-btn"
                          onClick={() => setExplorerMode('architecture')}
                        >
                          <GitFork size={14} aria-hidden="true" />
                          <span>View 4-step pipeline</span>
                        </button>
                      </div>
                    </aside>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
