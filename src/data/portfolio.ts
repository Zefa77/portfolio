export type StageId =
  | 'hero'
  | 'foxback'
  | 'lynxpace'
  | 'ghostcheck'
  | 'vocabai'
  | 'about';

export interface ProjectLink {
  label: string;
  href: string;
  primary?: boolean;
}

export interface ProjectCaseStudy {
  problem: string;
  solution: string;
  architecture: string[];
  localFirstGuarantee: string;
}

export interface PortfolioStage {
  id: StageId;
  index: number;
  depthMeters: number;
  chapterLabel: string;
  creatureName: string;
  hasPredatorDive?: boolean;
  category: string;
  title: string;
  gradientClass: string;
  headline: string;
  description: string;
  highlights: { label: string; value: string }[];
  stack: string[];
  links: ProjectLink[];
  caseStudy?: ProjectCaseStudy;
  oceanTheme: {
    deep: [number, number, number];
    mid: [number, number, number];
    bright: [number, number, number];
    gold: [number, number, number];
    accent: [number, number, number];
  };
}

export const PORTFOLIO_STAGES: PortfolioStage[] = [
  {
    id: 'hero',
    index: 0,
    depthMeters: 0,
    chapterLabel: 'Lake Surface',
    creatureName: 'Midnight Lake · Gilded Koi',
    category: 'Local-First Systems & AI DevTools',
    title: 'ZEFA77',
    gradientClass: 'grad-gold-pearl',
    headline: 'I build dev tools that never leave your machine.',
    description:
      'Independent software engineer crafting fast, privacy-native tools for AI coding workflows, live agent telemetry, and local OSINT. Dive below the lake surface to explore four open-source systems.',
    highlights: [
      { value: '4', label: 'Local-First Tools' },
      { value: '0 KB', label: 'Cloud Telemetry' },
      { value: '100%', label: 'On-Device Runtime' },
    ],
    stack: ['TypeScript', 'Three.js / GLSL', 'Node.js', 'Local LLMs', 'CLI Systems'],
    links: [
      { label: 'Dive into the lake', href: '#foxback', primary: true },
      { label: 'About & Stack', href: '#about' },
      { label: 'GitHub', href: 'https://github.com/Zefa77' },
    ],
    oceanTheme: {
      deep: [0.02, 0.044, 0.135],
      mid: [0.055, 0.13, 0.31],
      bright: [0.13, 0.29, 0.56],
      gold: [0.97, 0.8, 0.46],
      accent: [0.94, 0.36, 0.22],
    },
  },
  {
    id: 'foxback',
    index: 1,
    depthMeters: 120,
    chapterLabel: 'Foxback',
    creatureName: 'Upper Lake · Fox Dive & Shoal',
    hasPredatorDive: true,
    category: 'AI Agent Watchdog · Live Telemetry',
    title: 'Foxback',
    gradientClass: 'grad-vermilion-gold',
    headline: 'A smoke detector for AI coding agents.',
    description:
      'Same test, same stack trace, third retry in a row? Foxback monitors your local agent sessions in real time, catches spend loops instantly, and hands you a surgical rescue prompt or one-click git undo.',
    highlights: [
      { value: '3× Loop', label: 'Instant Detection' },
      { value: 'Live $', label: 'Session Burn Tracking' },
      { value: '1-Click', label: 'Rescue & Git Undo' },
    ],
    stack: ['TypeScript', 'Terminal UI', 'Claude Code', 'Codex CLI', 'Git Hooks'],
    links: [
      { label: 'Live Site', href: 'https://zefa77.github.io/foxback/', primary: true },
      { label: 'Source Code', href: 'https://github.com/Zefa77/foxback' },
    ],
    caseStudy: {
      problem:
        'Autonomous coding agents silently burn tokens and wall-clock time retrying identical failing tests or oscillating between broken patches.',
      solution:
        'Foxback tails local agent telemetry without proxy servers, detects semantic retry loops across test runs, and surfaces an exact diagnostic proof with a tailored rescue prompt.',
      architecture: [
        'Local filesystem & PTY log watcher supporting Claude Code, Codex CLI, and Antigravity concurrently',
        'Fingerprint deduplicator that matches repeated failing assertions and error signatures across turns',
        'Zero-latency rescue engine generating copyable recovery prompts and scoped git-revert commands',
      ],
      localFirstGuarantee:
        'Reads only local session logs on your machine. Zero external API calls, zero telemetry uploads, works completely offline.',
    },
    oceanTheme: {
      deep: [0.018, 0.04, 0.138],
      mid: [0.052, 0.125, 0.305],
      bright: [0.135, 0.275, 0.54],
      gold: [0.98, 0.79, 0.44],
      accent: [0.96, 0.34, 0.21],
    },
  },
  {
    id: 'lynxpace',
    index: 2,
    depthMeters: 280,
    chapterLabel: 'Lynxpace',
    creatureName: 'Mid-Water · Jellyfish & Lynx Strike',
    hasPredatorDive: true,
    category: 'Predictive ETA · Multi-Agent Pace',
    title: 'Lynxpace',
    gradientClass: 'grad-ice-gold',
    headline: 'Your agent says “Working…”. This says how long.',
    description:
      'Predicts remaining tokens and reasoning steps from live session history, then divides by your real rolling throughput so you know exactly when parallel agents will land.',
    highlights: [
      { value: '89%', label: '7-Day ETA Accuracy' },
      { value: 'Multi-Agent', label: 'Parallel Run View' },
      { value: 'Real-Time', label: 'Tokens / Sec Pace' },
    ],
    stack: ['TypeScript', 'Adaptive Regression', 'Local Telemetry', 'Canvas Charts'],
    links: [
      { label: 'Live Site', href: 'https://zefa77.github.io/lynxpace/', primary: true },
      { label: 'Source Code', href: 'https://github.com/Zefa77/lynxpace' },
    ],
    caseStudy: {
      problem:
        'Running multiple AI coding sessions in parallel leaves you staring at indeterminate spinners with no clue whether a task takes 40 seconds or 12 minutes.',
      solution:
        'Lynxpace learns task-shape velocity curves locally over a rolling 7-day window and computes live wall-clock completion estimates for every active agent.',
      architecture: [
        'Adaptive pace estimator combining token throughput, tool-call latency, and remaining step distribution',
        'Unified multi-agent cockpit showing completion timestamps, speed XP, and progress confidence bands',
        'Lightweight read-only daemon that consumes negligible CPU while staying pinned in a corner window',
      ],
      localFirstGuarantee:
        'All historical velocity curves are stored strictly in local storage with zero cloud sync or API keys required.',
    },
    oceanTheme: {
      deep: [0.016, 0.036, 0.145],
      mid: [0.044, 0.118, 0.315],
      bright: [0.115, 0.275, 0.565],
      gold: [0.96, 0.81, 0.48],
      accent: [0.95, 0.36, 0.24],
    },
  },
  {
    id: 'ghostcheck',
    index: 3,
    depthMeters: 500,
    chapterLabel: 'Ghostcheck',
    creatureName: 'Twilight Trench · Seahorse & Ghost Owl',
    category: 'Local Privacy OSINT · Footprint Audit',
    title: 'Ghostcheck',
    gradientClass: 'grad-cobalt-gold',
    headline: 'Find every old account you forgot about.',
    description:
      'Audits your username across 550+ platforms directly from your own computer—mapping forgotten profiles, email exposure, and legacy footprints with no central database and zero search history.',
    highlights: [
      { value: '550+', label: 'Sites Scanned' },
      { value: '0 Logs', label: 'No Search History' },
      { value: '4 Modes', label: 'Handle · Mail · Breach' },
    ],
    stack: ['TypeScript', 'Concurrent Scanner', 'Privacy OSINT', 'Constellation UI'],
    links: [
      { label: 'Explore on GitHub', href: 'https://github.com/Zefa77', primary: true },
      { label: 'Deep Dive', href: '#case-ghostcheck' },
    ],
    caseStudy: {
      problem:
        'Web-based username lookup services log every handle you query, rate-limit results, or lock breach audits behind sketchy trackers.',
      solution:
        'Ghostcheck runs a high-concurrency local scanner right on your machine, visualizing discovered handles in a live orbital constellation while leaving zero server trace.',
      architecture: [
        'Rule-based signature engine validating 550+ public endpoints with adaptive concurrency and backoff',
        'Four audit surfaces in one workspace: Username discovery, Email checks, Mailbox hygiene, and Breach triage',
        'Instant cancel & ephemeral in-memory state so nothing persists after you close the window',
      ],
      localFirstGuarantee:
        'Runs 100% client/local side—no backend database, no account required, and zero query logging.',
    },
    oceanTheme: {
      deep: [0.015, 0.032, 0.138],
      mid: [0.048, 0.12, 0.32],
      bright: [0.13, 0.29, 0.58],
      gold: [0.98, 0.83, 0.5],
      accent: [0.95, 0.38, 0.24],
    },
  },
  {
    id: 'vocabai',
    index: 4,
    depthMeters: 720,
    chapterLabel: 'Vocab AI',
    creatureName: 'Deep Abyss · Caustic Humpback Whale',
    category: 'Local Prompt Intelligence · On-Device LLM',
    title: 'Vocab AI',
    gradientClass: 'grad-pearl-gold',
    headline: 'Prompt intelligence, without the noise.',
    description:
      'Turns rough, vague wording into sharp, directional engineering prompts as you type—preserving your exact code identifiers, file paths, and URLs verbatim via a 500 MB local model.',
    highlights: [
      { value: '500 MB', label: 'Local Quantized Model' },
      { value: 'Verbatim', label: 'Code & Path Preservation' },
      { value: 'Instant', label: 'As-You-Type Rewrite' },
    ],
    stack: ['On-Device LLM', 'WebGPU / Local Runtime', 'Prompt AST', 'TypeScript'],
    links: [
      { label: 'Explore on GitHub', href: 'https://github.com/Zefa77', primary: true },
      { label: 'Deep Dive', href: '#case-vocabai' },
    ],
    caseStudy: {
      problem:
        'Prompt enhancers in the cloud add seconds of latency, mangle file paths and code tokens, and send proprietary repo snippets to third-party servers.',
      solution:
        'Vocab AI (Prompter) pairs a lightweight 500 MB local language model with a token-locking parser that guarantees code symbols, paths, and URLs remain untouched while tightening intent.',
      architecture: [
        'Span-locking tokenizer that shields backticks, file paths, flags, and URLs before inference',
        'Compact 500 MB quantized model running entirely on your laptop GPU/CPU with sub-second response',
        'Side-by-side diff preview letting you accept, tighten, or revert sharpened prompts in one keystroke',
      ],
      localFirstGuarantee:
        'Your prompts and source context never touch an external API. Runs 100% locally on your own hardware.',
    },
    oceanTheme: {
      deep: [0.012, 0.032, 0.122],
      mid: [0.052, 0.14, 0.34],
      bright: [0.16, 0.34, 0.63],
      gold: [0.99, 0.84, 0.5],
      accent: [0.96, 0.38, 0.22],
    },
  },
  {
    id: 'about',
    index: 5,
    depthMeters: 900,
    chapterLabel: 'About',
    creatureName: 'Abyssal Core',
    category: 'Builder · Philosophy · Contact',
    title: 'Crafted Locally',
    gradientClass: 'grad-gold-pearl',
    headline: 'Software should feel faster, calmer, and strictly yours.',
    description:
      'I obsess over the space where developer tooling, real-time telemetry, and tactile interfaces meet. Every project above runs locally on your hardware with zero bloat, zero cloud lock-in, and sub-second responsiveness.',
    highlights: [
      { value: 'Local-First', label: 'Default Architecture' },
      { value: 'Open Source', label: 'Inspectable Code' },
      { value: '60 FPS', label: 'Tactile Interfaces' },
    ],
    stack: [
      'TypeScript',
      'React & Vite',
      'Three.js / WebGL / GLSL',
      'Node.js & CLI Tooling',
      'Local LLM Inference',
      'Agent Telemetry',
      'Systems UI Design',
      'Privacy OSINT',
    ],
    links: [
      { label: 'GitHub @Zefa77', href: 'https://github.com/Zefa77', primary: true },
      { label: 'Return to Surface', href: '#hero' },
    ],
    oceanTheme: {
      deep: [0.014, 0.03, 0.11],
      mid: [0.045, 0.115, 0.285],
      bright: [0.125, 0.275, 0.54],
      gold: [1.0, 0.83, 0.47],
      accent: [0.95, 0.39, 0.23],
    },
  },
];

export const CAPABILITY_GROUPS = [
  {
    title: 'AI & Agent Tooling',
    items: [
      'Loop detection & session telemetry',
      'Multi-agent throughput & ETA modeling',
      'On-device quantized LLM workflows',
      'Developer CLI & terminal cockpits',
    ],
  },
  {
    title: 'Frontend & Graphics',
    items: [
      'Three.js, WebGL & custom GLSL shaders',
      '60 FPS scroll choreography & motion',
      'Zero-bloat TypeScript interfaces',
      'Interactive live data visualization',
    ],
  },
  {
    title: 'Local-First Systems',
    items: [
      'Zero-telemetry privacy architecture',
      'High-concurrency local scanning',
      'Offline-capable desktop & web tools',
      'Clean, inspectable open-source code',
    ],
  },
];
