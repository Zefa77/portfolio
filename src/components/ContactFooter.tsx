import { useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Github,
} from 'lucide-react';
import { OWNER, PROJECTS } from '../data/projects';

interface ContactFooterProps {
  onJumpTop: () => void;
}

export function ContactFooter({ onJumpTop }: ContactFooterProps) {
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => {
        setCopiedCmd((prev) => (prev === cmd ? null : prev));
      }, 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const quickstarts = PROJECTS.filter((p) => Boolean(p.cliCommand));

  return (
    <>
      <section
        id="contact"
        className="contact-section"
        aria-labelledby="contact-heading"
      >
        <div className="contact-inner">
          <div className="contact-spotlight">
            <div className="contact-header">
              <h2 id="contact-heading" className="contact-title">
                Run it locally.
              </h2>
              <p className="contact-lead">
                Every build is open-source and runs offline on your machine—copy
                a quickstart command below or explore the full repositories.
              </p>

              <div className="contact-actions">
                <a
                  href={OWNER.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cta-btn cta-btn--amber"
                >
                  <Github size={17} aria-hidden="true" />
                  <span>Explore on GitHub</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
                <a
                  href={OWNER.pagesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cta-btn cta-btn--glass"
                >
                  <ExternalLink size={16} aria-hidden="true" />
                  <span>Live Hub</span>
                </a>
              </div>
            </div>

            <div className="contact-cli-deck">
              <p className="contact-cli-deck__label">One-click local quickstarts</p>
              <div
                className="contact-cli-grid"
                aria-label="One-click local quickstart commands"
              >
                {quickstarts.map((repo) => {
                  const cmd = repo.cliCommand!;
                  const isCopied = copiedCmd === cmd;
                  return (
                    <button
                      key={repo.slug}
                      type="button"
                      className="contact-cli-card"
                      data-project={repo.slug}
                      data-copied={isCopied ? 'true' : 'false'}
                      onClick={() => copyCommand(cmd)}
                      aria-label={`Copy ${repo.name} quickstart command: ${cmd}`}
                    >
                      <span className="contact-cli-card__top">
                        <span className="contact-cli-card__meta">
                          <span
                            className="contact-cli-card__dot"
                            aria-hidden="true"
                          />
                          <span className="contact-cli-card__name">
                            {repo.shortLabel}
                          </span>
                          <span className="contact-cli-card__role">
                            {repo.pinSubtitle}
                          </span>
                        </span>
                        <span className="contact-cli-card__status">
                          {isCopied ? (
                            <>
                              <Check size={13} aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </span>
                      </span>
                      <code className="contact-cli-card__cmd">
                        <span
                          className="contact-cli-card__prompt"
                          aria-hidden="true"
                        >
                          $
                        </span>{' '}
                        {cmd}
                      </code>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <div className="site-footer__brand">
            <span className="site-footer__brand-dot" aria-hidden="true" />
            <span className="site-footer__id">{OWNER.handle}</span>
          </div>

          <nav className="site-footer__links" aria-label="Footer navigation">
            <a
              href="#top"
              className="site-footer__link site-footer__top-link"
              onClick={(e) => {
                e.preventDefault();
                onJumpTop();
              }}
            >
              <span>Reassemble</span>
              <ArrowUp size={14} aria-hidden="true" />
            </a>
            <span className="site-footer__sep" aria-hidden="true">
              ·
            </span>
            <a href="#work" className="site-footer__link">
              Builds
            </a>
            <span className="site-footer__sep" aria-hidden="true">
              ·
            </span>
            <a href="#about" className="site-footer__link">
              About
            </a>
            <span className="site-footer__sep" aria-hidden="true">
              ·
            </span>
            <a
              href={OWNER.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="site-footer__link"
            >
              GitHub
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
}
