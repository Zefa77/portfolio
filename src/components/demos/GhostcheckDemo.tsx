import { useEffect, useRef, useState } from 'react';
import { Check, Code2, Lock, Radar, Search } from 'lucide-react';
import { sound } from '../../lib/sound';

interface ScanHit {
  site: string;
  category: string;
  url: string;
  ms: number;
  found: boolean;
}

const PRESET_HANDLES = ['zefa77', 'gretzky_dev', 'local_builder'] as const;

function buildHits(handle: string): ScanHit[] {
  const clean = handle.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'zefa77';
  return [
    { site: 'GitHub', category: 'Code', url: `github.com/${clean}`, ms: 42, found: true },
    { site: 'npm', category: 'Registry', url: `npmjs.com/~${clean}`, ms: 61, found: true },
    { site: 'Hacker News', category: 'Forum', url: `news.ycombinator.com/user?id=${clean}`, ms: 88, found: true },
    { site: 'OpenPGP', category: 'Keyring', url: `keys.openpgp.org/${clean}`, ms: 104, found: clean.length % 2 === 0 },
    { site: 'Gravatar', category: 'Identity', url: `gravatar.com/${clean}`, ms: 73, found: true },
    { site: 'PyPI', category: 'Registry', url: `pypi.org/user/${clean}`, ms: 95, found: clean !== 'local_builder' },
  ];
}

export function GhostcheckDemo() {
  const [query, setQuery] = useState('zefa77');
  const [revealed, setRevealed] = useState<ScanHit[]>(() => buildHits('zefa77'));
  const [scanning, setScanning] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const timersRef = useRef<number[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const countRef = useRef(5);

  const confirmedCount = revealed.filter((r) => r.found).length;
  countRef.current = confirmedCount;

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  // 60fps 3D-projected orbital constellation canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();

    let rot = 0;
    let rafId = 0;

    const nodes = Array.from({ length: 14 }, (_, i) => ({
      theta: (i / 14) * Math.PI * 2,
      phi: ((i * 53) % 100) / 100 * Math.PI - Math.PI / 2,
      r: 36 + (i % 3) * 14,
    }));

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      ctx.clearRect(0, 0, w, h);
      rot += 0.012;

      // Tilted orbital rings
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.16)';
      ctx.lineWidth = 1 * dpr;
      [0.34, 0.56].forEach((scale, idx) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * scale * 0.5, h * scale * 0.42, idx * 0.45, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Center core
      ctx.fillStyle = '#C084FC';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5 * dpr, 0, Math.PI * 2);
      ctx.fill();

      // Projected 3D satellite nodes
      const activeTotal = countRef.current;
      nodes.forEach((n, idx) => {
        const a = n.theta + rot * (idx % 2 === 0 ? 1 : -0.7);
        const x = cx + Math.cos(a) * n.r * 2.2 * dpr;
        const y = cy + Math.sin(a) * Math.cos(n.phi) * n.r * 0.72 * dpr;
        const isHit = idx < activeTotal * 2;

        ctx.strokeStyle = isHit ? 'rgba(0, 245, 212, 0.25)' : 'rgba(192, 132, 252, 0.1)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.fillStyle = isHit ? '#00F5D4' : '#7C6FA6';
        ctx.beginPath();
        ctx.arc(x, y, (isHit ? 2.8 : 1.8) * dpr, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const runScan = (targetHandle: string) => {
    const clean = targetHandle.trim() || 'zefa77';
    setQuery(clean);
    setShowJson(false);
    clearTimers();
    setRevealed([]);
    setScanning(true);
    sound.playTick(560);

    const all = buildHits(clean);
    all.forEach((hit, idx) => {
      const id = window.setTimeout(() => {
        setRevealed((prev) => [...prev, hit]);
        sound.playTick(520 + idx * 55);
        if (idx === all.length - 1) {
          setScanning(false);
        }
      }, 130 + idx * 140);
      timersRef.current.push(id);
    });
  };

  return (
    <div className="demo-card demo-ghostcheck">
      <div className="demo-bar">
        <div className="demo-bar__left">
          <Radar size={13} className={scanning ? 'ghost-spin' : ''} />
          <span className="demo-mono">127.0.0.1:4190 · 550+ adapters</span>
        </div>
        <span className="ghost-privacy">
          <Lock size={10} />
          Zero DB
        </span>
      </div>

      {/* Live 3D-projected orbital constellation */}
      <div className="ghost-orbit-wrap">
        <canvas ref={canvasRef} className="ghost-orbit-canvas" aria-hidden="true" />
        <span className="ghost-orbit-badge tabular">{confirmedCount} confirmed</span>
      </div>

      <form
        className="ghost-form"
        onSubmit={(e) => {
          e.preventDefault();
          runScan(query);
        }}
      >
        <Search size={13} className="ghost-form__icon" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Audit handle..."
          aria-label="Username to scan"
          className="ghost-input"
          autoCapitalize="none"
          autoCorrect="off"
        />
        <button type="submit" className="ghost-scan-btn pressable">
          {scanning ? 'Scanning…' : 'Scan'}
        </button>
      </form>

      <div className="demo-controls">
        {PRESET_HANDLES.map((h) => (
          <button
            key={h}
            type="button"
            className={`demo-chip demo-chip--ghost pressable ${
              query === h ? 'demo-chip--active-ghost' : ''
            }`}
            onClick={() => runScan(h)}
          >
            @{h}
          </button>
        ))}
        <button
          type="button"
          className="ghost-json-toggle pressable"
          onClick={() => {
            sound.playTick(700);
            setShowJson((v) => !v);
          }}
        >
          <Code2 size={12} />
          <span>{showJson ? 'Cards' : 'JSON'}</span>
        </button>
      </div>

      {showJson ? (
        <pre className="ghost-json">
          {JSON.stringify(
            {
              target: query,
              host: '127.0.0.1',
              confirmed: confirmedCount,
              hits: revealed.filter((r) => r.found).map((r) => r.url),
            },
            null,
            2
          )}
        </pre>
      ) : (
        <div className="ghost-grid" aria-live="polite">
          {revealed.map((hit) => (
            <div
              key={hit.site}
              className={`ghost-hit ${hit.found ? 'ghost-hit--found' : 'ghost-hit--miss'}`}
            >
              <div className="ghost-hit__top">
                <strong>{hit.site}</strong>
                <span className="tabular">{hit.ms}ms</span>
              </div>
              <div className="ghost-hit__url">
                {hit.found ? (
                  <>
                    <Check size={11} />
                    <span>{hit.url}</span>
                  </>
                ) : (
                  <span>No public match</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
