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
  hardwareSlot: HardwareSlotId;
  hardwareName: string;
  sceneTargetT: number;
  metrics: string[];
  stack: string[];
  howItWorks: ArchitectureStep[];
  whyItMatters: string;
}

export const OWNER = {
  name: 'Zefa77',
  handle: 'Zefa77',
  githubUrl: 'https://github.com/Zefa77',
  pagesUrl: 'https://zefa77.github.io/',
  tagline:
    'Local-first AI agent tools, terminal interfaces, and privacy software. This computer is made of them.',
  bioParagraphs: [
    'I build local-first developer tools, terminal UIs, compact local models, and privacy software in TypeScript, Node.js, and Python. Everything runs directly on your machine—zero cloud accounts, zero telemetry, and $0 to run.',
    'Foxback and Lynxpace watch the exact same five local coding-agent log streams (Claude Code, Codex CLI, Cursor, Gemini CLI, and Antigravity) read-only with zero hooks—one catches retry spirals and destructive edits, while the other forecasts remaining tokens, steps, and finish time on CPU.',
    'Ghostcheck audits public digital footprints across 550 sites and parses Google Takeout .mbox archives from 127.0.0.1 with zero database, and Vocab AI ships a LoRA fine-tuned 0.8B GGUF model (509.9 MiB) that sharpens prompts while keeping code and paths locked verbatim.',
  ],
  pillars: [
    {
      title: 'AI Coding Agent Observability',
      description:
        'Foxback and Lynxpace read five local JSONL agent log streams read-only with zero hooks—catching meltdowns and predicting live ETAs offline.',
    },
    {
      title: 'Local Privacy & OSINT Auditing',
      description:
        'Ghostcheck checks 550 sites from 127.0.0.1 with zero database and parses Google Takeout .mbox archives entirely inside the browser.',
    },
    {
      title: 'On-Device Specialist Models',
      description:
        'Vocab AI runs a 12-layer LoRA fine-tuned 0.8B Q4_K_M GGUF (509.9 MiB) on 8 GB CPU laptops with 100% verbatim code and URL preservation.',
    },
  ],
  stackLedger: [
    {
      tech: 'TypeScript & Node.js 22+',
      role: 'zero-hook CLI/TUIs, built-in node:sqlite WAL stores, and zero-dep loopback servers',
    },
    {
      tech: 'React 19 & Vite',
      role: 'live telemetry HUDs, streaming scan UIs, and static GitHub Pages builds',
    },
    {
      tech: 'Python, PyTorch & PEFT',
      role: '12-layer LoRA fine-tuning, GGUF quantization, and XGBoost / RWKV-7 CPU inference',
    },
    {
      tech: 'SQLite WAL, WebSockets & NDJSON',
      role: 'local-first history persistence, live session broadcast, and batched HTTP streaming',
    },
    {
      tech: 'Vitest, node:test & eval suites',
      role: '124 automated unit tests plus fixed multi-mode model benchmarks across all 4 repos',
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
    sceneTargetT: 0.3,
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
    sceneTargetT: 0.45,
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
    sceneTargetT: 0.6,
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
    sceneTargetT: 0.75,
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
];

export const FLAGSHIP_PROJECTS = PROJECTS;

export const PROJECT_BY_SLUG = new Map<string, ProjectItem>(
  PROJECTS.map((project) => [project.slug, project]),
);
