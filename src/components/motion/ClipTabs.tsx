import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';

export interface ClipTabItem<T extends string> {
  id: T;
  label: string;
  icon: React.ReactNode;
}

interface ClipTabsProps<T extends string> {
  items: ClipTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
}

/**
 * Emil Kowalski's viral X clip-path tab indicator:
 * Duplicates the tab list as an inverted overlay and animates `clip-path: inset(...)`
 * so the background pill and inverted text color stay in mathematically perfect sync.
 */
export function ClipTabs<T extends string>({
  items,
  value,
  onChange,
}: ClipTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [clip, setClip] = useState('inset(0 66% 0 0 round 999px)');

  const updateClip = () => {
    const container = containerRef.current;
    const idx = items.findIndex((i) => i.id === value);
    const activeBtn = btnRefs.current[idx];
    if (!container || !activeBtn) return;

    const cRect = container.getBoundingClientRect();
    const bRect = activeBtn.getBoundingClientRect();
    if (cRect.width === 0) return;

    const leftPct = ((bRect.left - cRect.left) / cRect.width) * 100;
    const rightPct = ((cRect.right - bRect.right) / cRect.width) * 100;
    setClip(
      `inset(2px ${Math.max(0, rightPct).toFixed(2)}% 2px ${Math.max(0, leftPct).toFixed(2)}% round 999px)`
    );
  };

  useLayoutEffect(updateClip, [value, items]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(updateClip);
    ro.observe(container);
    return () => ro.disconnect();
  }, [value, items]);

  return (
    <div ref={containerRef} className="clip-tabs" role="tablist" aria-label="Tool view mode">
      {/* Base layer */}
      <div className="clip-tabs__row">
        {items.map((item, idx) => (
          <button
            key={item.id}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={item.id === value}
            className="clip-tabs__btn pressable"
            onClick={() => {
              sound.playTick(640 + idx * 90);
              onChange(item.id);
            }}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Inverted clipped overlay — liquid optical color morph */}
      <div
        className="clip-tabs__overlay"
        aria-hidden="true"
        style={{ clipPath: clip }}
      >
        {items.map((item) => (
          <div key={item.id} className="clip-tabs__btn clip-tabs__btn--inv">
            {item.icon}
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
