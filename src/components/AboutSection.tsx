import { Github, ExternalLink } from 'lucide-react';
import { OWNER } from '../data/projects';
import { GradientHeading } from './GradientHeading';

export function AboutSection() {
  return (
    <section id="about" className="about-section" aria-labelledby="about-heading">
      <div className="about-grid">
        <div>
          <GradientHeading
            as="h2"
            surface="shell"
            speed="section"
            className="about-title"
          >
            <span id="about-heading">{OWNER.handle}</span>
          </GradientHeading>
        </div>

        <div>
          <p className="about-lead">{OWNER.bioParagraphs[0]}</p>
          <p className="about-prose">{OWNER.bioParagraphs[1]}</p>
          <p className="about-prose">{OWNER.bioParagraphs[2]}</p>

          <ul className="pillars-list" aria-label="Core engineering areas">
            {OWNER.pillars.map((pillar) => (
              <li key={pillar.title} className="pillar-row">
                <div className="pillar-row__title">{pillar.title}</div>
                <p className="pillar-row__desc">{pillar.description}</p>
              </li>
            ))}
          </ul>

          <dl className="stack-dl" aria-label="Technology stack">
            {OWNER.stackLedger.map((entry) => (
              <div key={entry.tech} className="stack-dl__row">
                <dt>{entry.tech}</dt>
                <dd>{entry.role}</dd>
              </div>
            ))}
          </dl>

          <div className="about-actions">
            <a
              href={OWNER.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="action-link action-link--shell"
            >
              <Github size={16} />
              <span>github.com/{OWNER.handle}</span>
            </a>
            <a
              href={OWNER.pagesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="action-link action-link--shell"
            >
              <ExternalLink size={16} />
              <span>zefa77.github.io</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
