import { sound } from '../lib/sound';

interface TopbarProps {
  soundOn: boolean;
  onToggleSound: () => void;
  scrolled: boolean;
  onBrandClick: () => void;
}

export function Topbar({
  soundOn,
  onToggleSound,
  scrolled,
  onBrandClick,
}: TopbarProps) {
  return (
    <header className={`topbar ${scrolled ? 'topbar--scrolled' : ''}`}>
      <button
        type="button"
        className="topbar__brand pressable"
        onClick={() => {
          sound.playTick(540);
          onBrandClick();
        }}
        aria-label="Scroll to top"
      >
        zefa77
      </button>

      <div className="topbar__right">
        <button
          type="button"
          className="topbar__sound pressable"
          aria-pressed={soundOn}
          onClick={onToggleSound}
        >
          <span className="topbar__bars" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span>Sound</span>
        </button>

        <a
          className="topbar__link"
          href="https://github.com/Zefa77"
          target="_blank"
          rel="noreferrer"
          onClick={() => sound.playTick(680)}
        >
          GitHub
        </a>
      </div>
    </header>
  );
}
