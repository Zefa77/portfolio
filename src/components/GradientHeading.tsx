import type { ElementType, ReactNode } from 'react';

type HeadingSurface = 'studio' | 'shell' | 'night' | 'charcoal';
type HeadingSpeed = 'hero' | 'section' | 'accordion';

interface GradientHeadingProps {
  as?: ElementType;
  surface: HeadingSurface;
  speed?: HeadingSpeed;
  className?: string;
  children: ReactNode;
}

export function GradientHeading({
  as: Tag = 'h2',
  surface,
  className = '',
  children,
}: GradientHeadingProps) {
  return (
    <Tag
      className={`editorial-heading editorial-heading--${surface} ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}
