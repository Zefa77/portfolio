import { OWNER } from '../data/projects';

interface TopBarProps {
  onJumpTop: () => void;
}

export function TopBar({ onJumpTop }: TopBarProps) {
  return (
    <header className="top-nav">
      <a
        href="#top"
        className="top-nav__brand"
        onClick={(e) => {
          e.preventDefault();
          onJumpTop();
        }}
      >
        <span className="top-nav__brand-mark" aria-hidden="true" />
        <span>{OWNER.handle}</span>
      </a>
      <nav className="top-nav__links" aria-label="Primary navigation">
        <a href="#work" className="top-nav__link">
          Builds
        </a>
        <a href="#about" className="top-nav__link">
          About
        </a>
        <a
          href={OWNER.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="top-nav__link"
        >
          GitHub
        </a>
      </nav>
    </header>
  );
}
