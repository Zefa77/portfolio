import { useState } from 'react';
import { Check, Copy, ExternalLink, Github } from 'lucide-react';
import { OWNER, PROJECTS } from '../data/projects';
import { GradientHeading } from './GradientHeading';

interface ContactFooterProps {
  onJumpTop: () => void;
}

export function ContactFooter({ onJumpTop }: ContactFooterProps) {
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <>
      <section id="contact" className="contact-section" aria-labelledby="contact-heading">
        <div className="contact-grid">
          <div>
            <GradientHeading
              as="h2"
              surface="studio"
              speed="section"
              className="contact-title"
            >
              <span id="contact-heading">Run it locally.</span>
            </GradientHeading>
            <p className="contact-lead">
              All 4 tools are open source under github.com/{OWNER.handle} with zero cloud
              accounts, zero telemetry, and clear local quickstarts.
            </p>
            <a
              href={OWNER.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="action-link action-link--studio"
            >
              <Github size={17} />
              <span>github.com/{OWNER.handle}</span>
            </a>
          </div>

          <div className="contact-card">
            <h3 className="contact-card__title">GitHub repositories</h3>
            <ul className="contact-repo-list">
              {PROJECTS.map((repo) => (
                <li key={repo.slug} className="contact-repo-item">
                  <div>
                    <div className="contact-repo-name">{repo.name}</div>
                    <div className="contact-repo-cmd">
                      {repo.cliCommand ?? `github.com/${repo.githubLabel}`}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {repo.cliCommand && (
                      <button
                        type="button"
                        className="bench-copy-btn"
                        onClick={() => copyCommand(repo.cliCommand!)}
                        aria-label={`Copy ${repo.cliCommand}`}
                      >
                        {copiedCmd === repo.cliCommand ? (
                          <Check size={14} />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                    )}
                    <a
                      href={repo.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="action-link action-link--charcoal"
                    >
                      {repo.githubLabel}
                    </a>
                  </div>
                </li>
              ))}
            </ul>

            <div className="contact-card__actions">
              <a
                href={OWNER.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ink-btn"
              >
                <Github size={16} />
                <span>github.com/{OWNER.handle}</span>
              </a>
              <a
                href={OWNER.pagesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ink-btn ink-btn--ghost"
              >
                <ExternalLink size={16} />
                <span>Live Hub</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <div className="site-footer__id">{OWNER.handle}</div>
          <div className="site-footer__links">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onJumpTop();
              }}
            >
              Reassemble
            </a>
            <a href="#work">Projects</a>
            <a href="#about">About</a>
            <a href={OWNER.githubUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            {PROJECTS.map((project) => (
              <a
                key={project.slug}
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {project.name}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </>
  );
}
