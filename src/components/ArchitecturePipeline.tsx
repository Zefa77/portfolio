import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  FileCode2,
} from 'lucide-react';
import type { ProjectItem } from '../data/projects';

export type ArchitecturePipelineVariant = 'compact' | 'wide' | 'modal';

interface ArchitecturePipelineProps {
  project: ProjectItem;
  variant: ArchitecturePipelineVariant;
  onInspectIn3D?: (slug: string) => void;
}

export function ArchitecturePipeline({
  project,
  variant,
  onInspectIn3D,
}: ArchitecturePipelineProps) {
  const uid = useId();
  const [activeIdx, setActiveIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Reset to step 0 whenever the active project changes
  useEffect(() => {
    setActiveIdx(0);
    setCopied(false);
  }, [project.slug]);

  const steps = project.howItWorks;
  const safeIdx = Math.min(activeIdx, Math.max(0, steps.length - 1));
  const activeStep = steps[safeIdx];

  const handleCopyCli = async () => {
    if (!project.cliCommand) return;
    try {
      await navigator.clipboard.writeText(project.cliCommand);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable on restricted origins
    }
  };

  const selectStepWithFocus = (nextIdx: number) => {
    setActiveIdx(nextIdx);
    tabRefs.current[nextIdx]?.focus();
  };

  const handleStepKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (steps.length === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectStepWithFocus((safeIdx + 1) % steps.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectStepWithFocus((safeIdx - 1 + steps.length) % steps.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      selectStepWithFocus(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      selectStepWithFocus(steps.length - 1);
    }
  };

  const handlePanelKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || steps.length === 0) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % steps.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIdx((prev) => (prev - 1 + steps.length) % steps.length);
    }
  };

  const goPrev = () => {
    setActiveIdx((prev) => (prev - 1 + steps.length) % steps.length);
  };

  const goNext = () => {
    setActiveIdx((prev) => (prev + 1) % steps.length);
  };

  const panelClass = `arch-pipeline arch-pipeline--${variant}`;
  const detailPanelId = `${uid}-panel`;

  /* ─── Wide Variant: Centered 4-Step Flow Cards + Bottom Action Dock ─── */
  if (variant === 'wide') {
    return (
      <div
        className={panelClass}
        data-project={project.slug}
        role="region"
        aria-label={`How ${project.name} works`}
        onKeyDown={handlePanelKeyDown}
      >
        <ol className="arch-flow-grid" aria-label={`${project.name} four-step flow`}>
          {steps.map((step, i) => {
            const isSelected = i === safeIdx;
            const ioSegments = step.ioBadge.split(' -> ');

            return (
              <Fragment key={step.title}>
                <li
                  className="arch-flow-card"
                  data-active={isSelected ? 'true' : 'false'}
                >
                  <button
                    type="button"
                    className="arch-flow-card__btn"
                    aria-pressed={isSelected}
                    onClick={() => setActiveIdx(i)}
                  >
                    <div className="arch-flow-card__top">
                      <span className="arch-flow-card__badge">
                        <span className="arch-flow-card__num">0{i + 1}</span>
                        <span className="arch-flow-card__sep" aria-hidden="true">
                          ·
                        </span>
                        <span className="arch-flow-card__verb">{step.shortVerb}</span>
                      </span>
                    </div>

                    <h4 className="arch-flow-card__title">{step.title}</h4>
                    <p className="arch-flow-card__detail">{step.detail}</p>

                    <div className="arch-flow-card__meta">
                      <code className="arch-flow-card__file">
                        <FileCode2 size={14} aria-hidden="true" />
                        <span>{step.fileRef}</span>
                      </code>
                      <span className="arch-flow-card__io">
                        {ioSegments.map((seg, segIdx) => (
                          <Fragment key={`${seg}-${segIdx}`}>
                            <span>{seg}</span>
                            {segIdx < ioSegments.length - 1 && (
                              <span className="arch-flow-card__io-arrow" aria-hidden="true">
                                →
                              </span>
                            )}
                          </Fragment>
                        ))}
                      </span>
                    </div>
                  </button>
                </li>

                {i < steps.length - 1 && (
                  <li className="arch-flow-connector" aria-hidden="true">
                    <span className="arch-flow-connector__line" />
                    <span className="arch-flow-connector__head">
                      <ArrowRight size={14} />
                    </span>
                  </li>
                )}
              </Fragment>
            );
          })}
        </ol>

        <div className="arch-pipeline__wide-foot">
          <div className="arch-pipeline__wide-dock">
            {project.cliCommand && (
              <div className="arch-wide-cli">
                <code className="arch-wide-cli__cmd">
                  <span className="arch-wide-cli__prompt" aria-hidden="true">
                    $
                  </span>{' '}
                  {project.cliCommand}
                </code>
                <button
                  type="button"
                  className="arch-wide-cli__copy"
                  data-copied={copied ? 'true' : 'false'}
                  onClick={handleCopyCli}
                  aria-label={`Copy ${project.cliCommand}`}
                >
                  {copied ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}

            {project.cliCommand && onInspectIn3D && (
              <span className="arch-pipeline__wide-divider" aria-hidden="true" />
            )}

            {onInspectIn3D && (
              <button
                type="button"
                className="arch-wide-3d-btn"
                onClick={() => onInspectIn3D(project.slug)}
              >
                <span>Inspect in 3D</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ─── Compact & Modal Variants (Synced with stage.css) ─── */
  const ioSegments = activeStep ? activeStep.ioBadge.split(' -> ') : [];

  return (
    <div
      className={panelClass}
      data-project={project.slug}
      role="region"
      aria-label={`How ${project.name} works`}
      onKeyDown={handlePanelKeyDown}
    >
      <div className="arch-stepper-wrap">
        <div
          className="arch-nodes"
          role="tablist"
          aria-label={`${project.name} architecture steps`}
          onKeyDown={handleStepKeyDown}
        >
          {steps.map((step, i) => {
            const isActive = i === safeIdx;
            const isPast = i < safeIdx;
            const tabId = `${uid}-tab-${i}`;
            return (
              <div key={step.title} className="arch-node-slot">
                <button
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  id={tabId}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={detailPanelId}
                  tabIndex={isActive ? 0 : -1}
                  data-active={isActive ? 'true' : 'false'}
                  data-past={isPast ? 'true' : 'false'}
                  className="arch-node-btn"
                  onClick={() => setActiveIdx(i)}
                >
                  <span className="arch-node-btn__num">0{i + 1}</span>
                  <span className="arch-node-btn__verb">{step.shortVerb}</span>
                </button>
                {i < steps.length - 1 && (
                  <ChevronRight
                    size={14}
                    className="arch-node-sep"
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="arch-nodes-track" aria-hidden="true">
          <div
            className="arch-nodes-track__fill"
            style={{
              transform: `scaleX(${(safeIdx + 1) / Math.max(1, steps.length)})`,
            }}
          />
        </div>

        {activeStep && (
          <div
            id={detailPanelId}
            className="arch-detail"
            role="tabpanel"
            aria-labelledby={`${uid}-tab-${safeIdx}`}
          >
            <div className="arch-detail__meta">
              <span className="arch-detail__counter">
                Step 0{safeIdx + 1} / 0{steps.length}
              </span>
              <code className="arch-detail__file">
                <FileCode2 size={14} aria-hidden="true" />
                <span>{activeStep.fileRef}</span>
              </code>
            </div>
            <h4 className="arch-detail__title">{activeStep.title}</h4>
            <p className="arch-detail__body">{activeStep.detail}</p>
            <div className="arch-detail__io">
              {ioSegments.map((seg, segIdx) => (
                <Fragment key={`${seg}-${segIdx}`}>
                  <span className="arch-detail__io-seg">{seg}</span>
                  {segIdx < ioSegments.length - 1 && (
                    <ArrowRight
                      size={15}
                      className="arch-detail__io-arrow"
                      aria-hidden="true"
                    />
                  )}
                </Fragment>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Bar: Copyable CLI + Prev/Next Stepper Controls */}
      <div className="arch-pipeline__foot">
        {project.cliCommand ? (
          <div className="arch-cli">
            <code className="arch-cli__cmd">$ {project.cliCommand}</code>
            <button
              type="button"
              className="arch-cli__copy"
              onClick={handleCopyCli}
              aria-label={`Copy ${project.cliCommand}`}
            >
              {copied ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
              <span className="arch-cli__copy-label">
                {copied ? 'Copied' : 'Copy'}
              </span>
            </button>
          </div>
        ) : (
          <span className="arch-pipeline__stack-inline">
            {project.stack.slice(0, 4).join(' · ')}
          </span>
        )}

        <div className="arch-step-nav">
          <span className="arch-step-nav__hint" aria-hidden="true">
            ← →
          </span>
          <button
            type="button"
            className="arch-step-nav__btn"
            onClick={goPrev}
            aria-label="Previous architecture step"
          >
            <ArrowLeft size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="arch-step-nav__btn"
            onClick={goNext}
            aria-label="Next architecture step"
          >
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
