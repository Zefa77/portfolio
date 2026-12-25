import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Github } from 'lucide-react';
import { PROJECTS, type ProjectItem } from '../data/projects';

interface BenchRowProps {
  project: ProjectItem;
  isOpen: boolean;
  onToggle: () => void;
}

function BenchRow({ project, isOpen, onToggle }: BenchRowProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const panel = panelRef.current;
    const inner = innerRef.current;
    if (!panel || !inner) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      panel.style.height = isOpen ? 'auto' : '0px';
      panel.style.opacity = isOpen ? '1' : '0';
      return;
    }

    if (isOpen) {
      const targetH = inner.scrollHeight;
      panel.style.height = `${targetH}px`;
      panel.style.opacity = '1';
      const onEnd = (e: TransitionEvent) => {
        if (e.propertyName === 'height') {
          panel.style.height = 'auto';
        }
      };
      panel.addEventListener('transitionend', onEnd, { once: true });
      return () => panel.removeEventListener('transitionend', onEnd);
    } else {
      const currentH = panel.scrollHeight;
      panel.style.height = `${currentH}px`;
      void panel.offsetHeight; // commit height before collapsing
      panel.style.height = '0px';
      panel.style.opacity = '0';
    }
  }, [isOpen]);

  const handleCopyCli = async () => {
    if (!project.cliCommand) return;
    try {
      await navigator.clipboard.writeText(project.cliCommand);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked on non-secure origins; ignore gracefully
    }
  };

  const panelId = `bench-panel-${project.slug}`;
  const triggerId = `bench-trigger-${project.slug}`;

  return (
    <article className="bench-item" data-open={isOpen ? 'true' : 'false'}>
      <div className="bench-header">
        <h3 className="bench-heading">
          <button
            id={triggerId}
            type="button"
            className="bench-trigger"
            aria-expanded={isOpen}
            aria-controls={panelId}
            onClick={onToggle}
          >
            <span className="bench-title-wrap">
              <span className="bench-title">{project.name}</span>
              <span className="bench-slot-meta">
                {project.hardwareName
                  ? `ZEFA-01 · ${project.hardwareName}`
                  : 'Workbench Build'}
              </span>
            </span>
            <span className="bench-tagline">{project.tagline}</span>
          </button>
        </h3>

        {/* Always-visible GitHub tag on every project row (valid sibling <a> outside <button>) */}
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="bench-gh-link"
          aria-label={`View ${project.name} on GitHub (${project.githubLabel})`}
        >
          <Github size={15} />
          <span>{project.githubLabel}</span>
        </a>
      </div>

      <div
        id={panelId}
        ref={panelRef}
        role="region"
        aria-labelledby={triggerId}
        className="bench-panel"
        style={{ height: isOpen ? 'auto' : '0px', opacity: isOpen ? 1 : 0 }}
        inert={!isOpen}
      >
        <div ref={innerRef} className="bench-panel-inner">
          <div>
            <p className="bench-summary">{project.summary}</p>
            <p className="bench-why">{project.whyItMatters}</p>

            <div className="bench-metrics">
              {project.metrics.map((m) => (
                <span key={m} className="bench-metric">
                  {m}
                </span>
              ))}
            </div>

            {project.cliCommand && (
              <div className="bench-cli-row">
                <span>$ {project.cliCommand}</span>
                <button
                  type="button"
                  className="bench-copy-btn"
                  onClick={handleCopyCli}
                  aria-label={`Copy ${project.cliCommand}`}
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                </button>
              </div>
            )}

            <div className="bench-links">
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="action-link action-link--studio"
              >
                <Github size={16} />
                <span>GitHub ({project.githubLabel})</span>
              </a>
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action-link action-link--studio"
                >
                  <ExternalLink size={15} />
                  <span>{project.liveLabel ?? 'Live site'}</span>
                </a>
              )}
            </div>
          </div>

          <div className="bench-arch-card">
            <div className="bench-arch-card__head">
              <h4 className="bench-arch-card__title">How it works</h4>
              <span className="bench-arch-card__stack">{project.stack.join(' / ')}</span>
            </div>
            <ol className="arch-steps">
              {project.howItWorks.map((step, i) => (
                <li key={step.title} className="arch-step">
                  <span className="arch-step__num">0{i + 1}</span>
                  <div>
                    <h5 className="arch-step__title">{step.title}</h5>
                    <code className="arch-step__file">{step.fileRef}</code>
                    <p className="arch-step__detail">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </article>
  );
}

export function BenchAccordion() {
  // Default open the first row so visitors immediately feel the Cobalt flood + How it works depth
  const [openSlug, setOpenSlug] = useState<string | null>('foxback');

  return (
    <section className="bench-list" aria-label="Full project list with technical architecture">
      {PROJECTS.map((project) => (
        <BenchRow
          key={project.slug}
          project={project}
          isOpen={openSlug === project.slug}
          onToggle={() =>
            setOpenSlug((prev) => (prev === project.slug ? null : project.slug))
          }
        />
      ))}
    </section>
  );
}
