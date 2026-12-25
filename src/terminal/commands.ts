import { OWNER, PROJECTS, PROJECT_BY_SLUG, type ProjectItem } from '../data/projects';

export interface CommandResult {
  lines: string[];
  clear?: boolean;
  openUrl?: string;
  scrollToBench?: boolean;
  openModalProject?: ProjectItem;
}

const KNOWN_COMMANDS = [
  'help',
  'projects',
  'how',
  'open',
  'github',
  'whoami',
  'bench',
  'clear',
];

const SLUG_ALIASES: Record<string, string> = {
  foxback: 'foxback',
  'agent-rewind': 'foxback',
  lynxpace: 'lynxpace',
  'ai-eta': 'lynxpace',
  ghostcheck: 'ghostcheck',
  footprint: 'ghostcheck',
  osint: 'ghostcheck',
  vocab: 'vocab-ai',
  'vocab-ai': 'vocab-ai',
  prompter: 'vocab-ai',
};

function resolveProject(arg: string | undefined): ProjectItem | undefined {
  if (!arg) return undefined;
  const key = arg.trim().toLowerCase();
  const mapped = SLUG_ALIASES[key] ?? key;
  return (
    PROJECT_BY_SLUG.get(mapped) ??
    PROJECTS.find((p) => p.slug.startsWith(key) || p.name.toLowerCase().startsWith(key))
  );
}

export function autocompleteInput(raw: string): string {
  const trimmed = raw.trimStart();
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    const cmd = parts[0]?.toLowerCase() ?? '';
    const match = KNOWN_COMMANDS.find((c) => c.startsWith(cmd));
    return match ? match : raw;
  }
  if (parts.length === 2 && (parts[0] === 'how' || parts[0] === 'open')) {
    const target = parts[1]?.toLowerCase() ?? '';
    const match = PROJECTS.find((p) => p.slug.startsWith(target));
    if (match) return `${parts[0]} ${match.slug}`;
  }
  return raw;
}

export function executeTerminalCommand(raw: string): CommandResult {
  const trimmed = raw.trim();
  if (!trimmed) return { lines: [] };

  const [cmdRaw, ...rest] = trimmed.split(/\s+/);
  const cmd = (cmdRaw ?? '').toLowerCase();
  const arg = rest.join(' ');

  if (cmd === 'clear') {
    return { lines: [], clear: true };
  }

  if (cmd === 'help') {
    return {
      lines: [
        'Commands:',
        '  projects         list all 4 builds',
        '  how <slug>       explain how a project works',
        '  open <slug>      open GitHub repo for project',
        '  github           open github.com/Zefa77',
        '  whoami           about Zefa77 & stack',
        '  bench            scroll to full project bench',
        '  clear            reset screen',
      ],
    };
  }

  if (cmd === 'projects' || cmd === 'ls') {
    return {
      lines: [
        'ZEFA-01 Modules (4):',
        '  foxback     github.com/Zefa77/foxback',
        '  lynxpace    github.com/Zefa77/lynxpace',
        '  ghostcheck  github.com/Zefa77/ghostcheck',
        '  vocab-ai    github.com/Zefa77/vocab-ai',
        'Try: how foxback  |  open ghostcheck',
      ],
    };
  }

  if (cmd === 'whoami') {
    return {
      lines: [
        `${OWNER.handle} (${OWNER.githubUrl})`,
        'Local-first AI agent tools, TUIs & privacy software.',
        'TypeScript · Node.js 22+ · React 19 · Python',
        'Zero cloud accounts. Zero telemetry. $0 to run.',
      ],
    };
  }

  if (cmd === 'github') {
    return {
      lines: [`Opening ${OWNER.githubUrl} ...`],
      openUrl: OWNER.githubUrl,
    };
  }

  if (cmd === 'bench' || cmd === 'work') {
    return {
      lines: ['Scrolling to the project bench...'],
      scrollToBench: true,
    };
  }

  if (cmd === 'how') {
    const proj = resolveProject(arg);
    if (!proj) {
      return {
        lines: [
          'Usage: how <slug>  (e.g. how foxback)',
          'Slugs: foxback, lynxpace, ghostcheck, vocab-ai',
        ],
      };
    }
    return {
      lines: [
        `[${proj.name}] github.com/${proj.githubLabel}`,
        ...proj.howItWorks.map((s, idx) => `  0${idx + 1}. ${s.title}`),
        `Opened full architecture spec for ${proj.name}.`,
      ],
      openModalProject: proj,
    };
  }

  if (cmd === 'open') {
    const proj = resolveProject(arg);
    if (!proj) {
      return {
        lines: [
          `Unknown project "${arg || ''}".`,
          'Try: open foxback  |  open lynxpace  |  open ghostcheck  |  open vocab-ai',
        ],
      };
    }
    return {
      lines: [`Opening ${proj.name} -> ${proj.githubUrl}`],
      openUrl: proj.githubUrl,
    };
  }

  // Direct project slug shortcut
  const directProject = resolveProject(cmd);
  if (directProject) {
    return {
      lines: [
        `[${directProject.name}] ${directProject.tagline.slice(0, 52)}`,
        `GitHub: ${directProject.githubUrl}`,
        `Run "how ${directProject.slug}" for full architecture.`,
      ],
    };
  }

  const suggestion = KNOWN_COMMANDS.find((k) => k.startsWith(cmd.slice(0, 2)));
  return {
    lines: [
      `Unknown command "${cmd}".${suggestion ? ` Did you mean "${suggestion}"?` : ''}`,
      'Type "help" to see available commands.',
    ],
  };
}
