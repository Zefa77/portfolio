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
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  GitFork,
  Github,
  Pause,
  Play,
} from 'lucide-react';
import {
  FLAGSHIP_PROJECTS,
  OWNER,
  type HardwareSlotId,
  type ProjectItem,
} from '../data/projects';
import {
  EXPLODED_CENTER_T,
  HeroWorkstationStage,
  PIN_SPECS,
} from '../scene/HeroWorkstationStage';
import type { BeatId } from '../scene/choreography/timeline';
import type { PinnedSlotId } from '../scene/types';
import { isWebGLAvailable } from '../scene/webglSupport';
import { autocompleteInput, executeTerminalCommand } from '../terminal/commands';
import { ArchitecturePipeline } from './ArchitecturePipeline';
import { EditorialHeading } from './EditorialHeading';
import { ProjectSceneWidget } from './SceneWidgets';

export type SceneViewMode = 'demo' | 'how';

export interface StickyStageHandle {
  scrollToProgress: (p: number, opts?: { instant?: boolean }) => void;
  focusComponent: (slug: string, viewMode?: SceneViewMode) => void;
}

interface StickyStageProps {
  onOpenHowItWorks: (project: ProjectItem) => void;
}

const INITIAL_TERMINAL_LINES = [
  'It still works.',
  '> projects',
  'foxback · lynxpace · ghostcheck · vocab-ai',
  'Type a command (help, how foxback, github):',
];

const QUICK_CHIPS = ['help', 'projects', 'how foxback', 'github', 'bench'] as const;

const CLOSEUP_BEATS = new Set<BeatId>([
  'foxback',
  'lynxpace',
  'ghostcheck',
  'vocab-ai',
]);

