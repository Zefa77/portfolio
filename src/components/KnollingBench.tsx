import { useEffect, useRef, useState } from 'react';
import { PROJECTS } from '../data/projects';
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
          <span id="bench-heading">The rest of the bench</span>
        </GradientHeading>
        <p className="bench-hero__sub">
          All {PROJECTS.length} local-first builds—from the five modules inside ZEFA-01
          to the rest of the workbench. Click any row to read how it works under the hood
          or jump straight to GitHub.
        </p>
      </div>
    </section>
  );
}
