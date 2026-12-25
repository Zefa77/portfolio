export type HardwareSlotId =
  | 'display_module'
  | 'motherboard_module'
  | 'gpu_module'
  | 'rf_module'
  | 'keyboard_module';

export interface ArchitectureStep {
  shortVerb: string;
  title: string;
  fileRef: string;
  detail: string;
  ioBadge: string;
}

export interface ProjectItem {
  slug: string;
  name: string;
  shortLabel: string;
  pinSubtitle: string;
  category: string;
  tagline: string;
  summary: string;
  accentColor: string;
  accentSecondary: string;
  accentRgb: string;
  problem: string;
  whatItDoes: string;
  keyFeatures: string[];
  exampleUseCase: string;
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

const OWNER_BIO_LEAD =
  'I build open-source developer tools, terminal interfaces, compact local models, and privacy software in TypeScript, Node.js, and Python—zero cloud accounts, zero telemetry, and $0 to run.';

export const OWNER = {
  name: 'Zefa77',
  handle: 'Zefa77',
  githubUrl: 'https://github.com/Zefa77',
  pagesUrl: 'https://zefa77.github.io/',
  tagline:
    'Local-first AI tools, terminal HUDs, and privacy software—built into this machine.',
  aboutHeadline: 'Built to run locally.',
  bioLead: OWNER_BIO_LEAD,
  pillars: [
    {
      title: 'Local-first by default',
      description:
        'Runs offline on your hardware: loopback-only servers, built-in node:sqlite, and CPU-sized models.',
    },
    {
      title: 'Read-only & non-invasive',
      description:
        'Zero hooks, zero cloud sync, and automatic secret redaction before alerts or recovery prompts.',
    },
    {
      title: 'Tested, not hand-waved',
      description:
        '124 automated unit tests across Vitest and node:test, plus 16 fixed multi-mode model evals.',
    },
  ],
  stackGroups: [
    {
      category: 'Runtime & CLI',
      items: [
        'TypeScript',
        'Node.js 22+',
        'ANSI TUI',
        'chokidar',
        'node:sqlite WAL',
        'WebSockets',
      ],
    },
    {
      category: 'Interface & 3D',
      items: ['React 19', 'Vite', 'Three.js', 'NDJSON Streams'],
    },
    {
      category: 'Local AI & Evals',
      items: [
        'Python',
        'PyTorch',
        'PEFT LoRA',
        'GGUF / Ollama',
        'XGBoost / RWKV-7',
        'Vitest / node:test',
      ],
    },
  ],
} as const;

export const PROJECTS: ProjectItem[] = [
  {
    slug: 'foxback',
    name: 'Foxback',
    shortLabel: 'Foxback',
    pinSubtitle: 'Agent Meltdown Guard',
    category: 'Agent Safety',
    tagline:
      'Terminal smoke detector catching AI coding agent meltdowns before tokens burn.',
    summary:
      'Watches Claude Code, Codex CLI, Cursor, Gemini CLI, and Antigravity logs read-only with zero hooks—flagging retry loops, spirals, and mass deletions with 1-key recovery.',
    accentColor: '#ff6b4a',
    accentSecondary: '#ffb067',
    accentRgb: '255, 107, 74',
    problem:
      'AI coding agents can quietly get stuck—repeating the exact same failing test, cycling through the same thoughts, burning tokens, or attempting risky shortcuts like skipping tests or deleting files before you notice.',
    whatItDoes:
      'Run Foxback in a terminal alongside Claude Code, Codex CLI, Cursor, Gemini CLI, or Antigravity. It tails their local log files read-only (no hooks or plugins needed), runs six meltdown detectors on every turn, and triggers native OS alerts with one-key recovery steps before bad edits or runaway costs pile up.',
    keyFeatures: [
      'Monitors 5 major coding agents read-only with zero hooks, file locks, or IDE extensions',
      'Catches identical error repeats, A-B-A-B ping-pong edits, reasoning spirals, token spikes, and mass deletions',
      'Offers one-key Rescue Prompts, clean session handoffs, and safe git checkout undo commands',
      'Automatically scrubs 10 classes of API keys, secrets, and local home paths before alerting',
    ],
    exampleUseCase:
      'An agent fails the same src/auth.ts test 3 times in a row and burns $0.42 retrying identical edits. Foxback fires a RED MELTDOWN alert, redacts any exposed key, and prepares a 1-key rescue prompt telling the agent to stop looping and inspect tsconfig paths instead.',
    githubUrl: 'https://github.com/Zefa77/foxback',
    githubLabel: 'Zefa77/foxback',
    isRepoDirect: true,
    liveUrl: 'https://zefa77.github.io/foxback/',
    liveLabel: 'Live site',
    cliCommand: 'npx foxback-cli',
    hardwareSlot: 'display_module',
    hardwareName: '16:10 OLED Telemetry Display',
    sceneTargetT: 0.56,
    metrics: ['62 Vitest tests', '5 coding agents', '6 meltdown detectors', '1 runtime dep'],
    stack: ['TypeScript', 'Node.js 22+', 'chokidar', 'ANSI TUI', 'Vitest'],
    whyItMatters:
      'Runs 100% locally with zero network calls and one runtime dependency—stopping runaway loops before git state breaks.',
    howItWorks: [
      {
        shortVerb: 'Watch',
        title: 'Read-only tail watcher',
        fileRef: 'desktop/cli/watcher.ts',
        ioBadge: '5 JSONL roots -> 512 KB tail',
        detail:
          'Monitors all 5 coding-agent log roots via chokidar without file locks, reading a 32 KB title header plus tail.',
      },
      {
        shortVerb: 'Parse',
        title: 'Unified transcript parsers',
        fileRef: 'desktop/src/core/parsers/',
        ioBadge: 'Raw logs -> Typed timeline',
        detail:
          'Five agent plugins plus open-json normalize heterogeneous JSONL streams into one timeline of diffs, exit codes, and USD cost.',
      },
      {
        shortVerb: 'Detect',
        title: '6-detector pure analyzer',
        fileRef: 'desktop/src/core/analyzer/',
        ioBadge: 'Timeline -> Severity alerts',
        detail:
          'Idempotent detectors catch normalized error repeats, A-B-A-B ping-ponging, Jaccard >= 0.58 reasoning spirals, token spikes, and mass deletions.',
      },
      {
        shortVerb: 'Rescue',
        title: 'Secret scrubbing & recovery',
        fileRef: 'privacy/scrubber.ts · rescue/prompt-builder.ts',
        ioBadge: 'Secrets -> Redacted 1-key rescue',
        detail:
          'Redacts 10 secret classes and home paths before native OS toasts, 1-key Rescue Prompts, handoffs, or git checkout undo.',
      },
    ],
  },
  {
    slug: 'lynxpace',
    name: 'Lynxpace',
    shortLabel: 'Lynxpace',
    pinSubtitle: 'Live ETA Engine',
    category: 'ETA Telemetry',
    tagline:
      'Local flight tracker predicting remaining tokens, steps, cost, and live finish time.',
    summary:
      'Tails the same 5 coding agent logs and runs a 4 MB CPU model (or optional RWKV-7) to predict remaining work before converting to live seconds.',
    accentColor: '#38bdf8',
    accentSecondary: '#818cf8',
    accentRgb: '56, 189, 248',
    problem:
      'When an AI coding agent is deep inside a multi-file task, you cannot tell whether it will finish in 20 seconds or 6 minutes—or what the remaining turns will cost—so you end up babysitting the terminal.',
    whatItDoes:
      'Lynxpace watches active transcripts from the same 5 coding agents locally and runs a 4 MB CPU model (or optional RWKV-7) to estimate remaining tokens and tool steps first. It then divides that remaining work by real-time execution speed to drive a 1 Hz countdown, cost readout, and a single ALL DONE BY clock across concurrent runs.',
    keyFeatures: [
      'Forecasts remaining tokens, tool steps, and USD cost with 20th–80th percentile ETA bounds',
      'Tags live agent activity phases—thinking, reading, coding, and shell commands—every second',
      'Freezes the timer automatically while waiting on your input and flags +24s / -18s scope spikes',
      'Saves session history in built-in node:sqlite (WAL) and broadcasts live updates to an ANSI TUI and React HUD',
    ],
    exampleUseCase:
      'You run two agents on separate branches at once. Mid-task, one expands scope (+24s spike); Lynxpace recalculates remaining work in 50.4 ms on CPU, shows the 20/80 ETA range, and updates your unified ALL DONE BY clock.',
    githubUrl: 'https://github.com/Zefa77/lynxpace',
    githubLabel: 'Zefa77/lynxpace',
    isRepoDirect: true,
    liveUrl: 'https://zefa77.github.io/lynxpace/',
    liveLabel: 'Live site',
    cliCommand: 'npx lynxpace --demo',
    hardwareSlot: 'motherboard_module',
    hardwareName: 'Workstation Motherboard & Clock PCB',
    sceneTargetT: 0.56,
    metrics: ['31 automated tests', '50.4 ms CPU latency', '23.8 s median error', 'node:sqlite WAL'],
    stack: ['TypeScript', 'Node.js 22+', 'node:sqlite', 'React 19', 'WebSockets', 'XGBoost / RWKV-7'],
    whyItMatters:
      'Forecasts work first, pauses while waiting on you, and computes one unified ALL DONE BY clock across concurrent agents.',
    howItWorks: [
      {
        shortVerb: 'Tail',
        title: 'Incremental tail & phases',
        fileRef: 'src/adapters/watcher.ts · phaseClassifier.ts',
        ioBadge: '5 JSONL logs -> Phase events',
        detail:
          'Reads active transcripts read-only via chokidar, backfills up to 50 sessions per agent, and tags thinking, reading, coding, commands.',
      },
      {
        shortVerb: 'Predict',
        title: 'Work-first prediction bridge',
        fileRef: 'src/engine/etaProvider.ts',
        ioBadge: 'Transcript -> 20/80 quantiles',
        detail:
          'Pipes transcripts over stdin/stdout to predict.py (bge-small + dual-head XGBoost or RWKV-7 0.4B/1.5B) with a seamless offline baseline.',
      },
      {
        shortVerb: 'Track',
        title: 'Pause-aware 1 Hz tracker',
        fileRef: 'src/engine/sessionTracker.ts',
        ioBadge: 'Work + Speed -> Live ETA',
        detail:
          'Divides remaining work by live token/tool speed, freezes during user waits, flags +24s / -18s spikes, and scores accuracy.',
      },
      {
        shortVerb: 'Sync',
        title: 'SQLite WAL & dual HUD',
        fileRef: 'src/store/sqliteStore.ts · src/server/wsHub.ts',
        ioBadge: 'Snapshots -> TUI + React HUD',
        detail:
          'Persists turns in built-in node:sqlite (WAL mode) and broadcasts live WebSocket snapshots to the ANSI TUI and React dashboard.',
      },
    ],
  },
  {
    slug: 'ghostcheck',
    name: 'Ghostcheck',
    shortLabel: 'Ghostcheck',
    pinSubtitle: '550-Site OSINT Audit',
    category: 'Local OSINT',
    tagline:
      'Local-first OSINT auditor scanning 550 sites and .mbox archives from 127.0.0.1 only.',
    summary:
      'Audits public handles across 550 sites, MX/OpenPGP/Gravatar signals, and local Google Takeout .mbox archives entirely on your machine—zero database, zero query log, zero tracking.',
    accentColor: '#34d399',
    accentSecondary: '#2dd4bf',
    accentRgb: '52, 211, 153',
    problem:
      'Auditing where your handles, emails, or forgotten accounts show up online normally forces you to hand private identifiers or inbox exports to cloud OSINT sites that log searches and track users.',
    whatItDoes:
      'Ghostcheck runs a zero-dependency local server bound strictly to 127.0.0.1:4177. Enter a username or drop in a local Google Takeout .mbox archive, and it streams live checks across 550 sites plus MX, OpenPGP, and Gravatar records into a source-linked evidence graph—with zero database rows and zero saved query history.',
    keyFeatures: [
      'Streams 550 site checks (11 JSON APIs, 26 primary, 513 WhatsMyName rules) via 5 batched NDJSON workers',
      'Links GitHub, Gravatar, Launchpad, OpenPGP, MX, and optional breach signals strictly from verifiable evidence',
      'Parses local Google Takeout .mbox archives directly in-browser across 21 services with masked codes and zero uploads',
      'Built on native node:http and node:dns with 0 server dependencies, 0 database tables, and loopback-only binding',
    ],
    exampleUseCase:
      'You audit your own public footprint before a launch. Ghostcheck sweeps 550 sites from 127.0.0.1, verifies matching GitHub, DEV, HN, Keybase, and NPM profiles alongside MX and OpenPGP records, and leaves nothing logged when you close the tab.',
    githubUrl: 'https://github.com/Zefa77/ghostcheck',
    githubLabel: 'Zefa77/ghostcheck',
    isRepoDirect: true,
    liveUrl: 'https://zefa77.github.io/ghostcheck/',
    liveLabel: 'Live preview',
    cliCommand: 'node source/server/server.mjs',
    hardwareSlot: 'rf_module',
    hardwareName: 'RF / OSINT Transceiver & Dipole Card',
    sceneTargetT: 0.56,
    metrics: ['550 site checks', '31 automated tests', '0 server deps', '127.0.0.1 only'],
    stack: ['Node.js 22+', 'Vanilla JS', 'Three.js', 'NDJSON', 'React 19', 'node:test'],
    whyItMatters:
      'Delivers an honest, source-linked footprint audit without handing usernames, emails, or .mbox archives to any cloud SaaS.',
    howItWorks: [
      {
        shortVerb: 'Serve',
        title: 'Zero-dep loopback server',
        fileRef: 'source/server/server.mjs',
        ioBadge: '127.0.0.1:4177 -> 0 DB / 0 deps',
        detail:
          'Binds strictly to 127.0.0.1:4177 with native node:http and node:dns/promises—zero runtime packages, zero database, and zero query history.',
      },
      {
        shortVerb: 'Stream',
        title: 'NDJSON 5-worker scanner',
        fileRef: 'source/engine/username-scan.mjs',
        ioBadge: '550 rules -> Batched NDJSON',
        detail:
          'Streams 11 JSON APIs, 26 primary, and 513 WhatsMyName checks in batches of 6 while 5 workers retry unresolved hits.',
      },
      {
        shortVerb: 'Link',
        title: 'Evidence-first graph',
        fileRef: 'source/engine/investigation.mjs · connections.mjs',
        ioBadge: 'Raw hits -> Linked branches',
        detail:
          'Deduplicates GitHub, Gravatar, Launchpad, OpenPGP, MX, and optional breach signals into source-linked branches without guessing ownership.',
      },
      {
        shortVerb: 'Parse',
        title: 'Zero-upload .mbox parser',
        fileRef: 'source/engine/inbox.mjs',
        ioBadge: '.mbox stream -> Masked audit',
        detail:
          'Streams local Takeout .mbox files in-browser across 21 services, decodes RFC 2047 headers, masks codes, and blocks /inbox calls.',
      },
    ],
  },
  {
    slug: 'vocab-ai',
    name: 'Vocab AI',
    shortLabel: 'Vocab AI',
    pinSubtitle: '0.8B Prompt Model',
    category: 'On-Device AI',
    tagline:
      'Fine-tuned 0.8B GGUF model sharpening prompts across 8 modes while locking code.',
    summary:
      '12-layer LoRA fine-tune of Qwen3.5-0.8B quantized to 509.9 MiB Q4_K_M GGUF for 8 GB CPU laptops—cutting perplexity 55.1% with 100% verbatim code and URL lock.',
    accentColor: '#a78bfa',
    accentSecondary: '#f472b6',
    accentRgb: '167, 139, 250',
    problem:
      'Rushed, ambiguous prompts produce weak AI responses—yet pasting internal filenames, API endpoints, or code snippets into cloud prompt rewriters risks leaking sensitive text or corrupting exact paths and symbols.',
    whatItDoes:
      'Vocab AI is a 0.8B parameter specialist fine-tuned with 12-layer LoRA and packaged into one 509.9 MiB GGUF file that runs offline via Ollama on an 8 GB CPU laptop. Before rewriting a rough prompt in any of 8 modes, it masks inline code, URLs, file paths, and quotes into __KEEP_N__ tokens so every protected symbol comes back 100% verbatim.',
    keyFeatures: [
      'Sharpens messy prompts across 8 rewrite modes (including Technical, Concise, and Spec) from one local model',
      'Locks inline code, file paths, URLs, and quoted strings with __KEEP_N__ placeholders for 100% verbatim accuracy',
      'Quantized to a single 509.9 MiB Q4_K_M GGUF file that runs offline on 8 GB CPU laptops via Ollama',
      'Fine-tuned on 2,500 curated ChatML pairs, dropping evaluation perplexity 55.1% (22.23 down to 9.99)',
    ],
    exampleUseCase:
      'You paste "fix the auth bug in `auth.ts` calling https://api.example.com/v2 asap" in Technical mode. Vocab AI locks both tokens, rewrites the prompt offline into a focused debugging brief, and restores `auth.ts` and the URL untouched.',
    githubUrl: 'https://github.com/Zefa77/vocab-ai',
    githubLabel: 'Zefa77/vocab-ai',
    isRepoDirect: true,
    liveUrl: 'https://zefa77.github.io/vocab-ai/',
    liveLabel: 'Live showcase',
    cliCommand: 'ollama run prompter-v1',
    hardwareSlot: 'keyboard_module',
    hardwareName: '65% Mechanical Control Deck',
    sceneTargetT: 0.56,
    metrics: ['509.9 MiB GGUF', '-55.1% perplexity', '100% token lock', '8 rewrite modes'],
    stack: ['PyTorch', 'Transformers / PEFT LoRA', 'GGUF / Ollama', 'React 19', 'TypeScript', 'Three.js'],
    whyItMatters:
      'Proves a focused 0.8B offline specialist can sharpen prompts deterministically on 8 GB laptops without leaking code to APIs.',
    howItWorks: [
      {
        shortVerb: 'Curate',
        title: '8-mode training corpus',
        fileRef: 'training/data_v2/',
        ioBadge: '2,500 pairs -> ChatML dataset',
        detail:
          'Curated 2,250 train / 250 val pairs across 8 rewrite modes in ChatML with assistant-only -100 prompt loss masking.',
      },
      {
        shortVerb: 'Train',
        title: '12-layer LoRA fine-tuning',
        fileRef: 'training/train_qwen35_v2.py',
        ioBadge: 'Qwen3.5-0.8B -> -55.1% PPL',
        detail:
          'Tunes attention, MLP, and gated recurrent projections over 2 epochs; 16 fixed evals drop perplexity from 22.23 to 9.99.',
      },
      {
        shortVerb: 'Lock',
        title: 'Protected-token masking',
        fileRef: 'website/src/lib/liveSharpener.ts',
        ioBadge: 'Code/URLs -> __KEEP_N__ -> Verbatim',
        detail:
          'Isolates inline code, URLs, paths, and quotes into __KEEP_N__ placeholders before rewriting, lifting verbatim preservation from 44.4% to 100%.',
      },
      {
        shortVerb: 'Run',
        title: 'Offline Ollama GGUF runtime',
        fileRef: 'models/Modelfile',
        ioBadge: '509.9 MiB Q4_K_M -> 8 modes',
        detail:
          'Exports one 509.9 MiB Q4_K_M GGUF (temp 0.2, top_p 0.9) handling all 8 modes on CPU with zero swaps.',
      },
    ],
  },
];

export const FLAGSHIP_PROJECTS = PROJECTS;

export const PROJECT_BY_SLUG = new Map<string, ProjectItem>(
  PROJECTS.map((project) => [project.slug, project]),
);
