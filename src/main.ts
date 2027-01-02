import './styles.css';
import {
  CAPABILITY_GROUPS,
  PORTFOLIO_STAGES,
  type PortfolioStage,
  type StageId,
} from './data/portfolio';
import { renderProjectPreview } from './components/previews';
import { initVortex } from './vortex';

const app = document.querySelector<HTMLDivElement>('#app')!;
const canvas = document.querySelector<HTMLCanvasElement>('#vortex-canvas')!;

function renderStagePanel(stage: PortfolioStage): string {
  if (stage.id === 'hero') {
    return `
      <section class="stage-panel stage-hero" data-stage-panel="${stage.index}" aria-label="Introduction">
        <div class="hero-top">
          <div class="stage-eyebrow">
            <span>${stage.category}</span>
            <span>·</span>
            <span class="eyebrow-creature">${stage.creatureName}</span>
          </div>
          <h1 class="display-title hero-title ${stage.gradientClass}">${stage.title}</h1>
        </div>
        <div></div>
        <div class="editorial-block interactive-el">
          <p class="editorial-headline">${stage.headline}</p>
          <p class="editorial-desc">${stage.description}</p>
          <div class="editorial-metrics">
            ${stage.highlights
              .map(
                (h) => `
              <div class="metric-item">
                <span class="metric-val">${h.value}</span>
                <span class="metric-lbl">${h.label}</span>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="cta-row">
            <button type="button" class="btn btn-primary" data-jump-stage="1">Dive into the work</button>
            <button type="button" class="btn btn-secondary" data-jump-stage="5">About &amp; Stack</button>
            <a class="btn btn-link" href="https://github.com/Zefa77" target="_blank" rel="noreferrer">GitHub</a>
          </div>
          <div class="scroll-cue">
            <span class="scroll-line"></span>
            <span>Scroll or press ↓ to dive through the whirlpool</span>
          </div>
        </div>
      </section>
    `;
  }

  if (stage.id === 'about') {
    return `
      <section class="stage-panel stage-about" data-stage-panel="${stage.index}" aria-label="About and Contact">
        <div class="about-editorial interactive-el">
          <div class="stage-eyebrow">
            <span>${stage.category}</span>
            <span>·</span>
            <span class="eyebrow-creature">Depth ${stage.depthMeters}m</span>
          </div>
          <h2 class="display-title about-title ${stage.gradientClass}">${stage.title}</h2>
          <p class="editorial-headline">${stage.headline}</p>
          <p class="editorial-desc">${stage.description}</p>

          <div class="about-columns">
            ${CAPABILITY_GROUPS.map(
              (group) => `
              <div class="cap-col">
                <h3>${group.title}</h3>
                <ul>
                  ${group.items.map((item) => `<li>${item}</li>`).join('')}
                </ul>
              </div>
            `
            ).join('')}
          </div>

          <div class="cta-row">
            <a class="btn btn-primary" href="https://github.com/Zefa77" target="_blank" rel="noreferrer">GitHub @Zefa77</a>
            <button type="button" class="btn btn-secondary" data-copy-github>Copy Profile Link</button>
            <button type="button" class="btn btn-link" data-jump-stage="0">Return to Surface</button>
          </div>

          <div class="about-footer-row">
            <div class="quick-index">
              ${PORTFOLIO_STAGES.slice(1, 5)
                .map(
                  (p) =>
                    `<button type="button" class="quick-jump" data-jump-stage="${p.index}">${p.title}</button>`
                )
                .join('')}
            </div>
            <span style="font-size:0.78rem;color:var(--pearl-subtle)">Zefa77 · Local-First Software</span>
          </div>
        </div>
      </section>
    `;
  }

  return `
    <section class="stage-panel stage-project" data-stage-panel="${stage.index}" aria-label="${stage.title}">
      <div class="project-header-block">
        <div class="stage-eyebrow">
          <span>${stage.category}</span>
          <span>·</span>
          <span class="eyebrow-creature">${stage.creatureName}</span>
        </div>
        <h2 class="display-title project-title ${stage.gradientClass}">${stage.title}</h2>
      </div>

      <article class="editorial-block interactive-el">
        <p class="editorial-headline">${stage.headline}</p>
        <p class="editorial-desc">${stage.description}</p>

        <div class="editorial-metrics">
          ${stage.highlights
            .map(
              (h) => `
            <div class="metric-item">
              <span class="metric-val">${h.value}</span>
              <span class="metric-lbl">${h.label}</span>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="editorial-stack">${stage.stack.join('  /  ')}</div>

        <div class="cta-row">
          ${stage.links
            .map((lnk) => {
              if (lnk.href.startsWith('#case-')) {
                return `<button type="button" class="btn btn-secondary" data-open-case="${stage.id}">${lnk.label}</button>`;
              }
              return `<a class="btn ${lnk.primary ? 'btn-primary' : 'btn-secondary'}" href="${lnk.href}" target="_blank" rel="noreferrer">${lnk.label}</a>`;
            })
            .join('')}
          ${
            !stage.links.some((l) => l.href.startsWith('#case-'))
              ? `<button type="button" class="btn btn-link" data-open-case="${stage.id}">Architecture</button>`
              : ''
          }
          ${
            stage.hasPredatorDive
              ? `<button type="button" class="btn btn-link" data-replay-dive="${stage.index}">Replay Dive</button>`
              : ''
          }
        </div>
      </article>

      <div class="preview-wrap interactive-el">
        ${renderProjectPreview(stage.id)}
      </div>
    </section>
  `;
}

app.innerHTML = `
  <header class="site-header">
    <a class="brand-link" href="#hero" data-jump-stage="0">
      <span class="brand-wordmark">ZEFA77</span>
      <span class="brand-role">Local-First DevTools</span>
    </a>

    <nav class="header-nav" aria-label="Portfolio chapters">
      <button type="button" class="nav-link active" data-nav-group="0" data-jump-stage="0">Intro</button>
      <button type="button" class="nav-link" data-nav-group="1" data-jump-stage="1">Foxback</button>
      <button type="button" class="nav-link" data-nav-group="2" data-jump-stage="2">Lynxpace</button>
      <button type="button" class="nav-link" data-nav-group="3" data-jump-stage="3">Ghostcheck</button>
      <button type="button" class="nav-link" data-nav-group="4" data-jump-stage="4">Vocab AI</button>
      <button type="button" class="nav-link" data-nav-group="5" data-jump-stage="5">About</button>
    </nav>

    <div class="header-actions">
      <button type="button" class="text-action" id="motion-toggle" aria-pressed="false">Calm Motion</button>
      <a class="header-cta" href="https://github.com/Zefa77" target="_blank" rel="noreferrer">GitHub</a>
    </div>
  </header>

  <aside class="depth-rail" aria-label="Ocean depth navigation">
    <div class="depth-readout" id="depth-readout">0m</div>
    ${PORTFOLIO_STAGES.map(
      (s) => `
      <button type="button" class="depth-step ${s.index === 0 ? 'active' : ''}" data-depth-step="${s.index}" data-jump-stage="${s.index}">
        <span>${s.chapterLabel}</span>
        <span class="depth-dot"></span>
      </button>
    `
    ).join('')}
  </aside>

  <main class="stage-viewport">
    ${PORTFOLIO_STAGES.map(renderStagePanel).join('')}
  </main>

  <div class="scroll-runway" id="scroll-runway" aria-hidden="true">
    ${PORTFOLIO_STAGES.map(
      (s) =>
        `<div class="scroll-anchor" id="${s.id}" style="top:${(s.index / (PORTFOLIO_STAGES.length - 1)) * 100}%"></div>`
    ).join('')}
  </div>

  <div class="drawer-backdrop" id="case-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
    <div class="drawer-panel">
      <div class="drawer-top">
        <div>
          <div class="stage-eyebrow" id="drawer-meta"></div>
          <h3 class="display-title drawer-title grad-gold-pearl" id="drawer-title"></h3>
        </div>
        <button type="button" class="drawer-close" id="drawer-close" aria-label="Close case study">×</button>
      </div>
      <div id="drawer-body"></div>
    </div>
  </div>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>
`;

const vortex = initVortex(canvas);

const stageCount = PORTFOLIO_STAGES.length;
const panels = Array.from(document.querySelectorAll<HTMLElement>('[data-stage-panel]'));
const navLinks = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-nav-group]'));
const depthSteps = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-depth-step]'));
const depthReadout = document.querySelector<HTMLElement>('#depth-readout')!;
const toastEl = document.querySelector<HTMLElement>('#toast')!;
const drawerBackdrop = document.querySelector<HTMLElement>('#case-drawer')!;
const drawerTitle = document.querySelector<HTMLElement>('#drawer-title')!;
const drawerMeta = document.querySelector<HTMLElement>('#drawer-meta')!;
const drawerBody = document.querySelector<HTMLElement>('#drawer-body')!;
const motionToggle = document.querySelector<HTMLButtonElement>('#motion-toggle')!;

let activeIndex = 0;
let toastTimer = 0;
let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reducedMotion) {
  motionToggle.textContent = 'Full Motion';
  motionToggle.setAttribute('aria-pressed', 'true');
}

