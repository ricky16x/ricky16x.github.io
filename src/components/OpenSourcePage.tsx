import React, { useEffect, useState } from 'react';
import { ArrowUpRight, CircleCheck, CircleDot, GitMerge, GitPullRequest, GitPullRequestClosed, MessageSquare } from 'lucide-react';
import saved from '../data/contributions.json';
import { FIXES, PROFILE } from '../data/portfolio';
import { byYear, Contribution, fetchContributions, Kind, Status } from '../lib/contributions';
import { Avatar } from './Avatar';
import { ContributionTimeline } from './ContributionTimeline';
import { FixFigure } from './FixFigure';
import { GitHubIcon } from './Icons';
import { Horizon } from './Horizon';

const SAVED = saved.items as Contribution[];

/** Closed has no colour of its own: it is neither good nor bad news. */
const STATUSES: { id: Status; label: string; line: string }[] = [
  { id: 'merged', label: 'Merged', line: 'line-violet' },
  { id: 'open', label: 'Open', line: 'line-green' },
  { id: 'closed', label: 'Closed', line: '' },
];
const KINDS: { id: Kind; label: string }[] = [
  { id: 'pull request', label: 'Pull requests' },
  { id: 'issue', label: 'Issues' },
];
const ICONS: Record<Kind, Record<Status, typeof GitMerge>> = {
  issue: { open: CircleDot, merged: GitMerge, closed: CircleCheck },
  'pull request': { open: GitPullRequest, merged: GitMerge, closed: GitPullRequestClosed },
};

const ownerOf = (repo: string) => repo.split('/')[0];

const formatDay = (iso: string, withYear = true) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: withYear ? 'numeric' : undefined, timeZone: 'UTC' });

/** Where a contribution stands, in a colour and a word. */
const Standing: React.FC<{ item: Contribution }> = ({ item }) => {
  const Icon = ICONS[item.kind][item.status];
  const { label, line } = STATUSES.find((s) => s.id === item.status)!;
  return (
    <span className={`inline-flex items-center gap-1.5 font-bold ${line ? `${line} accent-text` : 'text-secondary'}`}>
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      {label}
    </span>
  );
};

