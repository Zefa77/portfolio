import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flame, Gauge, Radar, Sparkles } from 'lucide-react';
import { FLAGSHIP_PROJECTS, type FlagshipProject } from '../../data/projects';
import { sound } from '../../lib/sound';

interface DynamicSwitcherProps {
  activeIndex: number;
  onSelect: (index: number) => void;
}

const META: Record<
  FlagshipProject['id'],
  { color: string; short: string; icon: typeof Flame }
> = {
  foxback: { color: '#F97316', short: 'Smoke detector · 5 agents', icon: Flame },
  lynxpace: { color: '#56B4FF', short: 'ETA speedometer · 23.0s MAE', icon: Gauge },
  ghostcheck: { color: '#14B8A6', short: '550+ OSINT · 127.0.0.1', icon: Radar },
  'vocab-ai': { color: '#7C3AED', short: 'Qwen3.5-0.8B · -55% PPL', icon: Sparkles },
};

/**
 * Centered Viral X Dynamic-Island × Proximity Magnification Switcher:
 * - Cosine proximity magnification & lift on pointer sweep (direct DOM refs, 60fps, 0 re-renders)
 * - Dynamic Island floating preview tooltip pill on hover
 * - Color-matched active specular ring & tactile spring press
 */
export function DynamicSwitcher({ activeIndex, onSelect }: DynamicSwitcherProps) {
  const tileRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const mx = e.clientX;
    tileRefs.current.forEach((btn) => {
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const dist = Math.abs(mx - cx);
      const radius = 155;
      const p = Math.max(0, 1 - dist / radius);
      const eased = Math.cos(((1 - p) * Math.PI) / 2);
      const scale = 1 + eased * 0.26;
      const lift = -eased * 10;
      btn.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
    });
  };

  const handlePointerLeave = () => {
    setHoveredIdx(null);
    tileRefs.current.forEach((btn) => {
      if (!btn) return;
      btn.style.transform = 'translate3d(0, 0, 0) scale(1)';
    });
  };

  const previewProject =
    hoveredIdx !== null ? FLAGSHIP_PROJECTS[hoveredIdx] : FLAGSHIP_PROJECTS[activeIndex];
  const previewMeta = META[previewProject.id];

  return (
    <div className="island-wrap">
      {/* Dynamic Island live status whisper above the dock */}
      <div
        key={previewProject.id}
        className="island-whisper"
        aria-live="polite"
      >
        <span
          className="island-whisper__dot"
          style={{ background: previewMeta.color, boxShadow: `0 0 10px ${previewMeta.color}` }}
          aria-hidden="true"
        />
        <strong>{previewProject.name}</strong>
        <span className="island-whisper__sep" aria-hidden="true">·</span>
        <span>{previewMeta.short}</span>
      </div>

      {/* Main centered interactive capsule */}
      <nav
        className="island-dock"
        role="tablist"
        aria-label="Switch project"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <button
          type="button"
          className="island-nudge pressable"
          aria-label="Previous project"
          onClick={() => onSelect(activeIndex - 1)}
        >
          <ArrowLeft size={15} strokeWidth={2.4} />
        </button>

        <div className="island-tiles">
          {FLAGSHIP_PROJECTS.map((proj, idx) => {
            const meta = META[proj.id];
            const Icon = meta.icon;
            const isActive = idx === activeIndex;

            return (
              <button
                key={proj.id}
                ref={(el) => {
                  tileRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`island-tile ${isActive ? 'island-tile--active' : ''}`}
                style={{ '--tile-color': meta.color } as React.CSSProperties}
                onMouseEnter={() => {
                  setHoveredIdx(idx);
                  sound.playTick(560 + idx * 65);
                }}
                onFocus={() => setHoveredIdx(idx)}
                onClick={() => onSelect(idx)}
              >
                <span className="island-tile__icon">
                  <Icon size={18} strokeWidth={2.3} />
                </span>
                <span className="island-tile__name">{proj.name}</span>
                {isActive && <span className="island-tile__indicator" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="island-nudge pressable"
          aria-label="Next project"
          onClick={() => onSelect(activeIndex + 1)}
        >
          <ArrowRight size={15} strokeWidth={2.4} />
        </button>
      </nav>
    </div>
  );
}
