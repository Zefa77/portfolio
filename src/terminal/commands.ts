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
        '  projects         list all 4 local-first builds',
        '  how <slug>       open 4-step pipeline for a build',
        '  open <slug>      open GitHub repo for a build',
        '  github           open github.com/Zefa77',
        '  whoami           about Zefa77 & core stack',
        '  bench            scroll to the project showcase',
        '  clear            reset screen',
      ],
    };
  }

  if (cmd === 'projects' || cmd === 'ls') {
    return {
      lines: [
        `ZEFA-01 Builds (${PROJECTS.length}):`,
        ...PROJECTS.map((p) => `  ${p.slug.padEnd(11)} ${p.pinSubtitle} · ${p.category}`),
        'Try: how foxback  |  open ghostcheck',
      ],
    };
  }

  if (cmd === 'whoami') {
    const stackPreview = OWNER.stackGroups
      .map((g) => g.items.slice(0, 2).join(', '))
      .join(' · ');
    return {
      lines: [
        `${OWNER.handle} (${OWNER.githubUrl})`,
        OWNER.tagline,
        stackPreview,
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
      lines: ['Scrolling to the project showcase...'],
      scrollToBench: true,
    };
  }

  if (cmd === 'how') {
    const proj = resolveProject(arg);
    if (!proj) {
      return {
        lines: [
          'Usage: how <slug>  (e.g. how foxback)',
          `Slugs: ${PROJECTS.map((p) => p.slug).join(', ')}`,
        ],
      };
    }
    return {
      lines: [
        `[${proj.name}] ${proj.pinSubtitle}`,
        ...proj.howItWorks.map(
          (s, idx) => `  0${idx + 1} ${s.shortVerb.toUpperCase()} · ${s.ioBadge}`,
        ),
        `Opened pipeline spec for ${proj.name}.`,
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
          `Try: ${PROJECTS.map((p) => `open ${p.slug}`).join('  |  ')}`,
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
        `[${directProject.name}] ${directProject.tagline}`,
        ...(directProject.cliCommand ? [`Run: $ ${directProject.cliCommand}`] : []),
        `GitHub: ${directProject.githubUrl}`,
        `Type "how ${directProject.slug}" for the 4-step pipeline.`,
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
