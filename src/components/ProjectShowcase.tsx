import '../styles/showcase.css';
import {
  Fragment,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Github,
} from 'lucide-react';
import { PROJECTS, type ProjectItem } from '../data/projects';
import { ArchitecturePipeline } from './ArchitecturePipeline';

interface ProjectShowcaseProps {
  onInspectIn3D: (slug: string) => void;
}

export function ProjectShowcase({ onInspectIn3D }: ProjectShowcaseProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    PROJECTS[0]?.slug ?? 'foxback',
  );
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const workbenchRef = useRef<HTMLDivElement | null>(null);
  const workbenchTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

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

  const handleInspectArchitecture = (slug: string, scrollIntoView = false) => {
    setSelectedSlug(slug);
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

  return (
    <section
      className="showcase-section"
      aria-label="Local-first projects and interactive architecture explorer"
    >
      <div className="showcase-inner">
        {/* Symmetrical 2x2 Gradient-Lit Showcase Grid */}
        <div className="showcase-grid">
          {PROJECTS.map((project) => {
            const isSelected = project.slug === selectedProject.slug;
            const isCopied = copiedSlug === project.slug;

            return (
              <article
                key={project.slug}
                className="showcase-card"
                data-selected={isSelected ? 'true' : 'false'}
              >
                <header className="showcase-card__head">
                  <span className="showcase-card__category">
                    {project.category}
                  </span>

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

                {/* Centered 4-Step Visual Pipeline Badge Strip */}
                <div
                  className="showcase-card__flow"
                  aria-label={`${project.name} four-step pipeline`}
                >
                  {project.howItWorks.map((step, stepIdx) => (
                    <Fragment key={step.shortVerb}>
                      <span className="showcase-card__verb">{step.shortVerb}</span>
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

                {/* Centered High-Signal Tabular Stat Pills */}
                <ul
                  className="showcase-card__metrics"
                  aria-label={`${project.name} key metrics`}
                >
                  {project.metrics.slice(0, 3).map((metric) => (
                    <li key={metric} className="showcase-card__metric">
                      {metric}
                    </li>
                  ))}
                </ul>

                {/* Full-Width Recessed Obsidian CLI + Footer Actions */}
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
                        onClick={() => handleInspectArchitecture(project.slug, true)}
                      >
                        {isSelected ? 'Inspect below' : 'How it works'}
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

        {/* Centered Interactive Architecture Explorer */}
        <div
          ref={workbenchRef}
          className="showcase-explorer"
          aria-label="Interactive architecture explorer"
        >
          <header className="showcase-explorer__head">
            <h3 className="showcase-explorer__title">
              How {selectedProject.name} works
            </h3>

            <div
              className="showcase-explorer__tabs"
              role="tablist"
              aria-label="Select project architecture"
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
                    data-active={isSelected ? 'true' : 'false'}
                    className="showcase-explorer__tab"
                    onClick={() => setSelectedSlug(project.slug)}
                  >
                    {project.name}
                  </button>
                );
              })}
            </div>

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
          </header>

          <div
            id="workbench-panel"
            role="tabpanel"
            aria-labelledby={`workbench-tab-${selectedProject.slug}`}
          >
            <ArchitecturePipeline
              project={selectedProject}
              variant="wide"
              onInspectIn3D={onInspectIn3D}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
