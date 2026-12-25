import { useEffect, useRef } from 'react';
import { ExternalLink, Github, Sparkles, X } from 'lucide-react';
import type { ProjectItem } from '../data/projects';
import { ArchitecturePipeline } from './ArchitecturePipeline';
import { EditorialHeading } from './EditorialHeading';

interface HowItWorksModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function HowItWorksModal({ project, onClose }: HowItWorksModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!project) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus();
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-dialog modal-dialog--obsidian"
        data-project={project.slug}
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-modal-title"
      >
        <div className="modal-header">
          <div className="modal-header__copy">
            <span className="modal-category">
              <span className="modal-category__dot" aria-hidden="true" />
              <span>{project.category}</span>
              <span className="modal-category__sep" aria-hidden="true">
                ·
              </span>
              <span>{project.hardwareName}</span>
            </span>
            <EditorialHeading
              as="h2"
              surface="obsidian"
              className="modal-title"
            >
              <span id="how-modal-title">{project.name}</span>
            </EditorialHeading>
            <p className="modal-tagline">{project.tagline}</p>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close architecture view"
          >
            <X size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-metrics">
          {project.metrics.map((metric) => (
            <span key={metric} className="modal-metric">
              {metric}
            </span>
          ))}
        </div>

        <div className="modal-overview">
          <div className="modal-overview__block">
            <span className="modal-overview__label">What it does</span>
            <p className="modal-overview__text">{project.whatItDoes}</p>
          </div>

          <div className="modal-why">
            <span className="modal-why__label">
              <Sparkles size={13} aria-hidden="true" />
              <span>Why it matters</span>
            </span>
            <p className="modal-why__text">{project.whyItMatters}</p>
          </div>
        </div>

        <div className="modal-body">
          <ArchitecturePipeline project={project} variant="modal" />
        </div>

        <div className="modal-footer">
          <a
            href={project.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ink-btn"
          >
            <Github size={16} aria-hidden="true" />
            <span>github.com/{project.githubLabel}</span>
          </a>
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ink-btn ink-btn--ghost-dark"
            >
              <ExternalLink size={16} aria-hidden="true" />
              <span>{project.liveLabel ?? 'Live site'}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
