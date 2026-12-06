import { describe, expect, it } from 'vitest';
import { normalizeTheme, PROJECTS } from '../data/portfolio';
import { parseHashRoute } from './browser';
import { executeVerdisCommand } from './engines';
import { Cwd, cwdForRoute, filesIn, findCompletion, listDirectory, readFile, resolveDirectory } from './shell';

const ALL_DIRS: Cwd[] = ['~', 'projects', 'experience', 'about', ...PROJECTS.map((p) => `projects/${p.id}` as const)];

describe('shell', () => {
  it('can cat every file that ls shows', () => {
    for (const cwd of ALL_DIRS) {
      for (const name of listDirectory(cwd).filter((f) => !f.endsWith('/'))) {
        expect(readFile(cwd, name), `${cwd}/${name}`).not.toBeNull();
      }
    }
  });

  it('can cd into every directory that ls shows', () => {
    for (const cwd of ALL_DIRS) {
      for (const name of listDirectory(cwd).filter((f) => f.endsWith('/'))) {
        expect(resolveDirectory(cwd, name), `${cwd}/${name}`).not.toBeNull();
      }
    }
  });

  it('only offers demo.url when the project has a demo', () => {
    expect(filesIn('projects/samosa-game')).toHaveProperty('demo.url');
    expect(filesIn('projects/tickr')).not.toHaveProperty('demo.url');
  });

  it('follows the route and moves up one level at a time', () => {
    expect(cwdForRoute({ page: 'projects', projectId: 'tickr' })).toBe('projects/tickr');
    expect(resolveDirectory('projects/tickr', '..')).toEqual({ page: 'projects' });
    expect(resolveDirectory('projects', '..')).toEqual({ page: 'overview' });
    expect(resolveDirectory('~', 'tickr')).toBeNull();
  });

  it('completes arguments, including project paths', () => {
    expect(findCompletion('~', 'cd projects/ti')).toBe('cd projects/tickr');
    expect(findCompletion('projects/tickr', 'cat r')).toBe('cat README.md');
    expect(findCompletion('~', 'theme m')).toBe('theme monsoon');
    expect(findCompletion('~', 'sud')).toBe('sudo hire-me');
    expect(findCompletion('~', 'zzz')).toBeNull();
  });
});

describe('routing and themes', () => {
  it('accepts hashes with and without the leading slash', () => {
    expect(parseHashRoute('#projects')).toEqual(parseHashRoute('#/projects'));
    expect(parseHashRoute('#/projects/tickr/')).toMatchObject({ projectId: 'tickr' });
    expect(parseHashRoute('#/nope').page).toBe('not-found');
  });

  it('maps themes saved by the old site', () => {
    expect(normalizeTheme('light')).toBe('day');
    expect(normalizeTheme('obsidian')).toBe('night');
    expect(normalizeTheme('marigold')).toBe('marigold');
    expect(normalizeTheme('toString')).toBeNull();
  });
});

it('reports the time to live from SET ... EX', () => {
  expect(executeVerdisCommand(new Map(), 'SET a 1 EX 60').ttlSeconds).toBe(60);
  expect(executeVerdisCommand(new Map(), 'SET a 1').ttlSeconds).toBeUndefined();
});
