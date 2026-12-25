import type { ElementType, ReactNode } from 'react';

type HeadingSurface = 'studio' | 'shell' | 'night' | 'charcoal' | 'obsidian';

interface EditorialHeadingProps {
  as?: ElementType;
  surface: HeadingSurface;
  className?: string;
  children: ReactNode;
}

export function EditorialHeading({
  as: Tag = 'h2',
  surface,
  className = '',
  children,
}: EditorialHeadingProps) {
  return (
    <Tag
      className={`editorial-heading editorial-heading--${surface} ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}
