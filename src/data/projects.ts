export type WipeKind = 'scanline' | 'halftone' | 'iris' | 'dither';

export interface FlagshipProject {
  id: 'foxback' | 'lynxpace' | 'ghostcheck' | 'vocab-ai';
  index: string;
  name: string;
  year: string;
  wipeKind: WipeKind;
  wipeLabel: string;
  tagline: string;
  description: string;
  howItWorks: Array<{ step: string; detail: string }>;
  screenshots: Array<{
    url: string;
    fallbackUrl?: string;
    caption: string;
    tag: string;
  }>;
  installCmd?: string;
  liveUrl: string;
  repoUrl: string;
  quickStartUrl?: string;
  badges: string[];
  palette: {
    bg: string;
    surface: string;
    surfaceAlt: string;
    ink: string;
    muted: string;
    accent: string;
    accentInk: string;
    border: string;
    spineBg: string;
    spineInk: string;
    spineAccent: string;
    wipeColor: string;
    glow: string;
  };
  fontClass: string;
}

export interface ArchiveProject {
  id: string;
  name: string;
  shortLabel: string;
  lead: string;
  body: string;
  year: string;
  stack: string[];
  repoUrl: string;
  liveUrl?: string;
  liveLabel?: string;
  flood: string;
  floodDeep: string;
  on: string;
  muted: string;
  pop: string;
  popInk: string;
  cardBg: string;
  icon: 'foxback' | 'lynxpace' | 'ghostcheck' | 'vocab';
  previewKind: 'foxback' | 'lynxpace' | 'ghostcheck' | 'vocab';
  shotUrl: string;
}

