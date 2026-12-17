import { describe, expect, it } from 'vitest';
import { isThemeId, PROJECTS } from '../data/portfolio';
import { parseRoute } from './browser';
import { executeVerdisCommand } from './engines';
import { Cwd, cwdForRoute, filesIn, findCompletion, listDirectory, readFile, resolveDirectory } from './shell';

const ALL_DIRS: Cwd[] = ['~', 'projects', 'open-source', 'experience', 'about', 'hangar', ...PROJECTS.map((p) => `projects/${p.id}` as const)];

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
    expect(parseRoute('#projects')).toEqual(parseRoute('#/projects'));
    expect(parseRoute('#/projects/tickr/')).toMatchObject({ projectId: 'tickr' });
    expect(parseRoute('#/hangar/wind-check')).toEqual({ page: 'hangar', game: 'wind-check' });
    expect(parseRoute('#/hangar/nope').page).toBe('not-found');
    expect(parseRoute('#/nope').page).toBe('not-found');
  });

  it('only accepts known theme names', () => {
    expect(isThemeId('marigold')).toBe(true);
    expect(isThemeId('obsidian')).toBe(false);
    expect(isThemeId('toString')).toBe(false);
    expect(isThemeId(null)).toBe(false);
  });
});

it('reports the time to live from SET ... EX', () => {
  expect(executeVerdisCommand(new Map(), 'SET a 1 EX 60').ttlSeconds).toBe(60);
  expect(executeVerdisCommand(new Map(), 'SET a 1').ttlSeconds).toBeUndefined();
});
