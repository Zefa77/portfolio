import { useCallback, useEffect, useState } from 'react';
import { Topbar } from './components/Topbar';
import { OpeningIntro } from './components/OpeningIntro';
import { FlagshipDeck } from './components/FlagshipDeck';
import { KineticFooter } from './components/KineticFooter';
import { sound } from './lib/sound';

export function App() {
  const [soundOn, setSoundOn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bootKey, setBootKey] = useState(0);
  const [selectedDeckIndex, setSelectedDeckIndex] = useState<number | undefined>(undefined);

  const setTone = useCallback((tone: 'dark' | 'light') => {
    if (document.documentElement.dataset.tone !== tone) {
      document.documentElement.dataset.tone = tone;
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);

      const deck = document.getElementById('deck');
      const footer = document.getElementById('contact');
      if (footer && footer.getBoundingClientRect().top <= 48) {
        setTone('dark');
      } else if (deck && deck.getBoundingClientRect().top <= 48) {
        setTone('light');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [setTone]);

  const handleToggleSound = () => {
    const next = !soundOn;
    sound.setEnabled(next);
    setSoundOn(next);
  };

  const handleSkipIntro = useCallback(() => {
    setTone('light');
    const deck = document.getElementById('deck');
    if (deck) {
      deck.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [setTone]);

  const handleReplayBoot = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => {
      setBootKey((k) => k + 1);
    }, 350);
  };

  return (
    <>
      <Topbar
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        scrolled={scrolled}
        onBrandClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      />

      <main>
        <OpeningIntro
          bootKey={bootKey}
          onSkip={handleSkipIntro}
          onToneChange={setTone}
          onSelectProject={(idx) => setSelectedDeckIndex(idx)}
        />
        <FlagshipDeck externalIndex={selectedDeckIndex} />
      </main>

      <KineticFooter onReplayBoot={handleReplayBoot} />
    </>
  );
}

export default App;
