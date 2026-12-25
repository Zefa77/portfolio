import { useEffect, useRef, useState } from 'react';
import { KnollingBenchStage } from '../scene/KnollingBenchStage';
import { isWebGLAvailable } from '../scene/webglSupport';
import { GradientHeading } from './GradientHeading';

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
        <GradientHeading
          as="h2"
          surface="studio"
          speed="section"
          className="bench-hero__title"
        >
          <span id="bench-heading">All 4 builds</span>
        </GradientHeading>
        <p className="bench-hero__sub">
          Foxback, Lynxpace, Ghostcheck, and Vocab AI—every local-first tool inside
          ZEFA-01. Open any row for its architecture, CLI command, and GitHub repo.
        </p>
      </div>
    </section>
  );
}
