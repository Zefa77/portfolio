import {
  CheckCircle2,
  Cpu,
  Layers,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { OWNER } from '../data/projects';

const PILLAR_ICONS = [Cpu, ShieldCheck, CheckCircle2] as const;
const PILLAR_TONES = ['cyan', 'emerald', 'violet'] as const;

const STACK_ICONS = [Terminal, Layers, Sparkles] as const;
const STACK_TONES = ['coral', 'cyan', 'violet'] as const;

export function AboutSection() {
  return (
    <section id="about" className="about-section" aria-labelledby="about-heading">
      <div className="about-inner">
        <header className="about-header">
          <h2 id="about-heading" className="about-title">
            {OWNER.aboutHeadline}
          </h2>
          <p className="about-lead">{OWNER.bioLead}</p>
        </header>

        <ul className="pillars-grid" aria-label="Core engineering principles">
          {OWNER.pillars.map((pillar, i) => {
            const Icon = PILLAR_ICONS[i] ?? Cpu;
            const tone = PILLAR_TONES[i] ?? 'cyan';
            return (
              <li key={pillar.title} className="pillar-card" data-tone={tone}>
                <div className="pillar-card__icon-badge" aria-hidden="true">
                  <Icon size={20} strokeWidth={1.9} />
                </div>
                <h3 className="pillar-card__title">{pillar.title}</h3>
                <p className="pillar-card__desc">{pillar.description}</p>
              </li>
            );
          })}
        </ul>

        <div className="stack-showcase" aria-labelledby="stack-heading">
          <h3 id="stack-heading" className="stack-showcase__heading">
            Core stack &amp; tooling
          </h3>
          <div className="stack-groups-grid">
            {OWNER.stackGroups.map((group, i) => {
              const Icon = STACK_ICONS[i] ?? Terminal;
              const tone = STACK_TONES[i] ?? 'coral';
              return (
                <div
                  key={group.category}
                  className="stack-group-card"
                  data-tone={tone}
                >
                  <div className="stack-group-card__head">
                    <span className="stack-group-card__icon" aria-hidden="true">
                      <Icon size={15} strokeWidth={2} />
                    </span>
                    <h4 className="stack-group-card__title">{group.category}</h4>
                  </div>
                  <ul className="stack-pill-list" aria-label={group.category}>
                    {group.items.map((item) => (
                      <li key={item} className="stack-pill">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
