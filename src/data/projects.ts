export type HardwareSlotId =
  | 'display_module'
  | 'motherboard_module'
  | 'gpu_module'
  | 'rf_module'
  | 'keyboard_module';

export interface ArchitectureStep {
  title: string;
  fileRef: string;
  detail: string;
}

export interface ProjectItem {
  slug: string;
  name: string;
  shortLabel: string;
  tagline: string;
  summary: string;
  githubUrl: string;
  githubLabel: string;
  isRepoDirect: boolean;
  liveUrl?: string;
  liveLabel?: string;
  cliCommand?: string;
  hardwareSlot?: HardwareSlotId;
  hardwareName?: string;
  sceneTargetT?: number;
  metrics: string[];
  stack: string[];
  howItWorks: ArchitectureStep[];
  whyItMatters: string;
}

export const OWNER = {
  name: 'Gretzky',
  handle: 'Zefa77',
  githubUrl: 'https://github.com/Zefa77',
  pagesUrl: 'https://zefa77.github.io/',
  tagline:
    'I build local-first AI agent tools, terminal interfaces, and privacy software. This computer is made of them.',
  bioParagraphs: [
    'I build local-first developer tools, terminal UIs, local neural utilities, and privacy software in TypeScript, Node.js, and Python. Everything I ship runs directly on your machine—zero cloud accounts, zero telemetry, and $0 to run.',
    'My recent focus is local observability for AI coding agents. Foxback and Lynxpace read the exact same five agent log streams (Claude Code, Codex CLI, Cursor, Gemini CLI, and Antigravity) read-only with zero hooks—one catches retry spirals and risky deletions, the other predicts remaining tokens, steps, and finish time on CPU.',
    'Outside agent tooling, I build self-hosted privacy auditors like Ghostcheck (550 sites from 127.0.0.1 with zero database), fine-tuned 0.8B GGUF models like Vocab AI, and precision WebGL2 engines like Cozy Twilight Globe.',
  ],
  pillars: [
    {
      title: 'AI Coding Agent Suite',
      description:
        'Foxback and Lynxpace watch the same five local JSONL agent logs read-only with zero hooks—catching meltdowns and forecasting ETAs offline.',
    },
    {
      title: 'Local Privacy & OSINT',
      description:
        'Ghostcheck audits public digital footprints across 550 sites and parses Google Takeout .mbox archives entirely in-browser from 127.0.0.1.',
    },
    {
      title: 'Small Local Models & 3D WebGL',
      description:
        'LoRA fine-tuned 0.8B GGUF prompt rewriting (509.9 MiB on 8 GB CPU laptops) and Float64 floating-origin WebGL2 spatial engines.',
    },
  ],
  stackLedger: [
    {
      tech: 'TypeScript and Node.js 22+',
      role: 'for zero-hook CLI/TUIs, built-in node:sqlite stores, and local servers',
    },
    {
      tech: 'React 19, Vite and Next.js',
      role: 'for live telemetry dashboards, streaming UIs, and static builds',
    },
    {
      tech: 'Three.js and WebGL2',
      role: 'for procedural 3D hardware rigs, Fresnel shaders, and orbital scenes',
    },
    {
      tech: 'Python, PyTorch and PEFT',
      role: 'for LoRA fine-tuning, GGUF quantization, XGBoost/RWKV-7 inference, and FastAPI',
    },
    {
      tech: 'SQLite WAL and NDJSON',
      role: 'for local-first persistence, streaming scans, and WebSocket hubs',
    },
    {
      tech: 'Vitest, node:test and pytest',
      role: '183 automated tests across flagship and bench systems',
    },
  ],
} as const;

