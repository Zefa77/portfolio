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
        ZEFA-01 // @{OWNER.handle}
      </a>
      <nav className="top-nav__links" aria-label="Primary navigation">
        <a href="#work" className="top-nav__link">
          Work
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
        <a href="#contact" className="top-nav__link">
          Connect
        </a>
      </nav>
    </header>
  );
}
