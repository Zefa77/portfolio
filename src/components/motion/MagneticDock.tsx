import { useRef } from 'react';
import { Flame, Gauge, Radar, Sparkles } from 'lucide-react';
import { FLAGSHIP_PROJECTS } from '../../data/projects';
import { sound } from '../../lib/sound';

interface MagneticDockProps {
  activeIndex: number;
  onSelect: (index: number) => void;
}

const ICONS = [Flame, Gauge, Radar, Sparkles];

/**
 * Rauno Freiberg / macOS-style viral proximity magnification dock.
 * Updates transforms directly on DOM refs for silky 60fps with zero React re-renders.
 */
export function MagneticDock({ activeIndex, onSelect }: MagneticDockProps) {
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const mx = e.clientX;
    itemRefs.current.forEach((btn) => {
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const dist = Math.abs(mx - cx);
      const radius = 140;
      const proximity = Math.max(0, 1 - dist / radius);
      const eased = Math.cos(((1 - proximity) * Math.PI) / 2);
      const scale = 1 + eased * 0.36;
      const lift = -eased * 9;
      btn.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
    });
  };

  const handleLeave = () => {
    itemRefs.current.forEach((btn) => {
      if (!btn) return;
      btn.style.transform = 'translate3d(0, 0, 0) scale(1)';
    });
  };

  return (
    <nav
      className="mag-dock"
      aria-label="Quick tool dock"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      {FLAGSHIP_PROJECTS.map((project, idx) => {
        const Icon = ICONS[idx];
        const isActive = idx === activeIndex;
        return (
          <button
            key={project.id}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            className={`mag-dock__item ${isActive ? 'mag-dock__item--active' : ''}`}
            style={
              {
                '--d-bg': project.palette.bg,
                '--d-accent': project.palette.accent,
                '--d-ink': project.palette.ink,
              } as React.CSSProperties
            }
            onClick={() => {
              sound.playPanelSwitch(idx);
              onSelect(idx);
            }}
            aria-label={`Switch to ${project.name}`}
          >
            <Icon size={17} strokeWidth={2.2} />
            <span className="mag-dock__label">{project.name}</span>
            {isActive && <span className="mag-dock__dot" aria-hidden="true" />}
          </button>
        );
      })}
    </nav>
  );
}
