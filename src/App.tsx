import { useRef, useState } from 'react';
import type { ProjectItem } from './data/projects';
import { TopBar } from './components/TopBar';
import { StickyStage, type StickyStageHandle } from './components/StickyStage';
import { KnollingBench } from './components/KnollingBench';
import { ProjectShowcase } from './components/ProjectShowcase';
import { AboutSection } from './components/AboutSection';
import { ContactFooter } from './components/ContactFooter';
import { HowItWorksModal } from './components/HowItWorksModal';

export function App() {
  const stageRef = useRef<StickyStageHandle | null>(null);
  const [modalProject, setModalProject] = useState<ProjectItem | null>(null);

  const handleJumpTop = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  const handleInspectIn3D = (slug: string) => {
    stageRef.current?.focusComponent(slug, 'how');
  };

  return (
    <>
      <TopBar onJumpTop={handleJumpTop} />
      <main>
        <StickyStage ref={stageRef} onOpenHowItWorks={setModalProject} />
        <KnollingBench />
        <ProjectShowcase onInspectIn3D={handleInspectIn3D} />
        <AboutSection />
        <ContactFooter onJumpTop={handleJumpTop} />
      </main>
      <HowItWorksModal project={modalProject} onClose={() => setModalProject(null)} />
    </>
  );
}

export default App;