export const PROJECTS: ProjectItem[] = [
  {
    slug: 'foxback',
    name: 'Foxback',
    shortLabel: 'Foxback',
    tagline:
      'Terminal smoke detector that catches AI coding agent meltdowns before they burn your session.',
    summary:
      'Watches local session logs from Claude Code, Codex CLI, Cursor, Gemini CLI, and Antigravity in real time—read-only, zero hooks, zero config. Detects retry loops, reasoning spirals, token spikes, and mass deletions, scrubs secrets automatically, and builds 1-key recovery prompts.',
    githubUrl: 'https://github.com/Zefa77/foxback',
    githubLabel: 'Zefa77/foxback',
    isRepoDirect: true,
    liveUrl: 'https://zefa77.github.io/foxback/',
    liveLabel: 'Live site',
    cliCommand: 'npx foxback-cli',
    hardwareSlot: 'display_module',
    hardwareName: '16:10 OLED Telemetry Display',
    sceneTargetT: 0.30,
    metrics: ['62 Vitest tests', '5 coding agents', '6 meltdown detectors', '1 runtime dep'],
    stack: ['TypeScript', 'Node.js 22+', 'chokidar', 'ANSI TUI', 'Vitest'],
    whyItMatters:
      'Runs 100% locally with zero network calls and one runtime dependency—catching runaway loops before wasted tokens or broken git state pile up.',
    howItWorks: [
      {
        title: 'Read-only tail watcher',
        fileRef: 'desktop/cli/watcher.ts',
        detail:
          'SessionWatcher monitors all 5 coding agent log roots via chokidar without locking files. For transcripts above 512 KB, it reads the initial 32 KB header to recover the real chat title and tails only the final 512 KB.',
      },
      {
        title: 'Unified transcript parsers',
        fileRef: 'desktop/src/core/parsers/',
        detail:
          'Five agent plugins (claude, codex, antigravity, gemini, cursor) plus open-json normalize heterogeneous JSONL logs into one typed timeline tracking file diffs, exit codes, context usage, and per-token USD cost.',
      },
      {
        title: '6-detector pure analyzer',
        fileRef: 'desktop/src/core/analyzer/',
        detail:
          'analyzeSession() runs 6 idempotent detectors. retry-loop strips timestamps, ports, PIDs, and hex hashes into normalized error signatures to catch repeats and A-B-A-B ping-ponging; thinking-loop scores Jaccard similarity (>= 0.58) and 6-word n-grams while ignoring checklists.',
      },
      {
        title: 'Secret scrubbing & 1-key recovery',
        fileRef: 'privacy/scrubber.ts · rescue/prompt-builder.ts',
        detail:
          'Redacts 10 secret classes (API keys, Bearer tokens, PEM blocks, .env secrets) and home paths before firing zero-dep native OS toasts and generating 1-key Rescue Prompts, Fresh Handoffs, or git checkout undo commands.',
      },
    ],
  },
  {
    slug: 'lynxpace',
    name: 'Lynxpace',
    shortLabel: 'Lynxpace',
    tagline:
      'Local flight tracker & live ETA speedometer predicting remaining tokens, steps, seconds, and cost.',
    summary:
      'Companion to Foxback: tails the same 5 coding agent logs and pairs them with lynxhorizon-1 (4 MB CPU lite model plus optional RWKV-7 flash/pro checkpoints) to predict remaining work first, then convert to live seconds from your session velocity.',
    githubUrl: 'https://github.com/Zefa77/lynxpace',
    githubLabel: 'Zefa77/lynxpace',
    isRepoDirect: true,
    liveUrl: 'https://zefa77.github.io/lynxpace/',
    liveLabel: 'Live site',
    cliCommand: 'npx lynxpace --demo',
    hardwareSlot: 'motherboard_module',
    hardwareName: 'Workstation Motherboard & Clock PCB',
    sceneTargetT: 0.42,
    metrics: ['31 automated tests', '50.4 ms CPU latency', '23.8 s median error', 'node:sqlite WAL'],
    stack: ['TypeScript', 'Node.js 22+', 'node:sqlite', 'React 19', 'WebSockets', 'XGBoost / RWKV-7'],
    whyItMatters:
      'Predicts remaining work rather than raw wall-clock guesses, freezes timers while waiting on the user, and computes a unified ALL DONE BY clock across concurrent agents.',
    howItWorks: [
      {
        title: 'Incremental JSONL tail & phase tagging',
        fileRef: 'src/adapters/watcher.ts · phaseClassifier.ts',
        detail:
          'Tails active transcripts read-only via chokidar and IncrementalJsonlReader, backfilling up to 50 historical sessions per agent while tagging every tool event into thinking, reading, coding, or commands.',
      },
      {
        title: 'Work-first prediction bridge',
        fileRef: 'src/engine/etaProvider.ts',
        detail:
          'SubprocessEtaProvider streams active transcript paths over a persistent stdin/stdout pipe to predict.py (lite bge-small + dual-head 20/80 quantile XGBoost, or RWKV-7 0.4B/1.5B), falling back seamlessly to LocalBaselineEtaProvider when offline.',
      },
      {
        title: 'Pause-aware 1 Hz live tracker',
        fileRef: 'src/engine/sessionTracker.ts',
        detail:
          'Converts remaining work via ETA = (remaining_tokens / live_tok_s) + (remaining_steps * live_tool_s), freezes elapsed time when waiting_for_user, emits scope-spike deltas (+24s / -18s), and scores initial vs. actual accuracy on turn completion.',
      },
      {
        title: 'SQLite WAL store & dual HUD',
        fileRef: 'src/store/sqliteStore.ts · src/server/wsHub.ts',
        detail:
          'Persists completed turns and phase breakdowns in ~/.lynxpace/history.db using Node built-in node:sqlite (WAL mode) and broadcasts live snapshots over WebSockets to both the ANSI terminal HUD and React 19 web dashboard.',
      },
    ],
  },
  {
    slug: 'cozy-twilight-globe',
    name: 'Cozy Twilight Globe',
    shortLabel: 'Twilight Globe',
    tagline:
      'Continuous 16,000 km to 5 m Three.js WebGL2 Earth-to-doorstep engine with zero map tiles.',
    summary:
      'Zooms continuously from an orbital twilight globe down to a 5-meter procedural neighborhood without external tile servers or Float32 vertex jitter—handing off seamlessly from spherical coordinates to a Float64 East-North-Up local meter frame.',
    githubUrl: 'https://github.com/Zefa77',
    githubLabel: '@Zefa77 on GitHub',
    isRepoDirect: false,
    hardwareSlot: 'gpu_module',
    hardwareName: 'Dual-Fan Spatial Compute GPU',
    sceneTargetT: 0.54,
    metrics: ['21 Vitest tests', '16,000 km → 5 m', '133 real cities', '9-tier cluster tree'],
    stack: ['Three.js', 'WebGL2', 'TypeScript', 'React 19', 'Natural Earth TopoJSON', 'Vitest'],
    whyItMatters:
      'Solves WebGL floating-point jitter across six orders of spatial magnitude while generating 100% deterministic cities, split filaments, and 5-meter neighborhoods offline.',
    howItWorks: [
      {
        title: 'Logarithmic Float64 camera controller',
        fileRef: 'src/scene/GlobeEngine.ts · src/geo/projection.ts',
        detail:
          'Maintains canonical targetLat, targetLon, viewportWidthMeters, pitchDeg, and bearingDeg in IEEE-754 Float64 across 16,000,000 m down to 5 m, smoothly ramping camera pitch (0 to 40 deg) below 25 km with strict zero-drift damping.',
      },
      {
        title: 'Curved globe to floating-origin ENU handoff',
        fileRef: 'src/scene/GlobeLayer.ts · LocalEnuLayer.ts',
        detail:
          'Renders Natural Earth 50m landmasses onto a custom warm canvas texture with a Fresnel atmosphere shader at macro scale; below 80 km it crossfades into a camera-anchored East-North-Up meter frame (1 unit = 1 m) with dynamic near/far planes.',
      },
      {
        title: '9-tier lazy spatial cluster tree',
        fileRef: 'src/data/spatialTree.ts · ClusterBloomLayer.ts',
        detail:
          'Partitions 133 population centers deterministically through [300K, 100K, 50K, 20K, 5K, 2K, 350, 50, 1] using seeded golden-angle Poisson spacing (strictly conserving parent totals) inside a 6,000-entry frustum LRU cache.',
      },
      {
        title: 'Procedural 5 m lots & persistent state',
        fileRef: 'src/scene/LocalEnuLayer.ts · wishListStore.ts',
        detail:
          'Synthesizes deterministic pitched-roof houses (9.4-12.5 m footprints), roads, and trees at street zoom, paired with localStorage-backed curated (1-150) and procedurally seeded (#151+) entries.',
      },
    ],
  },
  {
    slug: 'ghostcheck',
    name: 'Ghostcheck',
    shortLabel: 'Ghostcheck',
    tagline:
      'Local-first OSINT & digital footprint self-auditor scanning 550 sites from 127.0.0.1 with zero database.',
    summary:
      'Audits your public digital footprint across 550 sites, email/MX/OpenPGP/Gravatar signals, and Google Takeout .mbox archives entirely on your own machine—no database, no query log, and zero third-party tracking.',
    githubUrl: 'https://github.com/Zefa77/ghostcheck',
    githubLabel: 'Zefa77/ghostcheck',
    isRepoDirect: true,
    liveUrl: 'https://zefa77.github.io/ghostcheck/',
    liveLabel: 'Live preview',
    cliCommand: 'node source/server/server.mjs',
    hardwareSlot: 'rf_module',
    hardwareName: 'RF / OSINT Transceiver & Dipole Card',
    sceneTargetT: 0.66,
    metrics: ['550 site checks', '31 automated tests', '0 server deps', '127.0.0.1 only'],
    stack: ['Node.js 22+', 'Vanilla JS', 'Three.js', 'NDJSON', 'React 19', 'node:test'],
    whyItMatters:
      'Gives you an honest, evidence-linked audit of your own public footprint without handing usernames, emails, or .mbox archives to an external SaaS server.',
    howItWorks: [
      {
        title: 'Zero-dep loopback server',
        fileRef: 'source/server/server.mjs',
        detail:
          'Binds strictly to 127.0.0.1:4177 using native node:http and node:dns/promises (resolveMx) with zero runtime packages, zero database, and zero query history. Prioritizes 11 direct public JSON APIs and high-signal platforms first.',
      },
      {
        title: 'NDJSON streaming & 5-worker retry engine',
        fileRef: 'source/engine/username-scan.mjs',
        detail:
          'Streams 550 site checks (11 JSON APIs + 26 primary rules + 513 extended WhatsMyName rules) as application/x-ndjson in batches of 6 via ReadableStream + AbortSignal.any, while 5 concurrent client workers retry only unresolved checkIds.',
      },
      {
        title: 'Evidence-first investigation graph',
        fileRef: 'source/engine/investigation.mjs · connections.mjs',
        detail:
          'Aggregates GitHub profiles/commits, Gravatar links, Launchpad, OpenPGP keys, MX records, and optional breach catalogs into deduplicated, source-linked evidence branches without asserting identity ownership.',
      },
      {
        title: 'In-browser zero-upload .mbox parser',
        fileRef: 'source/engine/inbox.mjs',
        detail:
          'Streams local Google Takeout .mbox archives via file.stream().getReader(), decodes RFC 2047 headers, matches signup and security alerts across 21 major services, masks 4+ digit verification codes, and blocks network calls on /inbox.',
      },
    ],
  },
  {
    slug: 'vocab-ai',
    name: 'Vocab AI',
    shortLabel: 'Vocab AI',
    tagline:
      'Custom LoRA fine-tuned 0.8B local AI (509.9 MiB GGUF) sharpening vague prompts across 8 modes while locking code & paths verbatim.',
    summary:
      'Fine-tuned Qwen3.5-0.8B across 12 linear projection layers on 2,500 curated multi-mode pairs and quantized to a single 509.9 MiB Q4_K_M GGUF for 8 GB CPU-only laptops—cutting validation perplexity by 55.1% and raising verbatim token preservation from 44.4% to 100%.',
    githubUrl: 'https://github.com/Zefa77/vocab-ai',
    githubLabel: 'Zefa77/vocab-ai',
    isRepoDirect: true,
    liveUrl: 'https://zefa77.github.io/vocab-ai/',
    liveLabel: 'Live showcase',
    cliCommand: 'ollama run prompter-v1',
    hardwareSlot: 'keyboard_module',
    hardwareName: '65% Mechanical Control Deck',
    sceneTargetT: 0.78,
    metrics: ['509.9 MiB GGUF', '-55.1% perplexity', '100% token lock', '8 rewrite modes'],
    stack: ['PyTorch', 'Transformers / PEFT LoRA', 'GGUF / Ollama', 'React 19', 'TypeScript', 'Three.js'],
    whyItMatters:
      'Proves a focused 0.8B local specialist can run offline on an 8 GB laptop with deterministic 100% code/URL preservation instead of leaking prompts to a cloud API.',
    howItWorks: [
      {
        title: '8-mode curated training corpus',
        fileRef: 'training/data_v2/',
        detail:
          '2,500 curated (input, mode) to output pairs (2,250 train / 250 val) spanning 8 modes (Normal, Advanced, Technical, Formal, Concise, Spec, Diagnostic, Polish) formatted in ChatML with assistant-only loss masking (-100 over prompt tokens).',
      },
      {
        title: '12-layer LoRA specialist fine-tuning',
        fileRef: 'training/train_qwen35_v2.py',
        detail:
          'Dynamically targets attention, MLP, and gated recurrent projections (q/k/v/o, gate/up/down, in_proj_qkv/z/a/b, out_proj) across 2 epochs, merges LoRA adapters, and benchmarks 16 fixed multi-mode evals (perplexity 22.23 -> 9.99).',
      },
      {
        title: 'Protected-token masking',
        fileRef: 'website/src/lib/liveSharpener.ts',
        detail:
          'Regex extraction isolates inline `code`, https:// URLs, Windows/Unix paths, and quoted strings into deterministic __KEEP_N__ placeholders before rewriting and restores them verbatim afterward—lifting preservation from 44.4% to 100.0%.',
      },
      {
        title: 'Quantized offline Ollama runtime',
        fileRef: 'models/Modelfile',
        detail:
          'Exported as one 509.9 MiB Q4_K_M GGUF with temperature 0.2, top_p 0.9, repeat_penalty 1.15, and ChatML stop tokens so one weight file handles all 8 modes with zero model swaps on CPU.',
      },
    ],
  },
  {
    slug: 'nulan',
    name: 'Nulan',
    shortLabel: 'Nulan',
    tagline:
      'Local Solana token discovery scanner and 4-score evidence terminal with paper-trading outcome tracking.',
    summary:
      'Runs background discovery cycles across DexScreener, RugCheck, and GeckoTerminal, computing four independent evidence-traced scores (Opportunity, Risk, Momentum, Confidence) in local SQLite WAL with a React 19 PWA dashboard. Never executes real trades.',
    githubUrl: 'https://github.com/Zefa77',
    githubLabel: '@Zefa77 on GitHub',
    isRepoDirect: false,
    metrics: ['38 pytest tests', '10-worker pool', '4 evidence scores', 'SQLite WAL'],
    stack: ['Python', 'FastAPI', 'SQLite (WAL)', 'React 19', 'TanStack Query', 'Recharts', 'pytest'],
    whyItMatters:
      'Every single score point carries an auditable evidence trace—missing provider data never pads a score, it explicitly lowers Confidence and flags the gap.',
    howItWorks: [
      {
        title: '10-worker multi-provider discovery loop',
        fileRef: 'api.py · scanner/loop.py · scanner/clients.py',
        detail:
          'A daemon thread runs serialized discovery pulls from DexScreener boosts/profiles and GeckoTerminal new pools, fanning out across a 10-worker ThreadPoolExecutor to enrich each mint with pair stats, RugCheck security reports, and SOL route checks.',
      },
      {
        title: 'Evidence-traced 4-score engine',
        fileRef: 'scanner/scoring_v2.py',
        detail:
          'Computes Opportunity, Risk, Momentum, and Confidence (0-100) where every contribution stores { factor, points, direction, evidence, source }, including wash-trading and identical-percentage split-wallet cluster heuristics.',
      },
      {
        title: 'Paper-trading track record & WAL storage',
        fileRef: 'scanner/analysis.py',
        detail:
          'Stores rolling 24h baselines and hypothetical entry/take-profit/invalidation signals in local SQLite WAL mode without ever holding keys or signing transactions.',
      },
      {
        title: 'React 19 + Recharts PWA terminal',
        fileRef: 'web/',
        detail:
          'Streams FastAPI views into TanStack Query tabs (Overview, Discover, Watchlist, Investigations, Alerts, Track Record) with interactive score attribution breakdowns.',
      },
    ],
  },
  {
    slug: 'mission-control',
    name: 'Mission Control',
    shortLabel: 'Mission Control',
    tagline:
      'Zero-dependency interactive orbital 8-agent workspace with live Canvas pointer trails and SVG performance curves.',
    summary:
      'Lightweight studio prototype built in 247 lines of dependency-free vanilla JS: places 8 production agents on CSS custom-property orbits, renders DPR-clamped Canvas pointer trails, and drives dynamic SVG Bezier charts plus native dialog modals.',
    githubUrl: 'https://github.com/Zefa77',
    githubLabel: '@Zefa77 on GitHub',
    isRepoDirect: false,
    metrics: ['0 dependencies', '247 lines JS', '8 orbital agents', 'Native <dialog>'],
    stack: ['HTML5', 'CSS3', 'Vanilla JS', 'Canvas 2D', 'SVG'],
    whyItMatters:
      'Demonstrates clean progressive-enhancement UI engineering with zero build step, native browser primitives, and live reduced-motion awareness.',
    howItWorks: [
      {
        title: 'CSS custom-property orbital layout',
        fileRef: 'index.html · style.css',
        detail:
          'Positions 8 agents (Scout, Scribe, Stage, Render, Pulse, Seam, Relay, Signal) on --x / --y orbital coordinates with pause/resume orbit toggles and a static roster fallback when JS is unavailable.',
      },
      {
        title: 'DPR-clamped Canvas 2D pointer trail',
        fileRef: 'dashboard.js (enablePointerTrail)',
        detail:
          'Tracks pointer movement on a ResizeObserver-backed overlay canvas with 220 ms point decay, devicePixelRatio clamping, and live prefers-reduced-motion subscriptions.',
      },
      {
        title: 'Multi-series SVG Bezier switcher',
        fileRef: 'dashboard.js',
        detail:
          'Dynamically swaps SVG cubic Bezier performance paths across Views, Watch time, and Subscribers metrics without pulling in a charting library.',
      },
      {
        title: 'Native <dialog> queue & reveal observers',
        fileRef: 'dashboard.js',
        detail:
          'Uses native HTML <dialog> modals for episode inspection and IntersectionObserver section reveals with accessible keyboard escape handling.',
      },
    ],
  },
  {
    slug: 'token-luck-checker',
    name: 'Token Luck Checker',
    shortLabel: 'Luck Checker',
    tagline:
      'Deterministic Next.js 15 seeded PRNG simulator with shareable per-username routes and client-side PNG card export.',
    summary:
      'Hashes any handle through a dual-lane 32-bit avalanche function into a mulberry32 seeded PRNG so the same username always yields the exact same score and rarity tier with zero backend—exporting shareable cards straight to PNG.',
    githubUrl: 'https://github.com/Zefa77',
    githubLabel: '@Zefa77 on GitHub',
    isRepoDirect: false,
    metrics: ['0 backend calls', 'mulberry32 PRNG', 'Shareable routes', 'Instant PNG export'],
    stack: ['Next.js 15', 'React 19', 'TypeScript', 'Tailwind CSS v4', 'Framer Motion', 'html-to-image'],
    whyItMatters:
      'Turns stateless deterministic hashing into reproducible, shareable per-user pages and downloadable social cards without needing a database.',
    howItWorks: [
      {
        title: 'Deterministic avalanche hash & seeded PRNG',
        fileRef: 'src/lib/luck.ts',
        detail:
          'Normalizes handle input (trim + lowercase) through a dual-lane 32-bit avalanche hash (hashUsername) feeding a mulberry32 PRNG to produce reproducible scores (0-100) and rarity tiers (Common through Mythic).',
      },
      {
        title: 'Animated scan choreography',
        fileRef: 'src/app/page.tsx',
        detail:
          'Runs a ~3-second Framer Motion scan reveal sequence and caches recent lookups cleanly in browser localStorage.',
      },
      {
        title: 'Deep-linkable App Router pages',
        fileRef: 'src/app/luck/[username]/page.tsx',
        detail:
          'Serves deterministic /luck/[username] routes that reconstruct identical score cards on any device directly from the URL segment.',
      },
      {
        title: 'Client-side PNG card rasterization',
        fileRef: 'src/app/luck/[username]/page.tsx',
        detail:
          'Captures the styled rarity card DOM node into a crisp downloadable PNG directly in the browser via html-to-image.',
      },
    ],
  },
];

export const FLAGSHIP_PROJECTS = PROJECTS.filter(
  (p): p is ProjectItem & { hardwareSlot: HardwareSlotId; hardwareName: string; sceneTargetT: number } =>
    Boolean(p.hardwareSlot),
);

export const PROJECT_BY_SLUG = new Map<string, ProjectItem>(
  PROJECTS.map((project) => [project.slug, project]),
);
