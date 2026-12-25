import { useEffect } from 'react';
import { X, Github, ExternalLink } from 'lucide-react';
import type { ProjectItem } from '../data/projects';
import { GradientHeading } from './GradientHeading';

interface HowItWorksModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function HowItWorksModal({ project, onClose }: HowItWorksModalProps) {
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-modal-title"
      >
        <div className="modal-header">
          <div>
            {project.hardwareName && (
              <div className="stage-scene__slot" style={{ marginBottom: 4 }}>
                {project.hardwareName}
              </div>
            )}
            <GradientHeading
              as="h2"
              surface="studio"
              speed="section"
              className="modal-title"
            >
              <span id="how-modal-title">{project.name}</span>
            </GradientHeading>
            <p
              style={{
                margin: 0,
                color: 'var(--studio-ink-2)',
                fontSize: '0.96rem',
                maxWidth: '54ch',
              }}
            >
              {project.tagline}
            </p>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close architecture view"
          >
            <X size={18} strokeWidth={2.4} />
          </button>
        </div>

        <div className="modal-body">
          <div className="bench-metrics" style={{ marginBottom: 18 }}>
            {project.metrics.map((m) => (
              <span
                key={m}
                className="bench-metric"
                style={{
                  background: 'var(--surface)',
                  color: 'var(--ink)',
                  borderColor: 'var(--ink)',
                }}
              >
                {m}
              </span>
            ))}
          </div>

          <p className="about-prose" style={{ marginBottom: 20 }}>
            {project.summary}
          </p>

          <div className="bench-arch-card" style={{ marginBottom: 22 }}>
            <div className="bench-arch-card__head">
              <h3 className="bench-arch-card__title">How it works</h3>
              <span className="bench-arch-card__stack">{project.stack.join(' / ')}</span>
            </div>
            <ol className="arch-steps">
              {project.howItWorks.map((step, i) => (
                <li key={step.title} className="arch-step">
                  <span className="arch-step__num">0{i + 1}</span>
                  <div>
                    <h4 className="arch-step__title">{step.title}</h4>
                    <code className="arch-step__file">{step.fileRef}</code>
                    <p className="arch-step__detail">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {project.cliCommand && (
            <div className="bench-cli-row" style={{ marginBottom: 20 }}>
              <span>$ {project.cliCommand}</span>
            </div>
          )}

          <div className="contact-card__actions">
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ink-btn"
            >
              <Github size={16} />
              <span>GitHub ({project.githubLabel})</span>
            </a>
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ink-btn ink-btn--ghost"
              >
                <ExternalLink size={16} />
                <span>{project.liveLabel ?? 'Live site'}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
