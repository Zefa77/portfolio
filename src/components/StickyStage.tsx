import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { ExternalLink, Github, Pause, Play } from 'lucide-react';
import {
  FLAGSHIP_PROJECTS,
  OWNER,
  type HardwareSlotId,
  type ProjectItem,
} from '../data/projects';
import { HeroWorkstationStage, PIN_SPECS } from '../scene/HeroWorkstationStage';
import { isWebGLAvailable } from '../scene/webglSupport';
import { autocompleteInput, executeTerminalCommand } from '../terminal/commands';
import { GradientHeading } from './GradientHeading';
import { ProjectSceneWidget } from './SceneWidgets';

export interface StickyStageHandle {
  scrollToProgress: (p: number, opts?: { instant?: boolean }) => void;
}

interface StickyStageProps {
  onOpenHowItWorks: (project: ProjectItem) => void;
}

type SceneViewMode = 'demo' | 'how';

const INITIAL_TERMINAL_LINES = [
  'It still works.',
  '> projects',
  'foxback · lynxpace · ghostcheck · vocab-ai',
  'Type a command (help, how foxback, github):',
];

const QUICK_CHIPS = ['help', 'projects', 'how foxback', 'github', 'bench'] as const;

export const StickyStage = forwardRef<StickyStageHandle, StickyStageProps>(
  function StickyStage({ onOpenHowItWorks }, ref) {
    const trackRef = useRef<HTMLElement | null>(null);
    const canvasHostRef = useRef<HTMLDivElement | null>(null);
    const nightBackdropRef = useRef<HTMLDivElement | null>(null);
    const progressBarRef = useRef<HTMLDivElement | null>(null);
    const wallTitleRef = useRef<HTMLDivElement | null>(null);
    const openingRef = useRef<HTMLDivElement | null>(null);
    const explodedCaptionRef = useRef<HTMLParagraphElement | null>(null);
    const nightOverlayRef = useRef<HTMLDivElement | null>(null);
    const screenHitboxRef = useRef<HTMLButtonElement | null>(null);
    const terminalInputRef = useRef<HTMLInputElement | null>(null);

    const sceneRefs = useRef<Map<string, HTMLElement>>(new Map());
    const pinRefs = useRef<Map<HardwareSlotId, HTMLElement>>(new Map());
    const stageCtrlRef = useRef<HeroWorkstationStage | null>(null);

    const [webglOk, setWebglOk] = useState(true);
    const [sceneModes, setSceneModes] = useState<Record<string, SceneViewMode>>({});
    const [tourActive, setTourActive] = useState(false);
    const [termLines, setTermLines] = useState<string[]>(INITIAL_TERMINAL_LINES);
    const [termInput, setTermInput] = useState('');
    const [history, setHistory] = useState<string[]>([]);
    const [historyIdx, setHistoryIdx] = useState(-1);

    const setProjectViewMode = useCallback((slug: string, mode: SceneViewMode) => {
      setSceneModes((prev) => (prev[slug] === mode ? prev : { ...prev, [slug]: mode }));
    }, []);

    const runCommand = useCallback(
      (raw: string) => {
        const trimmed = raw.trim();
        if (!trimmed) return;
        const result = executeTerminalCommand(trimmed);

        setHistory((prev) => [trimmed, ...prev.slice(0, 24)]);
        setHistoryIdx(-1);
        setTermInput('');

        if (result.clear) {
          setTermLines(['Screen cleared. Type "help" for commands.']);
        } else {
          setTermLines((prev) => [...prev.slice(-18), `> ${trimmed}`, ...result.lines]);
        }

        if (result.openUrl) {
          window.open(result.openUrl, '_blank', 'noopener,noreferrer');
        }
        if (result.openModalProject) {
          onOpenHowItWorks(result.openModalProject);
        }
        if (result.scrollToBench) {
          const bench = document.getElementById('work');
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          bench?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        }
      },
      [onOpenHowItWorks],
    );

    const runCommandRef = useRef(runCommand);
    runCommandRef.current = runCommand;
    const termInputRef = useRef(termInput);
    termInputRef.current = termInput;
    const setProjectViewModeRef = useRef(setProjectViewMode);
    setProjectViewModeRef.current = setProjectViewMode;

    useEffect(() => {
      stageCtrlRef.current?.setTerminalState(termLines, termInput);
    }, [termLines, termInput]);

    useEffect(() => {
      if (!isWebGLAvailable()) {
        setWebglOk(false);
        return;
      }
      if (
        !trackRef.current ||
        !canvasHostRef.current ||
        !nightBackdropRef.current ||
        !progressBarRef.current ||
        !wallTitleRef.current ||
        !openingRef.current ||
        !explodedCaptionRef.current ||
        !nightOverlayRef.current ||
        !screenHitboxRef.current
      ) {
        return;
      }

      const stage = new HeroWorkstationStage(
        {
          trackEl: trackRef.current,
          canvasHostEl: canvasHostRef.current,
          nightBackdropEl: nightBackdropRef.current,
          progressBarEl: progressBarRef.current,
          wallTitleEl: wallTitleRef.current,
          openingEl: openingRef.current,
          explodedCaptionEl: explodedCaptionRef.current,
          nightOverlayEl: nightOverlayRef.current,
          screenHitboxEl: screenHitboxRef.current,
          sceneEls: sceneRefs.current,
          pinEls: pinRefs.current,
        },
        {
          onKeyTypedFrom3D: (ch) => {
            if (ch === 'ENTER' || ch === 'SHARPEN' || ch === 'RUN') {
              runCommandRef.current(termInputRef.current || 'projects');
            } else if (ch === 'BKSP') {
              setTermInput((prev) => prev.slice(0, -1));
            } else if (ch === 'ESC') {
              setTermInput('');
            } else if (ch.length === 1) {
              setTermInput((prev) => (prev + ch).slice(0, 44));
            }
          },
          onComponentClick: (slug) => {
            setProjectViewModeRef.current(slug, 'how');
          },
          onAutoTourChange: (active) => {
            setTourActive(active);
          },
          onWebGLContextLost: () => {
            setWebglOk(false);
          },
        },
      );

      stage.setTerminalState(INITIAL_TERMINAL_LINES, '');
      stageCtrlRef.current = stage;

      return () => {
        stage.dispose();
        stageCtrlRef.current = null;
      };
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        scrollToProgress: (p: number, opts?: { instant?: boolean }) => {
          if (stageCtrlRef.current) {
            stageCtrlRef.current.scrollToProgress(p, opts);
          } else if (trackRef.current) {
            const top = trackRef.current.offsetTop;
            const span = Math.max(1, trackRef.current.offsetHeight - window.innerHeight);
            window.scrollTo({
              top: Math.round(top + p * span),
              behavior: opts?.instant ? 'auto' : 'smooth',
            });
          }
        },
      }),
      [],
    );

    const handleTerminalSubmit = (e: FormEvent) => {
      e.preventDefault();
      stageCtrlRef.current?.pressKeyByCode('Enter');
      runCommand(termInput);
    };

    const handleTerminalKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
      stageCtrlRef.current?.pressKeyByCode(e.code);
      if (e.key === 'Tab') {
        e.preventDefault();
        setTermInput((prev) => autocompleteInput(prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (history.length === 0) return;
        const nextIdx = Math.min(history.length - 1, historyIdx + 1);
        setHistoryIdx(nextIdx);
        setTermInput(history[nextIdx] ?? '');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyIdx <= 0) {
          setHistoryIdx(-1);
          setTermInput('');
        } else {
          const nextIdx = historyIdx - 1;
          setHistoryIdx(nextIdx);
          setTermInput(history[nextIdx] ?? '');
        }
      }
    };

    const handlePinInspect = (slug: string, targetT: number) => {
      setProjectViewMode(slug, 'how');
      if (stageCtrlRef.current) {
        stageCtrlRef.current.focusComponent(slug);
      } else if (trackRef.current) {
        const top = trackRef.current.offsetTop;
        const span = Math.max(1, trackRef.current.offsetHeight - window.innerHeight);
        window.scrollTo({
          top: Math.round(top + targetT * span),
          behavior: 'smooth',
        });
      }
    };

    return (
      <section
        id="top"
        ref={trackRef}
        className="stage-track"
        aria-label="Zefa77 Disassembling Workstation"
      >
        <div className="stage-viewport">
          {/* Tactile Day & Night Studio Backdrop */}
          <div className="stage-backdrop" aria-hidden="true">
            <div ref={nightBackdropRef} className="stage-backdrop__night" />
          </div>

          {/* Wall Typography (behind 3D computer plane) — ONLY Zefa77 */}
          <div ref={wallTitleRef} className="stage-wall-title" data-active="true">
            <GradientHeading
              as="h1"
              surface="studio"
              speed="hero"
              className="hero-wall-name"
            >
              {OWNER.handle}
            </GradientHeading>
          </div>

          {/* 3D WebGL Canvas Mount */}
          {webglOk ? (
            <div ref={canvasHostRef} className="stage-canvas-host" />
          ) : (
            <div className="stage-fallback" aria-hidden="true">
              <svg viewBox="0 0 420 320" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect
                  x="60"
                  y="24"
                  width="300"
                  height="182"
                  rx="16"
                  fill="#26292E"
                  stroke="#F2EFE9"
                  strokeWidth="6"
                />
                <rect x="78" y="42" width="264" height="146" rx="8" fill="#0D0E11" />
                <text
                  x="98"
                  y="108"
                  fill="#F4C97A"
                  fontFamily="Space Grotesk, sans-serif"
                  fontSize="26"
                  fontWeight="700"
                >
                  Zefa77 · Scroll to inspect
                </text>
                <rect
                  x="108"
                  y="218"
                  width="204"
                  height="44"
                  rx="10"
                  fill="#17191D"
                  stroke="#D2D6DC"
                  strokeWidth="4"
                />
                <rect
                  x="74"
                  y="274"
                  width="272"
                  height="28"
                  rx="8"
                  fill="#EFECE5"
                  stroke="#16171A"
                  strokeWidth="3"
                />
              </svg>
            </div>
          )}

          {/* Hero Opening Intro + Actions */}
          <div ref={openingRef} className="stage-opening" data-active="true">
            <p className="stage-opening__lead">{OWNER.tagline}</p>
            <div className="stage-opening__actions">
              <button
                type="button"
                className="studio-cta"
                onClick={() => stageCtrlRef.current?.scrollToProgress(0.195)}
              >
                Take it apart
              </button>
              <button
                type="button"
                className="studio-cta studio-cta--secondary"
                onClick={() => stageCtrlRef.current?.toggleAutoTour()}
              >
                {tourActive ? <Pause size={15} /> : <Play size={15} />}
                <span>{tourActive ? 'Pause tour' : 'Auto tour'}</span>
              </button>
              <a
                href={OWNER.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="action-link action-link--studio"
              >
                <Github size={16} />
                <span>github.com/{OWNER.handle}</span>
              </a>
            </div>
          </div>

          {/* 4 Interactive 3D-Projected Exploded Pins */}
          <div className="stage-pins" aria-label="Exploded computer components">
            {PIN_SPECS.map((pin) => (
              <div
                key={pin.slotId}
                ref={(el) => {
                  if (el) pinRefs.current.set(pin.slotId, el);
                  else pinRefs.current.delete(pin.slotId);
                }}
                className="stage-pin"
                data-dir={pin.dir}
                data-visible="false"
                style={{ ['--stem-h' as string]: `${pin.stemPx}px` }}
              >
                <span className="stage-pin__anchor" aria-hidden="true" />
                <span className="stage-pin__stem" aria-hidden="true" />
                <button
                  type="button"
                  className="stage-pin__btn"
                  onClick={() => handlePinInspect(pin.slug, pin.targetT)}
                >
                  {pin.label}
                </button>
              </div>
            ))}
          </div>

          {/* Exploded View Bottom-Right Prompt */}
          <p
            ref={explodedCaptionRef}
            className="stage-exploded-caption"
            data-active="false"
          >
            Click any component to see how it works, or keep scrolling.
          </p>

          {/* 4 Project Close-Up Inspection Scenes with In-Place Live Demo | How It Works */}
          {FLAGSHIP_PROJECTS.map((project) => {
            const viewMode: SceneViewMode = sceneModes[project.slug] ?? 'demo';
            return (
              <article
                key={project.slug}
                ref={(el) => {
                  if (el) sceneRefs.current.set(project.slug, el);
                  else sceneRefs.current.delete(project.slug);
                }}
                className="stage-scene"
                data-active="false"
                data-view={viewMode}
                aria-label={`${project.name} close-up`}
              >
                <GradientHeading
                  as="h2"
                  surface="studio"
                  speed="section"
                  className="stage-scene__title"
                >
                  {project.name}
                </GradientHeading>
                <p className="stage-scene__lead">{project.tagline}</p>

                <div
                  className="scene-view-tabs"
                  role="tablist"
                  aria-label={`${project.name} inspection mode`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'demo'}
                    data-active={viewMode === 'demo' ? 'true' : 'false'}
                    className={`scene-view-tab ${
                      viewMode === 'demo' ? 'scene-view-tab--active' : ''
                    }`}
                    onClick={() => setProjectViewMode(project.slug, 'demo')}
                  >
                    <span className="scene-view-tab__dot" aria-hidden="true" />
                    <span>Live Demo</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'how'}
                    data-active={viewMode === 'how' ? 'true' : 'false'}
                    className={`scene-view-tab ${
                      viewMode === 'how' ? 'scene-view-tab--active' : ''
                    }`}
                    onClick={() => setProjectViewMode(project.slug, 'how')}
                  >
                    <span className="scene-view-tab__dot" aria-hidden="true" />
                    <span>How it works</span>
                  </button>
                </div>

                {viewMode === 'demo' ? (
                  <ProjectSceneWidget slug={project.slug} />
                ) : (
                  <div
                    className="scene-how-panel"
                    role="tabpanel"
                    aria-label={`How ${project.name} works`}
                  >
                    <div className="scene-how-panel__head">
                      <h3 className="scene-how-panel__title">How it works</h3>
                      <span className="scene-how-panel__stack">
                        {project.stack.slice(0, 4).join(' / ')}
                      </span>
                    </div>
                    <ol className="scene-how-steps">
                      {project.howItWorks.map((step, i) => (
                        <li key={step.title} className="scene-how-step">
                          <span className="scene-how-step__num">0{i + 1}</span>
                          <div>
                            <h4 className="scene-how-step__title">{step.title}</h4>
                            <code className="scene-how-step__file">{step.fileRef}</code>
                            <p className="scene-how-step__detail">{step.detail}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                    {project.cliCommand && (
                      <div className="scene-how-panel__cli">
                        <span>$ {project.cliCommand}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="stage-scene__links">
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-link action-link--studio"
                  >
                    <Github size={16} />
                    <span>github.com/{project.githubLabel}</span>
                  </a>
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="action-link action-link--studio"
                    >
                      <ExternalLink size={15} />
                      <span>{project.liveLabel ?? 'Live site'}</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}

          {/* Clickable Screen Hitbox in Night Mode */}
          <button
            ref={screenHitboxRef}
            type="button"
            className="stage-screen-hitbox"
            data-active="false"
            aria-label="Focus interactive ZEFA-01 workstation terminal"
            onClick={() => terminalInputRef.current?.focus()}
          />

          {/* Night Reassembly Interactive Terminal Side Control */}
          <div ref={nightOverlayRef} className="stage-night" data-active="false">
            <GradientHeading
              as="h2"
              surface="night"
              speed="section"
              className="stage-night__title"
            >
              It still works.
            </GradientHeading>
            <p className="stage-night__copy">
              Type a command or click the 3D keys directly. Keep scrolling for the
              full breakdown.
            </p>

            <div className="stage-night__chips">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className="mini-btn"
                  onClick={() => {
                    stageCtrlRef.current?.pressKeyByCode('Enter');
                    runCommand(chip);
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>

            <form className="stage-night__input-bar" onSubmit={handleTerminalSubmit}>
              <span className="stage-night__prompt" aria-hidden="true">
                &gt;
              </span>
              <input
                ref={terminalInputRef}
                type="text"
                className="stage-night__input"
                value={termInput}
                onChange={(e) => setTermInput(e.target.value)}
                onKeyDown={handleTerminalKeyDown}
                placeholder="help · how foxback · github"
                aria-label="ZEFA-01 terminal command input"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="send"
              />
            </form>
          </div>

          {/* Minimal Scroll Progress Rail */}
          <div className="stage-progress-rail" aria-hidden="true">
            <div ref={progressBarRef} className="stage-progress-bar" />
          </div>
        </div>
      </section>
    );
  },
);
