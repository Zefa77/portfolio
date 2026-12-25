import { useEffect, useRef, useState } from 'react';
import { KnollingBenchStage } from '../scene/KnollingBenchStage';
import { isWebGLAvailable } from '../scene/webglSupport';
import { EditorialHeading } from './EditorialHeading';

export function KnollingBench() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    if (!isWebGLAvailable()) {
      setWebglOk(false);
      return;
    }
    const host = hostRef.current;
    if (!host) return;
    const stage = new KnollingBenchStage(host);
    return () => {
      stage.dispose();
    };
  }, []);

  return (
    <section id="work" className="bench-hero" aria-labelledby="bench-heading">
      {webglOk && (
        <div
          ref={hostRef}
          className="bench-knolling"
          aria-label="Overhead studio knolling layout of every ZEFA-01 workstation component"
        />
      )}
      <div className="bench-hero__inner">
        <EditorialHeading
          as="h2"
          surface="obsidian"
          className="bench-hero__title"
        >
          <span id="bench-heading">Four local-first builds</span>
        </EditorialHeading>
        <p className="bench-hero__sub">
          Inspect each tool’s architecture, copy its CLI command, or jump straight back
          into 3D.
        </p>
      </div>
    </section>
  );
}
