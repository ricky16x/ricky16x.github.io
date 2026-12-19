// Issues and pull requests opened on other people's projects, read from GitHub's public search. It needs no key.
// This file imports nothing, so scripts/build-contributions.mjs can run it too.

export type Kind = 'pull request' | 'issue';
export type Status = 'open' | 'merged' | 'closed';

export interface Contribution {
  kind: Kind;
  status: Status;
  title: string;
  /** "owner/name" */
  repo: string;
  number: number;
  url: string;
  /** ISO time it was opened. */
  opened: string;
  comments: number;
}

const USER = 'ricky16x';

/** Left off the page on purpose. */
export const HIDDEN = new Set(['https://github.com/bigcode-project/opt-out-v2/issues/13296']);
const FRESH_MS = 10 * 60_000;
const TIMEOUT_MS = 8000;

// One page is the newest 100, which is as many as GitHub gives at once
const SEARCH = `https://api.github.com/search/issues?${new URLSearchParams({
  q: `author:${USER} -user:${USER}`,
  sort: 'created',
  order: 'desc',
  per_page: '100',
})}`;

/** Reads a search reply, newest first. Throws if it is not whole, so a partial list never replaces the saved one. */
export function parseContributions(reply: unknown): Contribution[] {
  const { items, incomplete_results: incomplete } = (reply ?? {}) as { items?: unknown; incomplete_results?: unknown };
  if (!Array.isArray(items) || items.length === 0 || incomplete === true) throw new Error('GitHub’s reply is not complete');
  return items
    .map((item): Contribution => {
      const repo = /\/repos\/([^/]+\/[^/]+)$/.exec(String(item.repository_url))?.[1];
      const url = String(item.html_url);
      if (!repo || !url.startsWith('https://github.com/') || typeof item.title !== 'string' || Number.isNaN(Date.parse(item.created_at))) {
        throw new Error('GitHub’s reply has an entry that can’t be read');
      }
      return {
        kind: item.pull_request ? 'pull request' : 'issue',
        status: item.pull_request?.merged_at ? 'merged' : item.state === 'open' ? 'open' : 'closed',
        title: item.title,
        repo,
        number: item.number,
        url,
        opened: item.created_at,
        comments: item.comments ?? 0,
      };
    })
    .filter((c) => !HIDDEN.has(c.url))
    .sort((a, b) => b.opened.localeCompare(a.opened));
}

let saved: { at: number; reply: Promise<Contribution[]> } | null = null;

/** The list as GitHub has it now. Kept for ten minutes, so moving around the site doesn't keep asking. */
export function fetchContributions(): Promise<Contribution[]> {
  if (saved && Date.now() - saved.at < FRESH_MS) return saved.reply;
  const reply = fetch(SEARCH, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).then(async (response) => {
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    return parseContributions(await response.json());
  });
  saved = { at: Date.now(), reply };
  reply.catch(() => {
    saved = null;
  });
  return reply;
}

/** How my pull requests to one project stand, and where to see them. With no list, or none in it, it claims nothing. */
export function pullRequestsTo(repo: string, items: Contribution[] | null): { status: string; url: string } {
  const pulls = (items ?? []).filter((c) => c.repo === repo && c.kind === 'pull request');
  const url = pulls.length === 1 ? pulls[0].url : `https://github.com/${repo}/pulls?q=${encodeURIComponent(`is:pr author:${USER}`)}`;
  const count = (status: Status) => pulls.filter((c) => c.status === status).length;
  // Closed ones are only worth a mention when there is nothing else
  const counts = (['merged', 'open', 'closed'] as const)
    .map((status) => ({ status, n: count(status) }))
    .filter(({ status, n }, _, all) => n > 0 && (status !== 'closed' || all[0].n + all[1].n === 0));
  if (counts.length === 0) return { status: 'See on GitHub', url };
  const [first, ...rest] = counts;
  const lead = first.n === 1 ? 'Pull request' : `${first.n} pull requests`;
  return { status: [`${lead} ${first.status}`, ...rest.map(({ status, n }) => `${n} ${status}`)].join(', '), url };
}

/** Every year from the first to the last, oldest first. Quiet years are kept, with nothing in them. */
export function byYear(items: Contribution[]): { year: number; items: Contribution[] }[] {
  if (items.length === 0) return [];
  const yearOf = (c: Contribution) => Number(c.opened.slice(0, 4));
  const years = items.map(yearOf);
  const first = Math.min(...years);
  return Array.from({ length: Math.max(...years) - first + 1 }, (_, i) => ({
    year: first + i,
    items: items.filter((c) => yearOf(c) === first + i),
  }));
}
