import type { StageId } from '../data/portfolio';

export function renderProjectPreview(stageId: StageId): string {
  switch (stageId) {
    case 'foxback':
      return `
        <div class="preview-shell preview-foxback" data-tilt-card>
          <div class="preview-chrome">
            <div class="chrome-dots">
              <span class="dot dot-red"></span>
              <span class="dot dot-gold"></span>
              <span class="dot dot-blue"></span>
            </div>
            <span class="chrome-title">foxback — live telemetry cockpit</span>
            <span class="chrome-pill live-pill"><span class="pulse-dot"></span>watching · 3 live</span>
          </div>
          <div class="fox-body">
            <div class="fox-topbar">
              <span class="mono-dim">pop-ups on · local daemon</span>
              <span class="fox-spend">$1.99 today</span>
            </div>
            <div class="fox-grid">
              <div class="fox-col">
                <div class="mini-head">Agents</div>
                <div class="agent-row agent-alert">
                  <div class="agent-top">
                    <strong>Fix expired JWT auth</strong>
                    <span class="cost-hot">$1.42</span>
                  </div>
                  <div class="agent-sub">Claude Code · <span class="txt-hot">Looping · 78%</span></div>
                  <div class="mini-bar"><span style="width:78%" class="bar-hot"></span></div>
                </div>
                <div class="agent-row">
                  <div class="agent-top">
                    <strong>Refactor Stripe webhook</strong>
                    <span>$0.38</span>
                  </div>
                  <div class="agent-sub">Antigravity · <span class="txt-ok">Healthy · 41%</span></div>
                  <div class="mini-bar"><span style="width:41%" class="bar-ok"></span></div>
                </div>
                <div class="agent-row">
                  <div class="agent-top">
                    <strong>Migrate billing schema</strong>
                    <span>$0.19</span>
                  </div>
                  <div class="agent-sub">Codex CLI · <span class="txt-ok">Healthy · 28%</span></div>
                  <div class="mini-bar"><span style="width:28%" class="bar-ok"></span></div>
                </div>
                <div class="burn-strip">
                  <span class="mini-head">Burn</span>
                  <div class="spark-bars" aria-hidden="true">
                    <i style="height:28%"></i><i style="height:36%"></i><i style="height:44%"></i>
                    <i style="height:42%"></i><i style="height:68%"></i><i style="height:82%"></i>
                    <i style="height:95%" class="hot"></i><i style="height:100%" class="hot"></i>
                  </div>
                </div>
              </div>
              <div class="fox-col fox-alert-col">
                <div class="alert-badge">ALERT · Stuck in a loop · $0.45 wasted</div>
                <p class="alert-copy">Steps 3, 4, 5: Command failed 3 times in a row with the same error: <code>npm test</code></p>
                <div class="proof-box">
                  <div class="proof-label">Proof</div>
                  <code>FAIL src/auth/verifyToken.test.ts</code>
                  <div class="proof-err">Expected "EXPIRED", received valid payload</div>
                </div>
                <div class="rescue-box">
                  <div class="proof-label">Rescue Prompt</div>
                  <p>Stop retrying. Rewind to Step 5 and compare <code>exp</code> in seconds vs milliseconds.</p>
                </div>
                <div class="fox-actions">
                  <button type="button" class="mini-btn hot-btn" data-copy-rescue>Copy Rescue Prompt</button>
                  <button type="button" class="mini-btn" data-copy-undo>Copy Git Undo (1 file)</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

    case 'lynxpace':
      return `
        <div class="preview-shell preview-lynxpace" data-tilt-card>
          <div class="preview-chrome">
            <div class="chrome-dots">
              <span class="dot dot-red"></span>
              <span class="dot dot-gold"></span>
              <span class="dot dot-blue"></span>
            </div>
            <span class="chrome-title">LYNXPACE · Adaptive ETA</span>
            <div class="lynx-tabs" role="tablist">
              <button type="button" class="lynx-tab active" data-lynx-tab="now">Now 3</button>
              <button type="button" class="lynx-tab" data-lynx-tab="speed">Speed &amp; XP</button>
            </div>
          </div>
          <div class="lynx-body">
            <div class="lynx-hero-row">
              <div>
                <div class="lynx-eta-label">All agents done around</div>
                <div class="lynx-eta-time">1:28 PM</div>
              </div>
              <div class="lynx-acc">
                <strong>89%</strong>
                <span>7d accuracy · 3 running</span>
              </div>
            </div>
            <div class="lynx-list" data-lynx-panel="now">
              <div class="lynx-item">
                <div class="lynx-item-head">
                  <span class="lynx-agent">Antigravity · Build adaptive ETA smoothing</span>
                  <span class="lynx-pct">31%</span>
                </div>
                <div class="lynx-track"><span class="lynx-fill" style="--pct:31%"></span></div>
                <div class="lynx-meta">
                  <span>Inspecting repo context &amp; tests</span>
                  <span>1m 32s left · 58 tok/s</span>
                </div>
              </div>
              <div class="lynx-item">
                <div class="lynx-item-head">
                  <span class="lynx-agent">Codex CLI · Optimize JSONL tail reader</span>
                  <span class="lynx-pct">27%</span>
                </div>
                <div class="lynx-track"><span class="lynx-fill" style="--pct:27%"></span></div>
                <div class="lynx-meta">
                  <span>~6,200 tok left · 7 steps</span>
                  <span>2m 14s left · 54 tok/s</span>
                </div>
              </div>
              <div class="lynx-item">
                <div class="lynx-item-head">
                  <span class="lynx-agent">Claude Code · Refine progress confidence band</span>
                  <span class="lynx-pct">23%</span>
                </div>
                <div class="lynx-track"><span class="lynx-fill" style="--pct:23%"></span></div>
                <div class="lynx-meta">
                  <span>~4,800 tok left · 5 steps</span>
                  <span>1m 48s left · 61 tok/s</span>
                </div>
              </div>
            </div>
            <div class="lynx-list hidden" data-lynx-panel="speed">
              <div class="speed-cards">
                <div class="speed-card">
                  <span>Rolling Throughput</span>
                  <strong>57.8 tok/s</strong>
                  <small>+14% vs 7d median</small>
                </div>
                <div class="speed-card">
                  <span>Median Step Latency</span>
                  <strong>11.4 sec</strong>
                  <small>Read-only local watcher</small>
                </div>
                <div class="speed-card">
                  <span>Sessions Calibrated</span>
                  <strong>142 runs</strong>
                  <small>Zero cloud API keys</small>
                </div>
              </div>
            </div>
            <div class="lynx-foot">Local only · Read-only · Zero API cost</div>
          </div>
        </div>
      `;

    case 'ghostcheck':
      return `
        <div class="preview-shell preview-ghostcheck" data-tilt-card>
          <div class="preview-chrome">
            <div class="chrome-dots">
              <span class="dot dot-red"></span>
              <span class="dot dot-gold"></span>
              <span class="dot dot-blue"></span>
            </div>
            <span class="chrome-title">ghostcheck · on-device footprint audit</span>
            <span class="chrome-pill">0 logs stored</span>
          </div>
          <div class="ghost-body">
            <div class="ghost-stage">
              <svg class="constellation-svg" viewBox="0 0 220 220" aria-hidden="true">
                <g class="orbit-ring orbit-1">
                  <circle cx="110" cy="110" r="84" fill="none" stroke="rgba(242,201,125,0.22)" stroke-dasharray="3 6" />
                  <circle cx="194" cy="110" r="3.5" fill="#f2c97d" />
                  <circle cx="52" cy="48" r="2.5" fill="#7cb8ff" />
                </g>
                <g class="orbit-ring orbit-2">
                  <ellipse cx="110" cy="110" rx="64" ry="42" fill="none" stroke="rgba(124,184,255,0.28)" transform="rotate(-24 110 110)" />
                  <circle cx="164" cy="86" r="3" fill="#f05232" />
                  <circle cx="56" cy="134" r="3" fill="#f2c97d" />
                </g>
                <g class="orbit-ring orbit-3">
                  <ellipse cx="110" cy="110" rx="46" ry="70" fill="none" stroke="rgba(242,201,125,0.18)" transform="rotate(28 110 110)" />
                  <circle cx="110" cy="40" r="2.8" fill="#ffe3a3" />
                </g>
                <line x1="52" y1="48" x2="164" y2="86" stroke="rgba(242,201,125,0.18)" />
                <line x1="164" y1="86" x2="56" y2="134" stroke="rgba(124,184,255,0.18)" />
                <line x1="56" y1="134" x2="194" y2="110" stroke="rgba(242,201,125,0.16)" />
              </svg>
              <div class="ghost-center-copy">
                <div class="ghost-searching" data-ghost-status>Scanning <strong>@octocat</strong>…</div>
                <div class="ghost-counter"><span data-ghost-count>418</span> / 550+ platforms checked</div>
                <div class="ghost-hits">
                  <span>GitHub</span><span>Reddit</span><span>Steam</span><span>HackerNews</span><span>+14 found</span>
                </div>
              </div>
            </div>
            <div class="ghost-sidebar">
              <button type="button" class="ghost-nav active" data-ghost-mode="Username">Username</button>
              <button type="button" class="ghost-nav" data-ghost-mode="Email">Email</button>
              <button type="button" class="ghost-nav" data-ghost-mode="Mailbox">Mailbox</button>
              <button type="button" class="ghost-nav" data-ghost-mode="Breaches">Breaches</button>
            </div>
          </div>
        </div>
      `;

    case 'vocabai':
      return `
        <div class="preview-shell preview-vocabai" data-tilt-card>
          <div class="preview-chrome">
            <div class="chrome-dots">
              <span class="dot dot-red"></span>
              <span class="dot dot-gold"></span>
              <span class="dot dot-blue"></span>
            </div>
            <span class="chrome-title">PROMPTER · Vocab AI local engine</span>
            <span class="chrome-pill">500 MB local · 0 ms cloud</span>
          </div>
          <div class="vocab-body">
            <div class="vocab-banner">
              <div class="vocab-kicker">Prompt intelligence, <em>without noise.</em></div>
              <button type="button" class="mini-btn gold-btn" data-vocab-toggle>Toggle Sharpen</button>
            </div>
            <div class="vocab-compare">
              <div class="vocab-pane">
                <div class="proof-label">Draft Input</div>
                <p class="vocab-draft">
                  fix the auth bug in <code>src/auth/verifyToken.ts</code> where expired tokens still pass sometimes and make tests green
                </p>
              </div>
              <div class="vocab-arrow" aria-hidden="true">↓</div>
              <div class="vocab-pane vocab-sharp" data-vocab-output>
                <div class="proof-label">Sharpened Prompt · <span class="txt-gold">2 tokens locked verbatim</span></div>
                <p>
                  Audit JWT expiration comparison in <code>src/auth/verifyToken.ts</code> (verify seconds vs milliseconds handling), patch the boundary check so expired tokens reject with <code>EXPIRED</code>, and run <code>verifyToken.test.ts</code> to confirm all cases pass.
                </p>
              </div>
            </div>
            <div class="vocab-tags">
              <span>Paths preserved</span>
              <span>Zero cloud upload</span>
              <span>Sub-second local GPU</span>
            </div>
          </div>
        </div>
      `;

    default:
      return '';
  }
}