function showToast(message: string) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2400);
}

function getMaxScroll(): number {
  return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

function scrollToStage(index: number) {
  const clamped = Math.max(0, Math.min(stageCount - 1, index));
  const targetY = (clamped / (stageCount - 1)) * getMaxScroll();
  window.scrollTo({
    top: targetY,
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
}

// Smooth scroll-linked panel opacity with a clean dead-zone between stages (ZERO ghost overlap!)
function updateStages(progress: number) {
  const nearest = Math.max(0, Math.min(stageCount - 1, Math.round(progress)));
  const maxDepth = PORTFOLIO_STAGES[stageCount - 1].depthMeters;
  depthReadout.textContent = `${Math.round((progress / (stageCount - 1)) * maxDepth)}m`;

  panels.forEach((panel, i) => {
    const dist = progress - i;
    const absDist = Math.abs(dist);
    // Visible only within [-0.42, +0.42] around its stage center -> NEVER overlaps neighbor!
    const raw = Math.max(0, 1 - absDist / 0.42);
    const eased = raw * raw * (3 - 2 * raw);

    panel.style.opacity = eased.toFixed(3);
    panel.style.visibility = eased > 0.01 ? 'visible' : 'hidden';
    const yShift = dist * -28;
    const scale = 0.97 + eased * 0.03;
    panel.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    panel.classList.toggle('is-interactive', eased > 0.55);
  });

  if (nearest !== activeIndex) {
    activeIndex = nearest;
    navLinks.forEach((b, i) => b.classList.toggle('active', i === activeIndex));
    depthSteps.forEach((b, i) => b.classList.toggle('active', i === activeIndex));
  }
}

function handleScroll() {
  const ratio = Math.max(0, Math.min(1, window.scrollY / getMaxScroll()));
  const progress = ratio * (stageCount - 1);
  vortex.setProgress(progress);
  updateStages(progress);
}

window.addEventListener('scroll', handleScroll, { passive: true });
window.addEventListener('resize', handleScroll, { passive: true });
handleScroll();

document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  if (!target) return;

  const jumpBtn = target.closest<HTMLElement>('[data-jump-stage]');
  if (jumpBtn) {
    e.preventDefault();
    const idx = Number(jumpBtn.dataset.jumpStage);
    if (!Number.isNaN(idx)) scrollToStage(idx);
    return;
  }

  const caseBtn = target.closest<HTMLElement>('[data-open-case]');
  if (caseBtn) {
    openCaseDrawer(caseBtn.dataset.openCase as StageId);
    return;
  }

  const diveBtn = target.closest<HTMLElement>('[data-replay-dive]');
  if (diveBtn) {
    const idx = Number(diveBtn.dataset.replayDive);
    if (!Number.isNaN(idx)) {
      vortex.triggerDive(idx);
      showToast(idx === 1 ? 'Foxback diving for a catch!' : 'Lynxpace striking through the current!');
    }
    return;
  }

  if (target.closest('[data-copy-rescue]')) {
    navigator.clipboard?.writeText(
      'Stop retrying. Rewind to Step 5 and compare exp in seconds vs milliseconds in src/auth/verifyToken.ts.'
    );
    showToast('Rescue prompt copied to clipboard');
    return;
  }

  if (target.closest('[data-copy-undo]')) {
    navigator.clipboard?.writeText('git checkout -- src/auth/verifyToken.ts');
    showToast('Git undo command copied');
    return;
  }

  if (target.closest('[data-copy-github]')) {
    navigator.clipboard?.writeText('https://github.com/Zefa77');
    showToast('Copied https://github.com/Zefa77');
    return;
  }

  const lynxTab = target.closest<HTMLButtonElement>('[data-lynx-tab]');
  if (lynxTab) {
    const mode = lynxTab.dataset.lynxTab;
    document.querySelectorAll<HTMLButtonElement>('[data-lynx-tab]').forEach((b) => {
      b.classList.toggle('active', b === lynxTab);
    });
    document.querySelectorAll<HTMLElement>('[data-lynx-panel]').forEach((p) => {
      p.classList.toggle('hidden', p.dataset.lynxPanel !== mode);
    });
    return;
  }

  const ghostNav = target.closest<HTMLButtonElement>('[data-ghost-mode]');
  if (ghostNav) {
    const mode = ghostNav.dataset.ghostMode || 'Username';
    document.querySelectorAll<HTMLButtonElement>('[data-ghost-mode]').forEach((b) => {
      b.classList.toggle('active', b === ghostNav);
    });
    const status = document.querySelector<HTMLElement>('[data-ghost-status]');
    if (status) {
      const labels: Record<string, string> = {
        Username: 'Scanning <strong>@octocat</strong>…',
        Email: 'Auditing <strong>dev@local.machine</strong>…',
        Mailbox: 'Checking legacy signups…',
        Breaches: 'Verifying k-anonymity hashes…',
      };
      status.innerHTML = labels[mode] || labels.Username;
    }
    return;
  }

  if (target.closest('[data-vocab-toggle]')) {
    const out = document.querySelector<HTMLElement>('[data-vocab-output]');
    if (out) {
      const compact = out.dataset.mode === 'compact';
      out.dataset.mode = compact ? 'detailed' : 'compact';
      out.innerHTML = compact
        ? `<div class="proof-label">Sharpened Prompt · <span class="txt-gold">2 tokens locked verbatim</span></div>
           <p>Audit JWT expiration comparison in <code>src/auth/verifyToken.ts</code> (verify seconds vs milliseconds handling), patch the boundary check so expired tokens reject with <code>EXPIRED</code>, and run <code>verifyToken.test.ts</code> to confirm all cases pass.</p>`
        : `<div class="proof-label">Ultra-Concise Mode · <span class="txt-gold">2 tokens locked verbatim</span></div>
           <p>In <code>src/auth/verifyToken.ts</code>, fix the JWT <code>exp</code> seconds-vs-ms check so expired tokens fail deterministically, then verify with <code>verifyToken.test.ts</code>.</p>`;
    }
  }
});

const ghostCounterEl = document.querySelector<HTMLElement>('[data-ghost-count]');
let ghostCount = 418;
window.setInterval(() => {
  if (!ghostCounterEl || activeIndex !== 3 || document.hidden) return;
  ghostCount = ghostCount >= 554 ? 124 : ghostCount + 7;
  ghostCounterEl.textContent = String(ghostCount);
}, 420);

document.querySelectorAll<HTMLElement>('[data-tilt-card]').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    if (reducedMotion) return;
    const rect = card.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -7;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 9 - 4;
    card.style.transform = `rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;
  });
  card.addEventListener('pointerleave', () => {
    card.style.transform = 'rotateY(-5deg) rotateX(2deg)';
  });
});

function openCaseDrawer(stageId: StageId) {
  const stage = PORTFOLIO_STAGES.find((s) => s.id === stageId);
  if (!stage || !stage.caseStudy) return;

  drawerMeta.innerHTML = `<span>${stage.category}</span><span>·</span><span class="eyebrow-creature">${stage.creatureName}</span>`;
  drawerTitle.textContent = stage.title;
  drawerTitle.className = `display-title drawer-title ${stage.gradientClass}`;

  drawerBody.innerHTML = `
    <div class="drawer-section">
      <h4>The Problem</h4>
      <p>${stage.caseStudy.problem}</p>
    </div>
    <div class="drawer-section">
      <h4>How ${stage.title} Solves It</h4>
      <p>${stage.caseStudy.solution}</p>
    </div>
    <div class="drawer-section">
      <h4>Architecture &amp; Mechanics</h4>
      <ul>
        ${stage.caseStudy.architecture.map((line) => `<li>${line}</li>`).join('')}
      </ul>
    </div>
    <div class="drawer-section">
      <h4>Local-First Guarantee</h4>
      <div class="local-badge">${stage.caseStudy.localFirstGuarantee}</div>
    </div>
    <div class="drawer-section">
      <h4>Stack</h4>
      <p class="editorial-stack" style="margin-bottom:0">${stage.stack.join('  /  ')}</p>
    </div>
    <div class="cta-row">
      ${stage.links
        .filter((l) => !l.href.startsWith('#'))
        .map(
          (l) =>
            `<a class="btn ${l.primary ? 'btn-primary' : 'btn-secondary'}" href="${l.href}" target="_blank" rel="noreferrer">${l.label}</a>`
        )
        .join('')}
    </div>
  `;

  drawerBackdrop.classList.add('open');
}

function closeCaseDrawer() {
  drawerBackdrop.classList.remove('open');
}

document.querySelector('#drawer-close')?.addEventListener('click', closeCaseDrawer);
drawerBackdrop.addEventListener('click', (e) => {
  if (e.target === drawerBackdrop) closeCaseDrawer();
});

motionToggle.addEventListener('click', () => {
  reducedMotion = !reducedMotion;
  vortex.setReducedMotion(reducedMotion);
  motionToggle.textContent = reducedMotion ? 'Full Motion' : 'Calm Motion';
  motionToggle.setAttribute('aria-pressed', String(reducedMotion));
  showToast(reducedMotion ? 'Switched to calm ocean motion' : 'Full ocean animation enabled');
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawerBackdrop.classList.contains('open')) {
    closeCaseDrawer();
    return;
  }
  if (drawerBackdrop.classList.contains('open')) return;
  if (e.key === 'ArrowDown' || e.key === 'PageDown') {
    e.preventDefault();
    scrollToStage(activeIndex + 1);
  } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
    e.preventDefault();
    scrollToStage(activeIndex - 1);
  }
});
