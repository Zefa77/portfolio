import { useState } from 'react';
import { Check, Copy, ExternalLink, Github } from 'lucide-react';
import { OWNER, PROJECTS } from '../data/projects';
import { GradientHeading } from './GradientHeading';

interface ContactFooterProps {
  onJumpTop: () => void;
}

export function ContactFooter({ onJumpTop }: ContactFooterProps) {
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const directRepos = PROJECTS.filter((p) => p.isRepoDirect);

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
              Every shipped tool is open source on GitHub with zero cloud accounts,
              zero telemetry, and clear local quickstarts. Explore the repositories or
              try the CLIs directly from your terminal.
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
            <h3 className="contact-card__title">Shipped GitHub repositories</h3>
            <ul className="contact-repo-list">
              {directRepos.map((repo) => (
                <li key={repo.slug} className="contact-repo-item">
                  <div>
                    <div className="contact-repo-name">{repo.name}</div>
                    <div className="contact-repo-cmd">
                      {repo.cliCommand ?? repo.githubLabel}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {repo.cliCommand && (
                      <button
                        type="button"
                        className="bench-copy-btn"
                        style={{
                          background: 'var(--surface-2)',
                          color: 'var(--ink)',
                          padding: '6px 9px',
                        }}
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
                      className="action-link action-link--shell"
                      style={{ fontSize: '0.86rem' }}
                    >
                      GitHub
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
                <span>View all on GitHub</span>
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
          <div className="site-footer__id">
            {OWNER.name} · @{OWNER.handle} · ZEFA-01 Workstation
          </div>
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
            <a href="#work">The bench</a>
            <a href="#about">About</a>
            <a href={OWNER.githubUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <a
              href="https://github.com/Zefa77/foxback"
              target="_blank"
              rel="noopener noreferrer"
            >
              Foxback
            </a>
            <a
              href="https://github.com/Zefa77/lynxpace"
              target="_blank"
              rel="noopener noreferrer"
            >
              Lynxpace
            </a>
            <a
              href="https://github.com/Zefa77/ghostcheck"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ghostcheck
            </a>
            <a
              href="https://github.com/Zefa77/vocab-ai"
              target="_blank"
              rel="noopener noreferrer"
            >
              Vocab AI
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