export const StickyStage = forwardRef<StickyStageHandle, StickyStageProps>(
  function StickyStage({ onOpenHowItWorks }, ref) {
    const trackRef = useRef<HTMLElement | null>(null);
    const canvasHostRef = useRef<HTMLDivElement | null>(null);
    const nightBackdropRef = useRef<HTMLDivElement | null>(null);
    const progressBarRef = useRef<HTMLDivElement | null>(null);
    const wallTitleRef = useRef<HTMLDivElement | null>(null);
    const openingRef = useRef<HTMLDivElement | null>(null);
    const explodedDockRef = useRef<HTMLDivElement | null>(null);
    const nightOverlayRef = useRef<HTMLDivElement | null>(null);
    const screenHitboxRef = useRef<HTMLButtonElement | null>(null);
    const terminalInputRef = useRef<HTMLInputElement | null>(null);

    const sceneRefs = useRef<Map<string, HTMLElement>>(new Map());
    const pinRefs = useRef<Map<HardwareSlotId, HTMLElement>>(new Map());
    const viewTabRefs = useRef<
      Record<string, { demo: HTMLButtonElement | null; how: HTMLButtonElement | null }>
    >({});
    const stageCtrlRef = useRef<HeroWorkstationStage | null>(null);

    const [webglOk, setWebglOk] = useState(true);
    const [activeBeat, setActiveBeat] = useState<BeatId>('hero');
    const [sceneModes, setSceneModes] = useState<Record<string, SceneViewMode>>({});
    const [tourActive, setTourActive] = useState(false);
    const [termLines, setTermLines] = useState<string[]>(INITIAL_TERMINAL_LINES);
    const [termInput, setTermInput] = useState('');
    const [history, setHistory] = useState<string[]>([]);
    const [historyIdx, setHistoryIdx] = useState(-1);

    const setProjectViewMode = useCallback((slug: string, mode: SceneViewMode) => {
      setSceneModes((prev) => (prev[slug] === mode ? prev : { ...prev, [slug]: mode }));
    }, []);

    const scrollToTargetT = useCallback((targetT: number, instant = false) => {
      if (stageCtrlRef.current) {
        stageCtrlRef.current.stopAutoTour();
        stageCtrlRef.current.scrollToProgress(targetT, { instant });
      } else if (trackRef.current) {
        const top = trackRef.current.offsetTop;
        const span = Math.max(1, trackRef.current.offsetHeight - window.innerHeight);
        const reduced =
          instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({
          top: Math.round(top + targetT * span),
          behavior: reduced ? 'auto' : 'smooth',
        });
      }
    }, []);

    const focusComponentInternal = useCallback(
      (slug: string, viewMode?: SceneViewMode) => {
        const match = FLAGSHIP_PROJECTS.find((p) => p.slug === slug);
        if (!match) return;
        if (viewMode) {
          setProjectViewMode(slug, viewMode);
        }
        if (stageCtrlRef.current) {
          stageCtrlRef.current.focusComponent(slug);
        } else {
          scrollToTargetT(EXPLODED_CENTER_T);
        }
      },
      [scrollToTargetT, setProjectViewMode],
    );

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
        !explodedDockRef.current ||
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
          explodedCaptionEl: explodedDockRef.current,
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
          onBeatChange: (beat) => {
            setActiveBeat(beat);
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
        focusComponent: (slug: string, viewMode?: SceneViewMode) => {
          focusComponentInternal(slug, viewMode);
        },
      }),
      [focusComponentInternal],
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
      } else {
        scrollToTargetT(targetT);
      }
    };

    const handleCloseupSwitch = (targetSlug: string) => {
      const currentMode: SceneViewMode = sceneModes[activeBeat] ?? 'demo';
      const targetProject = FLAGSHIP_PROJECTS.find((p) => p.slug === targetSlug);
      if (!targetProject) return;
      setProjectViewMode(targetSlug, currentMode);
      if (stageCtrlRef.current) {
        stageCtrlRef.current.focusComponent(targetSlug);
      } else {
        scrollToTargetT(EXPLODED_CENTER_T);
      }
    };

    const handleViewTabKeyDown = (
      slug: string,
      currentMode: SceneViewMode,
      e: ReactKeyboardEvent<HTMLDivElement>,
    ) => {
      let nextMode: SceneViewMode | null = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        nextMode = currentMode === 'demo' ? 'how' : 'demo';
      } else if (e.key === 'Home') {
        nextMode = 'demo';
      } else if (e.key === 'End') {
        nextMode = 'how';
      }
      if (nextMode) {
        e.preventDefault();
        setProjectViewMode(slug, nextMode);
        viewTabRefs.current[slug]?.[nextMode]?.focus();
      }
    };

    const isCloseupBeat = CLOSEUP_BEATS.has(activeBeat);

    return (
      <section
        id="top"
        ref={trackRef}
        className="stage-track"
        aria-label="Zefa77 Disassembling Workstation"
      >
        <div className="stage-viewport">
          {/* Luminous Studio Day & Matte Night Backdrop */}
          <div className="stage-backdrop" aria-hidden="true">
            <div ref={nightBackdropRef} className="stage-backdrop__night" />
          </div>

          {/* Unified Centered-Left Hero Lockup: Status Pill + Zefa77 + Module Strip + CTAs */}
          <div className="stage-hero-lockup">
            <div ref={wallTitleRef} className="stage-wall-title" data-active="true">
              <div className="hero-status-pill">
                <span className="hero-status-pill__dot" aria-hidden="true" />
                <span>ZEFA-01 · 4 local-first builds · zero cloud</span>
              </div>
              <EditorialHeading
                as="h1"
                surface="obsidian"
                className="hero-wall-name"
              >
                {OWNER.handle}
              </EditorialHeading>
              <p className="hero-wall-subtitle">{OWNER.tagline}</p>
            </div>

            <div ref={openingRef} className="stage-opening" data-active="true">
              <div className="hero-module-strip" aria-label="Jump directly to a 3D build module">
                {FLAGSHIP_PROJECTS.map((project) => (
                  <button
                    key={project.slug}
                    type="button"
                    className="hero-module-chip"
                    data-project={project.slug}
                    onClick={() => focusComponentInternal(project.slug, 'demo')}
                  >
                    <span className="hero-module-chip__dot" aria-hidden="true" />
                    <span className="hero-module-chip__name">{project.shortLabel}</span>
                  </button>
                ))}
              </div>

              <div className="stage-opening__actions">
                <button
                  type="button"
                  className="studio-cta"
                  onClick={() => {
                    stageCtrlRef.current?.clearInspection();
                    stageCtrlRef.current?.scrollToProgress(EXPLODED_CENTER_T);
                  }}
                >
                  <span>Take it apart</span>
                  <ArrowUpRight size={19} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="studio-cta studio-cta--secondary"
                  onClick={() => stageCtrlRef.current?.toggleAutoTour()}
                >
                  {tourActive ? (
                    <Pause size={18} aria-hidden="true" />
                  ) : (
                    <Play size={18} aria-hidden="true" />
                  )}
                  <span>{tourActive ? 'Pause tour' : 'Auto tour'}</span>
                </button>
              </div>
              <a
                href={OWNER.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="action-link action-link--obsidian stage-opening__github"
              >
                <Github size={17} aria-hidden="true" />
                <span>github.com/{OWNER.handle}</span>
              </a>
            </div>
          </div>

          {/* 3D WebGL Canvas Mount */}
          {webglOk ? (
            <div ref={canvasHostRef} className="stage-canvas-host" />
          ) : (
            <div className="stage-fallback">
              <svg
                viewBox="0 0 420 320"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect
                  x="60"
                  y="24"
                  width="300"
                  height="182"
                  rx="16"
                  fill="#26292E"
                  stroke="#F4F1EA"
                  strokeWidth="6"
                />
                <rect x="78" y="42" width="264" height="146" rx="8" fill="#0D0E11" />
                <text
                  x="96"
                  y="112"
                  fill="#F4C97A"
                  fontFamily="Satoshi, -apple-system, sans-serif"
                  fontSize="24"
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
                  stroke="#161513"
                  strokeWidth="3"
                />
              </svg>
              <a href="#work" className="action-link action-link--studio stage-fallback__link">
                Browse all 4 builds
              </a>
            </div>
          )}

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
                data-project={pin.slug}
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
                  <span className="stage-pin__head">
                    <span className="stage-pin__title">{pin.label}</span>
                    <ArrowUpRight
                      size={18}
                      className="stage-pin__arrow"
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </div>
            ))}
          </div>

          {/* Exploded View Bottom Quick-Jump Component Dock */}
          <div
            ref={explodedDockRef}
            className="stage-exploded-dock"
            data-active="false"
            aria-label="Quick component selector"
          >
            <div className="stage-exploded-dock__items">
              {PIN_SPECS.map((pin) => (
                <button
                  key={pin.slotId}
                  type="button"
                  className="stage-exploded-dock__btn"
                  data-project={pin.slug}
                  onMouseEnter={() =>
                    stageCtrlRef.current?.setHoveredSlotFromDom(
                      pin.slotId as PinnedSlotId,
                    )
                  }
                  onMouseLeave={() =>
                    stageCtrlRef.current?.setHoveredSlotFromDom(null)
                  }
                  onFocus={() =>
                    stageCtrlRef.current?.setHoveredSlotFromDom(
                      pin.slotId as PinnedSlotId,
                    )
                  }
                  onBlur={() =>
                    stageCtrlRef.current?.setHoveredSlotFromDom(null)
                  }
                  onClick={() => handlePinInspect(pin.slug, pin.targetT)}
                >
                  <span className="stage-exploded-dock__dot" aria-hidden="true" />
                  <span className="stage-exploded-dock__name">{pin.label}</span>
                  <ArrowUpRight size={14} className="stage-exploded-dock__arrow" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          {/* Close-Up Orientation & Module Switcher Bar */}
          <nav
            className="stage-closeup-nav"
            data-active={isCloseupBeat ? 'true' : 'false'}
            aria-label="Component close-up navigation"
          >
            <button
              type="button"
              className="stage-closeup-nav__back"
              onClick={() => stageCtrlRef.current?.clearInspection()}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>All parts</span>
            </button>

            <div className="stage-closeup-nav__pills" role="group" aria-label="Switch component">
              {FLAGSHIP_PROJECTS.map((project) => (
                <button
                  key={project.slug}
                  type="button"
                  className="stage-closeup-nav__pill"
                  data-project={project.slug}
                  data-active={activeBeat === project.slug ? 'true' : 'false'}
                  aria-current={activeBeat === project.slug ? 'step' : undefined}
                  onClick={() => handleCloseupSwitch(project.slug)}
                >
                  {project.shortLabel}
                </button>
              ))}
            </div>
          </nav>

          {/* 4 Project Close-Up Inspection Scenes with In-Place Live Demo | How It Works */}
          {FLAGSHIP_PROJECTS.map((project) => {
            const viewMode: SceneViewMode = sceneModes[project.slug] ?? 'demo';
            const demoTabId = `scene-tab-${project.slug}-demo`;
            const howTabId = `scene-tab-${project.slug}-how`;
            const panelId = `scene-panel-${project.slug}`;

            return (
              <article
                key={project.slug}
                ref={(el) => {
                  if (el) sceneRefs.current.set(project.slug, el);
                  else sceneRefs.current.delete(project.slug);
                }}
                className="stage-scene"
                data-project={project.slug}
                data-active="false"
                data-view={viewMode}
                aria-label={`${project.name} close-up`}
              >
                <EditorialHeading
                  as="h2"
                  surface="obsidian"
                  className="stage-scene__title"
                >
                  {project.name}
                </EditorialHeading>
                <p className="stage-scene__lead">{project.tagline}</p>
                <p className="stage-scene__summary">{project.summary}</p>

                <div
                  className="scene-view-tabs"
                  role="tablist"
                  aria-label={`${project.name} inspection mode`}
                  onKeyDown={(e) => handleViewTabKeyDown(project.slug, viewMode, e)}
                >
                  <button
                    ref={(el) => {
                      const entry = (viewTabRefs.current[project.slug] ??= {
                        demo: null,
                        how: null,
                      });
                      entry.demo = el;
                    }}
                    id={demoTabId}
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'demo'}
                    aria-controls={panelId}
                    tabIndex={viewMode === 'demo' ? 0 : -1}
                    data-active={viewMode === 'demo' ? 'true' : 'false'}
                    className="scene-view-tab"
                    onClick={() => setProjectViewMode(project.slug, 'demo')}
                  >
                    <Activity size={15} aria-hidden="true" />
                    <span>Live Demo</span>
                  </button>
                  <button
                    ref={(el) => {
                      const entry = (viewTabRefs.current[project.slug] ??= {
                        demo: null,
                        how: null,
                      });
                      entry.how = el;
                    }}
                    id={howTabId}
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'how'}
                    aria-controls={panelId}
                    tabIndex={viewMode === 'how' ? 0 : -1}
                    data-active={viewMode === 'how' ? 'true' : 'false'}
                    className="scene-view-tab"
                    onClick={() => setProjectViewMode(project.slug, 'how')}
                  >
                    <GitFork size={15} aria-hidden="true" />
                    <span>How it works</span>
                  </button>
                </div>

                <div
                  id={panelId}
                  role="tabpanel"
                  aria-labelledby={viewMode === 'demo' ? demoTabId : howTabId}
                >
                  {viewMode === 'demo' ? (
                    <ProjectSceneWidget slug={project.slug} />
                  ) : (
                    <ArchitecturePipeline project={project} variant="compact" />
                  )}
                </div>

                <div className="stage-scene__links">
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-link action-link--obsidian"
                  >
                    <Github size={16} aria-hidden="true" />
                    <span>github.com/{project.githubLabel}</span>
                  </a>
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="action-link action-link--obsidian"
                    >
                      <ExternalLink size={15} aria-hidden="true" />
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
            <EditorialHeading
              as="h2"
              surface="night"
              className="stage-night__title"
            >
              It still works.
            </EditorialHeading>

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

          {/* Persistent Floating Pause Tour Pill */}
          {tourActive && activeBeat !== 'hero' && (
            <button
              type="button"
              className="stage-tour-pill"
              onClick={() => stageCtrlRef.current?.toggleAutoTour()}
            >
              <Pause size={14} aria-hidden="true" />
              <span>Pause tour</span>
            </button>
          )}

          {/* Minimal Scroll Progress Rail */}
          <div className="stage-progress-rail" aria-hidden="true">
            <div ref={progressBarRef} className="stage-progress-bar" />
          </div>
        </div>
      </section>
    );
  },
);
