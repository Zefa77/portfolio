import { useEffect, useState } from 'react';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*';

interface ScrambleTextProps {
  text: string;
  triggerKey: string | number;
  className?: string;
}

/**
 * Cryptographic kinetic text morph — smoothly decrypts characters over 260ms
 * when switching projects, respecting prefers-reduced-motion.
 */
export function ScrambleText({ text, triggerKey, className }: ScrambleTextProps) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(text);
      return;
    }

    let rafId = 0;
    const duration = 260;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const lockedCount = Math.floor(progress * text.length);

      let out = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === ' ' || i < lockedCount) {
          out += ch;
        } else {
          out += GLYPHS[Math.floor((now * 0.04 + i * 7) % GLYPHS.length)];
        }
      }
      setDisplay(out);

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(text);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [text, triggerKey]);

  return <span className={className}>{display}</span>;
}
