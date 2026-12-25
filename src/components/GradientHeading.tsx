import { useEffect, useRef, type ElementType, type ReactNode } from 'react';

type GradientSurface = 'studio' | 'shell' | 'night';
type GradientSpeed = 'hero' | 'section' | 'accordion';

interface GradientHeadingProps {
  as?: ElementType;
  surface: GradientSurface;
  speed?: GradientSpeed;
  className?: string;
  children: ReactNode;
}

let sharedObserver: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return null;
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          el.dataset.inview = entry.isIntersecting ? 'true' : 'false';
        }
      },
      { rootMargin: '60px 0px' },
    );
  }
  return sharedObserver;
}

export function GradientHeading({
  as: Tag = 'h2',
  surface,
  speed = 'section',
  className = '',
  children,
}: GradientHeadingProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = getObserver();
    if (!obs) {
      el.dataset.inview = 'true';
      return;
    }
    obs.observe(el);
    return () => {
      obs.unobserve(el);
    };
  }, []);

  return (
    <Tag
      ref={ref}
      data-inview="true"
      className={`title-gradient title-gradient--${surface} title-gradient--${speed} ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}
