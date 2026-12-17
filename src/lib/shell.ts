import {
  ACHIEVEMENTS,
  EXPERIENCES,
  PROFILE,
  PROJECTS,
  SKILL_GROUPS,
  TERMINAL_COMMANDS,
  THEMES,
} from '../data/portfolio';
import { GAMES, LOGBOOK } from '../data/aviation';
import saved from '../data/contributions.json';
import { RouteState } from './browser';

export type Cwd = '~' | 'projects' | 'open-source' | 'experience' | 'about' | 'hangar' | `projects/${string}`;
export type Tone = 'normal' | 'accent' | 'muted' | 'success' | 'warn';
export interface ShellLine {
  text: string;
  tone?: Tone;
}

/** The shell's directory is always the page being viewed. */
export function cwdForRoute(route: RouteState): Cwd {
  if (route.page === 'projects') return route.projectId ? `projects/${route.projectId}` : 'projects';
  return route.page === 'overview' || route.page === 'not-found' ? '~' : route.page;
}

const aboutLines = (): ShellLine[] => [
  { text: PROFILE.headline, tone: 'accent' },
  ...PROFILE.aboutParagraphs.map((text) => ({ text })),
];
const skillLines = (): ShellLine[] =>
  SKILL_GROUPS.map((g) => ({ text: `${g.category}: ${g.items.join(', ')}` }));
const achievementLines = (): ShellLine[] =>
  ACHIEVEMENTS.map((a) => ({ text: `★ ${a.title} [${a.metric}]: ${a.detail}` }));

/** Readable files per directory. `ls` and `cat` both use this, so they always agree. */
export function filesIn(cwd: Cwd): Record<string, ShellLine[]> {
  if (cwd === '~') return { 'about.txt': aboutLines() };
  if (cwd === 'about') return { 'skills.txt': skillLines(), 'achievements.txt': achievementLines() };
  if (cwd === 'open-source') {
    return {
      'contributions.txt': [
        { text: `As of ${saved.saved}`, tone: 'muted' },
        ...saved.items.map((c) => ({ text: `${c.status.padEnd(7)} ${c.repo}#${c.number}  ${c.title}` })),
      ],
    };
  }
  if (cwd === 'hangar') {
    return {
      'logbook.txt': LOGBOOK.flatMap((e) => [
        { text: `${e.figure}: ${e.title}`, tone: 'accent' as const },
        { text: `  In the air:  ${e.air}` },
        { text: `  In the code: ${e.code}` },
      ]),
      'games.txt': GAMES.map((g) => ({ text: `${g.id.padEnd(12)} ${g.tagline}` })),
    };
  }
  if (cwd === 'experience') {
    return Object.fromEntries(
      EXPERIENCES.map((e) => [
        `${e.id}.md`,
        [
          { text: `${e.role} @ ${e.org} (${e.period})`, tone: 'accent' as const },
          ...e.highlights.map((h) => ({ text: `  • ${h}` })),
        ],
      ])
    );
  }
  const project = PROJECTS.find((p) => cwd === `projects/${p.id}`);
  if (!project) return {};
  return {
    'README.md': [
      { text: `${project.name} — ${project.tagline}`, tone: 'accent' },
      { text: project.description },
      ...project.features.map((f) => ({ text: `  ✓ ${f}`, tone: 'success' as const })),
    ],
    'architecture.txt': project.architecture.map((s) => ({ text: `${s.title}: ${s.detail}` })),
    'repo.url': [{ text: project.github, tone: 'accent' }],
    ...(project.demo ? { 'demo.url': [{ text: project.demo, tone: 'accent' as const }] } : {}),
  };
}

export function listDirectory(cwd: Cwd): string[] {
  const files = Object.keys(filesIn(cwd));
  if (cwd === '~') return ['projects/', 'open-source/', 'experience/', 'about/', 'hangar/', ...files, 'RounakDeyResume.pdf'];
  if (cwd === 'projects') return PROJECTS.map((p) => `${p.id}/`);
  if (cwd === 'about') return [...files, 'RounakDeyResume.pdf'];
  return files;
}

export function readFile(cwd: Cwd, name: string): ShellLine[] | null {
  const wanted = name.toLowerCase();
  const here = Object.entries(filesIn(cwd)).find(([file]) => file.toLowerCase() === wanted);
  if (here) return here[1];
  if (wanted === 'about.txt') return aboutLines();
  if (wanted === 'skills.txt') return skillLines();
  if (wanted === 'achievements.txt') return achievementLines();
  if (wanted.endsWith('rounakdeyresume.pdf')) {
    return [{ text: 'That one is a PDF. Run "resume" to open it.', tone: 'warn' }];
  }
  return null;
}

/** Resolves a `cd` argument relative to cwd. Returns null when there is no such directory. */
export function resolveDirectory(cwd: Cwd, rawArg: string): RouteState | null {
  const arg = rawArg.trim().toLowerCase().replace(/\/+$/, '');
  if (arg === '..') return cwd.startsWith('projects/') ? { page: 'projects' } : { page: 'overview' };
  const path = arg.replace(/^~?\/*/, '');
  if (!path || path === 'home' || path === 'overview') return { page: 'overview' };
  if (path === 'projects' || path === 'project') return { page: 'projects' };
  if (path === 'open-source' || path === 'opensource') return { page: 'open-source' };
  if (path === 'experience' || path === 'research') return { page: 'experience' };
  if (path === 'about' || path === 'skills' || path === 'resume') return { page: 'about' };
  if (path === 'hangar' || path === 'games') return { page: 'hangar' };
  const slug = path.startsWith('projects/')
    ? path.slice('projects/'.length)
    : cwd.startsWith('projects')
      ? path.replace(/^\.\.\//, '')
      : null;
  const project = PROJECTS.find((p) => p.id === slug);
  return project ? { page: 'projects', projectId: project.id } : null;
}

/** First completion for the current input, or null. */
export function findCompletion(cwd: Cwd, rawInput: string): string | null {
  const raw = rawInput.trimStart();
  if (!raw.trim()) return null;
  const ids = PROJECTS.map((p) => p.id);
  const targets: Record<string, string[]> = {
    sudo: ['hire-me'],
    cd: [
      ...(cwd.startsWith('projects') ? ids : []),
      'overview', 'projects', 'open-source', 'experience', 'about', 'hangar', '..',
      ...ids.map((id) => `projects/${id}`),
    ],
    cat: Object.keys(filesIn(cwd)),
    project: ids,
    theme: Object.keys(THEMES),
    play: GAMES.map((g) => g.id),
  };
  const space = raw.indexOf(' ');
  if (space > 0) {
    const cmd = raw.slice(0, space).toLowerCase();
    const sub = raw.slice(space + 1).toLowerCase();
    const match = targets[cmd]?.find((t) => t.toLowerCase().startsWith(sub));
    return match ? `${cmd} ${match}` : null;
  }
  const names = TERMINAL_COMMANDS.map((c) => c.command.split(' ')[0]);
  const match = names.find((c) => c.startsWith(raw.toLowerCase()));
  return match === 'sudo' ? 'sudo hire-me' : (match ?? null);
}