export const FLAGSHIP_PROJECTS: FlagshipProject[] = [
  {
    id: 'foxback',
    index: '01/04',
    name: 'Foxback',
    year: 'Dec 2026',
    wipeKind: 'scanline',
    wipeLabel: 'foxback · 8-band crt shutter · ← / →',
    tagline: 'Terminal smoke detector for AI coding agents.',
    description:
      'Watches local session logs from Claude Code, Codex CLI, Cursor, Gemini CLI, and Antigravity in real time — read-only, zero hooks, $0 to run. Catches retry loops, reasoning spirals, token spikes, and mass file deletions before an agent burns your session.',
    howItWorks: [
      { step: '01 · Read-Only Tail', detail: 'Streams local JSONL agent logs directly from disk with zero hooks or proxy overhead.' },
      { step: '02 · Anomaly Scoring', detail: 'Detects edit/fail retry loops, token spikes, context thrash, and mass file deletions.' },
      { step: '03 · One-Key Rescue', detail: 'Scrubs secrets automatically and generates a clean handoff prompt to recover the session.' },
    ],
    screenshots: [
      {
        url: 'https://raw.githubusercontent.com/Zefa77/foxback/main/assets/preview-terminal.svg',
        fallbackUrl: 'https://raw.githubusercontent.com/Zefa77/portfolio/main/public/shots/foxback.jpg',
        caption: 'Foxback live terminal telemetry cockpit monitoring agent traces',
        tag: 'TUI COCKPIT',
      },
      {
        url: 'https://raw.githubusercontent.com/Zefa77/portfolio/main/public/shots/foxback.jpg',
        caption: 'Foxback web overview & quickstart capture',
        tag: 'LIVE SITE',
      },
    ],
    installCmd: 'npx foxback-cli',
    liveUrl: 'https://zefa77.github.io/foxback/',
    quickStartUrl: 'https://zefa77.github.io/foxback/quickstart.html',
    repoUrl: 'https://github.com/Zefa77/foxback',
    badges: ['TypeScript', 'Node.js 22+', 'TUI Cockpit', '62 Tests'],
    palette: {
      bg: '#05070A',
      surface: '#0B0F14',
      surfaceAlt: '#121820',
      ink: '#F1F5F9',
      muted: '#8896A8',
      accent: '#FF9F0A',
      accentInk: '#05070A',
      border: 'rgba(255, 159, 10, 0.24)',
      spineBg: '#090C11',
      spineInk: '#FF9F0A',
      spineAccent: '#FF3B30',
      wipeColor: '#FF9F0A',
      glow: 'rgba(255, 159, 10, 0.16)',
    },
    fontClass: 'font-foxback',
  },
  {
    id: 'lynxpace',
    index: '02/04',
    name: 'Lynxpace',
    year: 'Dec 2026',
    wipeKind: 'halftone',
    wipeLabel: 'lynxpace · arctic sonar sweep · ← / →',
    tagline: '100% local flight tracker & ETA speedometer for AI coding agents.',
    description:
      'Reads the same local agent logs and pairs them with lynxhorizon-1 (CPU lite + RWKV-7 flash/pro checkpoints) to forecast remaining tokens, tool steps, cost, and live [low–high] finish bands — zero cloud API keys.',
    howItWorks: [
      { step: '01 · Work-First Forecast', detail: 'Predicts remaining tokens and tool steps first, then converts to seconds from live speed.' },
      { step: '02 · Local lynxhorizon-1', detail: 'Runs CPU lite XGBoost+BGE or local RWKV-7 0.4B/1.5B checkpoints with 23.0s MAE.' },
      { step: '03 · Arctic HUD & SQLite', detail: 'Streams pause-aware phase breakdowns and scope-spike alerts backed by node:sqlite.' },
    ],
    screenshots: [
      {
        url: 'https://raw.githubusercontent.com/Zefa77/lynxpace/main/assets/preview-dashboard.png',
        fallbackUrl: 'https://raw.githubusercontent.com/Zefa77/portfolio/main/public/shots/lynxpace.jpg',
        caption: 'Lynxpace Arctic Ice Web Dashboard with live ETA bands & velocity',
        tag: 'ARCTIC HUD',
      },
      {
        url: 'https://raw.githubusercontent.com/Zefa77/portfolio/main/public/shots/lynxpace.jpg',
        caption: 'Lynxpace flight tracker overview capture',
        tag: 'LIVE CAPTURE',
      },
    ],
    installCmd: 'npx lynxpace --demo',
    liveUrl: 'https://zefa77.github.io/lynxpace/',
    quickStartUrl: 'https://zefa77.github.io/lynxpace/quickstart.html',
    repoUrl: 'https://github.com/Zefa77/lynxpace',
    badges: ['TypeScript', 'lynxhorizon-1', 'node:sqlite', 'Arctic HUD'],
    palette: {
      bg: '#F4F8FC',
      surface: '#FFFFFF',
      surfaceAlt: '#E6F0FA',
      ink: '#0B2545',
      muted: '#486581',
      accent: '#0284C7',
      accentInk: '#FFFFFF',
      border: 'rgba(11, 37, 69, 0.12)',
      spineBg: '#E3EFFB',
      spineInk: '#0B2545',
      spineAccent: '#0284C7',
      wipeColor: '#0284C7',
      glow: 'rgba(2, 132, 199, 0.12)',
    },
    fontClass: 'font-lynxpace',
  },
  {
    id: 'ghostcheck',
    index: '03/04',
    name: 'Ghostcheck',
    year: 'Dec 2026',
    wipeKind: 'iris',
    wipeLabel: 'ghostcheck · orbital iris aperture · ← / →',
    tagline: 'Local-first OSINT & digital footprint auditor across 550+ sites.',
    description:
      'Audits usernames, emails, GitHub, Gravatar, OpenPGP, local .mbox archives, and breach catalogs directly from 127.0.0.1. Streams confirmed hits into a Three.js orbital UI with zero database, zero history, and clean JSON/PDF exports.',
    howItWorks: [
      { step: '01 · 127.0.0.1 Local Audit', detail: 'Zero database, zero search history, zero third-party tracking — everything stays on localhost.' },
      { step: '02 · 550+ Live Adapters', detail: 'Streams concurrent checks across usernames, emails, OpenPGP, .mbox archives, and breaches.' },
      { step: '03 · Orbital UI & Exports', detail: 'Visualizes confirmed hits in a Three.js orbital graph with one-click JSON and PDF exports.' },
    ],
    screenshots: [
      {
        url: 'https://raw.githubusercontent.com/Zefa77/ghostcheck/main/assets/ghostcheck-scan-v2.png',
        fallbackUrl: 'https://raw.githubusercontent.com/Zefa77/portfolio/main/public/shots/ghostcheck.jpg',
        caption: 'Ghostcheck live streaming username scan & confirmed profile cards',
        tag: 'LIVE SCAN',
      },
      {
        url: 'https://raw.githubusercontent.com/Zefa77/ghostcheck/main/assets/ghostcheck-demo.webp',
        caption: 'Ghostcheck Three.js orbital landing interface',
        tag: 'ORBITAL UI',
      },
    ],
    installCmd: 'npx ghostcheck --sample',
    liveUrl: 'https://zefa77.github.io/ghostcheck/',
    repoUrl: 'https://github.com/Zefa77/ghostcheck',
    badges: ['Node.js', 'Three.js', '550+ Sites', 'Zero Tracking'],
    palette: {
      bg: '#0B0714',
      surface: '#130D22',
      surfaceAlt: '#1C1433',
      ink: '#F5F3FF',
      muted: '#A398C4',
      accent: '#00F5D4',
      accentInk: '#061614',
      border: 'rgba(0, 245, 212, 0.24)',
      spineBg: '#100A1D',
      spineInk: '#00F5D4',
      spineAccent: '#C084FC',
      wipeColor: '#00F5D4',
      glow: 'rgba(0, 245, 212, 0.16)',
    },
    fontClass: 'font-ghostcheck',
  },
  {
    id: 'vocab-ai',
    index: '04/04',
    name: 'Vocab AI',
    year: 'Dec 2026',
    wipeKind: 'dither',
    wipeLabel: 'vocab-ai · 12-band louver matrix · ← / →',
    tagline: 'Local 0.8B vocabulary & prompt-sharpening AI with Neural Vortex.',
    description:
      'Runs an ultra-compact 0.8B parameter language model locally to sharpen fuzzy prompts into high-precision technical instructions, paired with an interactive particle Neural Vortex and deep latent-space telemetry.',
    howItWorks: [
      { step: '01 · 0.8B Local Weights', detail: 'Fine-tuned compact transformer running completely offline for sub-100ms lexical rewrites.' },
      { step: '02 · Attention Re-Weighting', detail: 'Identifies vague tokens and replaces them with concrete constraints, types, and actions.' },
      { step: '03 · Neural Vortex Web UI', detail: 'Maps embedding density and perplexity drop onto a real-time particle field.' },
    ],
    screenshots: [
      {
        url: 'https://raw.githubusercontent.com/Zefa77/portfolio/main/public/shots/vocab-ai.jpg',
        fallbackUrl: 'https://raw.githubusercontent.com/Zefa77/vocab-ai/main/website/src/assets/atrium-hero.jpg',
        caption: 'Vocab AI Interactive Neural Vortex & local 0.8B prompt workbench',
        tag: 'NEURAL VORTEX',
      },
      {
        url: 'https://raw.githubusercontent.com/Zefa77/vocab-ai/main/website/src/assets/atrium-hero.jpg',
        caption: 'Vocab AI visual atrium hero & model showcase',
        tag: 'AI LAB',
      },
    ],
    liveUrl: 'https://zefa77.github.io/vocab-ai/',
    repoUrl: 'https://github.com/Zefa77/vocab-ai',
    badges: ['TypeScript', '0.8B Local LLM', 'Neural Vortex', 'Prompt Craft'],
    palette: {
      bg: '#F6F3EC',
      surface: '#FFFFFF',
      surfaceAlt: '#ECE7DC',
      ink: '#180E16',
      muted: '#665360',
      accent: '#9D174D',
      accentInk: '#FFFFFF',
      border: 'rgba(24, 14, 22, 0.14)',
      spineBg: '#EFEAE0',
      spineInk: '#9D174D',
      spineAccent: '#4338CA',
      wipeColor: '#9D174D',
      glow: 'rgba(157, 23, 77, 0.12)',
    },
    fontClass: 'font-vocab',
  },
];

