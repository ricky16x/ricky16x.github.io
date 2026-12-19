import { describe, expect, it } from 'vitest';
import saved from '../data/contributions.json';
import { byYear, Contribution, HIDDEN, parseContributions, pullRequestsTo } from './contributions';

const entry = (over: object = {}) => ({
  html_url: 'https://github.com/a/b/issues/1',
  repository_url: 'https://api.github.com/repos/a/b',
  title: 'A title',
  number: 1,
  state: 'closed',
  comments: 0,
  created_at: '2024-01-01T00:00:00Z',
  ...over,
});

describe('contributions', () => {
  it('tells merged from closed, and issues from pull requests', () => {
    const items = parseContributions({
      items: [
        entry({ created_at: '2021-01-01T00:00:00Z' }),
        entry({ created_at: '2022-01-01T00:00:00Z', pull_request: { merged_at: null } }),
        entry({ created_at: '2023-01-01T00:00:00Z', pull_request: { merged_at: '2023-02-01T00:00:00Z' } }),
        entry({ created_at: '2024-01-01T00:00:00Z', state: 'open', pull_request: { merged_at: null } }),
      ],
    });
    expect(items.map((c) => `${c.status} ${c.kind}`)).toEqual([
      'open pull request',
      'merged pull request',
      'closed pull request',
      'closed issue',
    ]);
    expect(items[0].repo).toBe('a/b');
  });

  it('refuses replies that are partial, empty or malformed', () => {
    expect(() => parseContributions({ items: [entry()], incomplete_results: true })).toThrow();
    expect(() => parseContributions({ items: [] })).toThrow();
    expect(() => parseContributions({ message: 'API rate limit exceeded' })).toThrow();
    expect(() => parseContributions({ items: [entry({ html_url: 'javascript:alert(1)' })] })).toThrow();
  });

  it('leaves out hidden entries', () => {
    const [url] = HIDDEN;
    expect(parseContributions({ items: [entry(), entry({ html_url: url })] })).toHaveLength(1);
  });

  it('sums up the pull requests to one project, and claims nothing without a list', () => {
    const pr = (status: string, over: object = {}) => ({ kind: 'pull request', repo: 'a/b', url: 'https://github.com/a/b/pull/1', status, ...over }) as Contribution;
    expect(pullRequestsTo('a/b', [pr('merged'), pr('open', { repo: 'c/d' }), pr('open', { kind: 'issue' })])).toEqual({
      status: 'Pull request merged',
      url: 'https://github.com/a/b/pull/1',
    });
    expect(pullRequestsTo('a/b', [pr('open'), pr('merged'), pr('merged'), pr('closed')]).status).toBe('2 pull requests merged, 1 open');
    expect(pullRequestsTo('a/b', [pr('closed')]).status).toBe('Pull request closed');
    expect(pullRequestsTo('a/b', null)).toEqual({
      status: 'See on GitHub',
      url: 'https://github.com/a/b/pulls?q=is%3Apr%20author%3Aricky16x',
    });
  });

  it('keeps years with nothing in them', () => {
    const at = (opened: string) => ({ opened }) as Contribution;
    expect(byYear([at('2024-05-01T00:00:00Z'), at('2022-05-01T00:00:00Z')]).map((y) => [y.year, y.items.length])).toEqual([
      [2022, 1],
      [2023, 0],
      [2024, 1],
    ]);
  });

  it('has a saved list of other people’s projects only', () => {
    expect(saved.items.length).toBeGreaterThan(0);
    expect(saved.items.filter((c) => c.repo.startsWith('ricky16x/') || HIDDEN.has(c.url))).toEqual([]);
  });
});