/** Laid out like an aircraft's technical log: the fault on the left, what was done about it on the right. */
const Fix: React.FC<{ note: (typeof FIXES)[number]; item: Contribution }> = ({ note, item }) => {
  const [owner, name] = item.repo.split('/');
  const issue = note.issue.split('/').pop();
  return (
    <li className="border-t-2 border-strong pt-5 pb-9">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Avatar owner={owner} className="h-12 w-12 rounded-xl text-lg" />
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="text-2xl leading-tight wrap-anywhere">{name}</h3>
          <p className="text-sm text-secondary">{note.about}</p>
        </div>
        <Standing item={item} />
      </div>
      <div className="mt-5 grid gap-x-12 gap-y-7 md:grid-cols-2">
        <div>
          <h4 className="font-bold text-secondary">What was broken</h4>
          <p className="mt-1 text-lg leading-snug">{note.broken}</p>
          <div className="mt-4">
            <FixFigure id={note.figure} />
          </div>
          <a href={note.issue} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 py-1 text-sm font-bold underline hover:text-accent">
            Issue #{issue}, {note.reporter === 'me' ? 'reported by me' : 'reported by someone else'} <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </a>
        </div>
        <div>
          <h4 className="font-bold accent-text">What I changed</h4>
          <p className="mt-1 text-lg leading-snug">{note.fix}</p>
          <div className="mt-4">
            <FixFigure id={note.figure} fixed />
          </div>
          <a href={item.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 py-1 text-sm font-bold underline hover:text-accent">
            Pull request #{item.number} <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </a>
        </div>
      </div>
    </li>
  );
};

const Row: React.FC<{ item: Contribution }> = ({ item }) => (
  <li className="border-t border-subtle first:border-0">
    <a href={item.url} target="_blank" rel="noreferrer" className="group grid grid-cols-[2.25rem_1fr] items-center gap-x-4 gap-y-1 py-3 sm:grid-cols-[2.25rem_1fr_auto]">
      <Avatar owner={ownerOf(item.repo)} className="h-9 w-9 rounded-lg text-sm" />
      <span className="min-w-0">
        <span className="block leading-snug font-bold wrap-anywhere group-hover:underline">{item.title}</span>
        <span className="block text-sm text-secondary wrap-anywhere">
          {item.repo}, {item.kind} #{item.number}
        </span>
      </span>
      <span className="col-start-2 flex items-center gap-4 text-sm sm:col-start-3 sm:grid sm:grid-cols-[2.5rem_4rem_5.5rem]">
        <span className="inline-flex items-center gap-1 text-secondary max-sm:order-last">
          {item.comments > 0 && (
            <>
              <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" /> {item.comments}
              <span className="sr-only">{item.comments === 1 ? 'comment' : 'comments'}</span>
            </>
          )}
        </span>
        <span className="whitespace-nowrap text-secondary">{formatDay(item.opened, false)}</span>
        <Standing item={item} />
      </span>
    </a>
  </li>
);

export const OpenSourcePage: React.FC = () => {
  const [items, setItems] = useState(SAVED);
  const [source, setSource] = useState<'checking' | 'live' | 'saved'>('checking');
  const [kind, setKind] = useState<Kind | null>('pull request');
  const [status, setStatus] = useState<Status | null>(null);
  const [owner, setOwner] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchContributions()
      .then((live) => {
        if (cancelled) return;
        setItems(live);
        setSource('live');
      })
      .catch(() => {
        if (!cancelled) setSource('saved');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Most contributed-to first
  const owners = [...new Set(items.map((c) => ownerOf(c.repo)))].sort(
    (a, b) => items.filter((c) => ownerOf(c.repo) === b).length - items.filter((c) => ownerOf(c.repo) === a).length
  );
  const shown = items.filter((c) => (!kind || c.kind === kind) && (!status || c.status === status) && (!owner || ownerOf(c.repo) === owner));
  const count = (id: Status) => items.filter((c) => c.status === id).length;
  const years = byYear(shown).filter((y) => y.items.length > 0).reverse();
  const fixes = FIXES.flatMap((note) => {
    const item = items.find((c) => c.url === note.pull);
    return item ? [{ note, item }] : [];
  });
  const filtered = kind !== null || status !== null || owner !== null;
  const clear = () => {
    setKind(null);
    setStatus(null);
    setOwner(null);
  };

  return (
    <section className="line-violet sleek overflow-clip">
      <div className="project-band relative pb-12 lg:pb-16">
        <div className="absolute inset-x-0 bottom-16 h-0 lg:bottom-20">
          <Horizon className="top-0" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 pt-10 pb-7 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <div>
              <h1 className="text-[clamp(3.4rem,7vw,5.6rem)] leading-[0.95]">Open source</h1>
              <p className="mt-3 max-w-2xl text-lg text-secondary">
                Bugs I’ve reported and fixes I’ve sent to other people’s projects. {count('merged')} pull requests merged, and {count('open')} issues and
                pull requests still open.
              </p>
            </div>
            <a href={PROFILE.github} target="_blank" rel="noreferrer" className="btn">
              <GitHubIcon /> My GitHub profile
            </a>
          </div>
          <ContributionTimeline items={items} />
        </div>
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pt-4 pb-8 sm:px-6">
        {fixes.length > 0 && (
          <>
            <h2 className="text-3xl">Fixes worth a look</h2>
            <ul className="mt-6">
              {fixes.map(({ note, item }) => (
                <Fix key={item.url} note={note} item={item} />
              ))}
            </ul>
          </>
        )}

        <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 className="text-3xl">Everything, by year</h2>
          <p aria-live="polite" className="flex items-center gap-2 text-sm text-secondary">
            <span aria-hidden="true" className={`h-2 w-2 rounded-full ${source === 'live' ? 'line-green bg-line' : 'bg-strong'}`} />
            {source === 'checking' && 'Checking GitHub'}
            {source === 'live' && 'Live from GitHub'}
            {source === 'saved' && `GitHub didn’t answer: saved on ${formatDay(saved.saved)}`}
          </p>
        </div>

        <ul aria-label="Filter by project" className="mt-5 flex flex-wrap gap-2">
          {owners.map((o) => {
            const on = owner === o;
            return (
              <li key={o}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setOwner(on ? null : o)}
                  title={o}
                  className={`block rounded-xl p-0.5 ring-2 transition-[opacity,box-shadow] ${on ? 'ring-line' : 'ring-transparent hover:ring-strong'} ${
                    owner && !on ? 'opacity-40 hover:opacity-100' : ''
                  }`}
                >
                  <Avatar owner={o} className="h-10 w-10 rounded-[0.6rem] text-lg" />
                  <span className="sr-only">{o}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div role="group" aria-label="Filter by type and status" className="mt-4 flex flex-wrap items-center gap-2">
          {KINDS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(kind === id ? null : id)} className="chip">
              {label}
            </button>
          ))}
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-strong" />
          {STATUSES.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={status === id} onClick={() => setStatus(status === id ? null : id)} className="chip">
              {label}
            </button>
          ))}
          {filtered && (
            <button type="button" onClick={clear} className="px-2 py-1 text-sm font-bold underline hover:text-accent">
              Show all {items.length}
            </button>
          )}
        </div>

        {years.length === 0 && (
          <p className="mt-8 border-t-2 border-strong pt-6 text-secondary">
            {kind === 'issue' && status === 'merged' ? 'Only pull requests can be merged.' : 'Nothing matches all of those filters.'}
          </p>
        )}
        {years.map(({ year, items: list }) => (
          <section key={year} className="mt-8 grid gap-x-10 border-t-2 border-strong pt-3 md:grid-cols-[7rem_1fr]">
            <h3 className="pt-1 text-3xl md:sticky md:top-22 md:self-start">{year}</h3>
            <ul>
              {list.map((item) => (
                <Row key={item.url} item={item} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
};