export const ARCHIVE_PROJECTS: ArchiveProject[] = [
  {
    id: 'foxback-deep',
    name: 'FOXBACK',
    shortLabel: 'Foxback',
    lead: 'Zero-hook terminal smoke detector for AI coding agents.',
    body: 'Watches Claude Code, Codex CLI, Cursor, Gemini CLI, and Antigravity read-only on 127.0.0.1. Catches retry loops, reasoning spirals, token spikes, and mass file deletions — then scrubs secrets and hands you a one-key rescue prompt.',
    year: 'Dec 2026',
    stack: ['TypeScript', 'Node.js 22+', 'TUI Cockpit', '62 Tests', 'Zero Hooks'],
    repoUrl: 'https://github.com/Zefa77/foxback',
    liveUrl: 'https://zefa77.github.io/foxback/',
    liveLabel: 'Live Site',
    flood: '#EA580C',
    floodDeep: '#7C2D12',
    on: '#FFF7ED',
    muted: 'rgba(255, 247, 237, 0.78)',
    pop: '#FDE047',
    popInk: '#1A0B02',
    cardBg: 'rgba(28, 12, 4, 0.72)',
    icon: 'foxback',
    previewKind: 'foxback',
    shotUrl: 'https://raw.githubusercontent.com/Zefa77/foxback/main/assets/preview-terminal.svg',
  },
  {
    id: 'lynxpace-deep',
    name: 'LYNXPACE',
    shortLabel: 'Lynxpace',
    lead: '100% local flight tracker & ETA speedometer powered by lynxhorizon-1.',
    body: 'Predicts remaining tokens, tool steps, session cost, and live [low–high] finish bands directly from local JSONL logs using CPU lite or local RWKV-7 checkpoints — with Snow Country TUI, Arctic Ice web HUD, and node:sqlite history.',
    year: 'Dec 2026',
    stack: ['TypeScript', 'lynxhorizon-1', 'RWKV-7', 'node:sqlite', '23.0s MAE'],
    repoUrl: 'https://github.com/Zefa77/lynxpace',
    liveUrl: 'https://zefa77.github.io/lynxpace/',
    liveLabel: 'Live Site',
    flood: '#0284C7',
    floodDeep: '#0C4A6E',
    on: '#F0F9FF',
    muted: 'rgba(240, 249, 255, 0.8)',
    pop: '#BAE6FD',
    popInk: '#082F49',
    cardBg: 'rgba(7, 36, 62, 0.68)',
    icon: 'lynxpace',
    previewKind: 'lynxpace',
    shotUrl: 'https://raw.githubusercontent.com/Zefa77/lynxpace/main/assets/preview-dashboard.png',
  },
  {
    id: 'ghostcheck-deep',
    name: 'GHOSTCHECK',
    shortLabel: 'Ghostcheck',
    lead: 'Local-first OSINT & digital footprint auditor across 550+ sites.',
    body: 'Streams live checks across usernames, emails, GitHub, Gravatar, OpenPGP, local .mbox archives, and breach catalogs into a Three.js orbital UI directly from 127.0.0.1 — zero database, zero tracking, clean JSON/PDF exports.',
    year: 'Dec 2026',
    stack: ['Node.js', 'TypeScript', 'Three.js', '550+ Adapters', 'Zero DB'],
    repoUrl: 'https://github.com/Zefa77/ghostcheck',
    liveUrl: 'https://zefa77.github.io/ghostcheck/',
    liveLabel: 'Live Preview',
    flood: '#0D9488',
    floodDeep: '#115E59',
    on: '#F0FDFA',
    muted: 'rgba(240, 253, 250, 0.8)',
    pop: '#5EEAD4',
    popInk: '#042F2E',
    cardBg: 'rgba(4, 47, 46, 0.7)',
    icon: 'ghostcheck',
    previewKind: 'ghostcheck',
    shotUrl: 'https://raw.githubusercontent.com/Zefa77/ghostcheck/main/assets/ghostcheck-scan-v2.png',
  },
  {
    id: 'vocab-deep',
    name: 'VOCAB AI',
    shortLabel: 'Vocab AI',
    lead: 'Local 0.8B vocabulary & prompt-sharpening AI with Neural Vortex.',
    body: 'Compact offline 0.8B transformer that rewrites vague prompts into crisp, high-specificity technical instructions in milliseconds, paired with an interactive particle Neural Vortex and latent-space telemetry.',
    year: 'Dec 2026',
    stack: ['TypeScript', '0.8B Local LLM', 'Neural Vortex', 'Prompt Craft', 'Offline'],
    repoUrl: 'https://github.com/Zefa77/vocab-ai',
    liveUrl: 'https://zefa77.github.io/vocab-ai/',
    liveLabel: 'Live Site',
    flood: '#6D28D9',
    floodDeep: '#3B0764',
    on: '#F5F3FF',
    muted: 'rgba(245, 243, 255, 0.8)',
    pop: '#F472B6',
    popInk: '#2E054E',
    cardBg: 'rgba(34, 8, 62, 0.72)',
    icon: 'vocab',
    previewKind: 'vocab',
    shotUrl: 'https://raw.githubusercontent.com/Zefa77/portfolio/main/public/shots/vocab-ai.jpg',
  },
];
