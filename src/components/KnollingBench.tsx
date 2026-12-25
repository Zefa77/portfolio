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
        <div className="bench-hero__spectrum" aria-hidden="true">
          <span className="bench-hero__dot" data-project="foxback" />
          <span className="bench-hero__dot" data-project="lynxpace" />
          <span className="bench-hero__dot" data-project="ghostcheck" />
          <span className="bench-hero__dot" data-project="vocab-ai" />
        </div>
        <EditorialHeading
          as="h2"
          surface="obsidian"
          className="bench-hero__title"
        >
          <span id="bench-heading">Four local-first builds</span>
        </EditorialHeading>
        <p className="bench-hero__sub">
          Every app runs offline on your own machine—zero accounts, zero
          telemetry, and zero cloud lock-in.
        </p>
      </div>
    </section>
  );
}
