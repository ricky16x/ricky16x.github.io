import React, { useEffect, useState } from 'react';
import { CircleCheck, CircleDot, GitMerge, GitPullRequest, GitPullRequestClosed, MessageSquare, X } from 'lucide-react';
import saved from '../data/contributions.json';
import { LineColor, PROFILE } from '../data/portfolio';
import { Contribution, fetchContributions, Kind, Status } from '../lib/contributions';
import { GitHubIcon } from './Icons';

const SAVED = saved.items as Contribution[];

/** Closed has no colour of its own: it is neither good nor bad news. */
const COLUMNS: { id: Status; label: string; line?: LineColor; empty: string }[] = [
  { id: 'open', label: 'Open', line: 'green', empty: 'Nothing waiting right now.' },
  { id: 'merged', label: 'Merged', line: 'violet', empty: 'Nothing merged here yet.' },
  { id: 'closed', label: 'Closed', empty: 'Nothing closed here.' },
];
const KINDS: { id: Kind | null; label: string }[] = [
  { id: null, label: 'Everything' },
  { id: 'pull request', label: 'Pull requests' },
  { id: 'issue', label: 'Issues' },
];
const ICONS: Record<Kind, Record<Status, typeof GitMerge>> = {
  issue: { open: CircleDot, merged: GitMerge, closed: CircleCheck },
  'pull request': { open: GitPullRequest, merged: GitMerge, closed: GitPullRequestClosed },
};

const lineClass = (line?: LineColor) => (line ? `line-${line}` : '');
const ownerOf = (repo: string) => repo.split('/')[0];

const formatDay = (iso: string, withYear = true) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: withYear ? 'numeric' : undefined, timeZone: 'UTC' });

/** The owner's GitHub picture, or their initial if it won't load. */
const Avatar: React.FC<{ owner: string; className?: string }> = ({ owner, className = '' }) => {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden bg-elevated font-black uppercase ${className}`}>
      {failed ? (
        owner[0]
      ) : (
        <img
          src={`https://github.com/${owner}.png?size=96`}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </span>
  );
};

const Card: React.FC<{ item: Contribution; line?: LineColor }> = ({ item, line }) => {
  const Icon = ICONS[item.kind][item.status];
  const [owner, name] = item.repo.split('/');
  return (
    <li className="animate-pop-in">
      <a
        href={item.url}
        target="_blank"
        rel="noreferrer"
        className="surface-card lift group block rounded-2xl border p-4 shadow-sm"
      >
        <span className="flex items-center gap-3">
          <Avatar owner={owner} className="h-9 w-9 rounded-lg text-sm" />
          <span className="min-w-0 text-sm leading-tight">
            <span className="block truncate text-secondary">{owner}</span>
            <span className="block truncate font-extrabold">{name}</span>
          </span>
        </span>
        <span className="mt-3 block leading-snug font-bold wrap-anywhere group-hover:underline">{item.title}</span>
        <span className="mt-3 flex items-center gap-3 text-sm text-secondary">
          <span className={`inline-flex items-center gap-1.5 font-bold ${line ? `${lineClass(line)} accent-text` : ''}`}>
            <Icon aria-hidden="true" className="h-4 w-4" />
            <span className="sr-only">{item.kind === 'issue' ? 'Issue' : 'Pull request'}</span>#{item.number}
          </span>
          <span>{formatDay(item.opened)}</span>
          {item.comments > 0 && (
            <span className="ml-auto inline-flex items-center gap-1">
              <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
              {item.comments}
              <span className="sr-only">{item.comments === 1 ? 'comment' : 'comments'}</span>
            </span>
          )}
        </span>
      </a>
    </li>
  );
};

export const OpenSourcePage: React.FC = () => {
  const [items, setItems] = useState(SAVED);
  const [source, setSource] = useState<'checking' | 'live' | 'saved'>('checking');
  const [kind, setKind] = useState<Kind | null>(null);
  const [owner, setOwner] = useState<string | null>(null);
  // Phones show one column at a time
  const [column, setColumn] = useState<Status>('open');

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
  const shown = items.filter((c) => (!kind || c.kind === kind) && (!owner || ownerOf(c.repo) === owner));
  const merged = items.filter((c) => c.status === 'merged').length;

  return (
    <section className="line-violet">
      <div className="project-band">
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-8 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <div>
              <h1 className="text-5xl font-black! sm:text-7xl">Open source</h1>
              <p className="mt-3 max-w-2xl text-lg text-secondary">
                {items.length} issues and pull requests on {owners.length} other people’s projects, {merged} merged so far.
              </p>
            </div>
            <a href={PROFILE.github} target="_blank" rel="noreferrer" className="btn">
              <GitHubIcon /> My GitHub profile
            </a>
          </div>

          <div className="mt-7">
            <h2 className="text-sm font-bold text-secondary">Pick a project to see only its cards</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {owners.map((o) => {
                const on = owner === o;
                return (
                  <li key={o}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setOwner(on ? null : o)}
                      title={o}
                      className={`block rounded-xl p-0.5 ring-2 transition-[transform,opacity,box-shadow] hover:-translate-y-0.5 ${
                        on ? 'ring-line' : 'ring-transparent'
                      } ${owner && !on ? 'opacity-40 hover:opacity-100' : ''}`}
                    >
                      <Avatar owner={o} className="h-11 w-11 rounded-[0.6rem] text-lg" />
                      <span className="sr-only">{o}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {KINDS.map(({ id, label }) => (
              <button key={label} type="button" aria-pressed={kind === id} onClick={() => setKind(id)} className="chip">
                {label}
              </button>
            ))}
          </div>
          {owner && (
            <button type="button" onClick={() => setOwner(null)} className="chip gap-1.5">
              {owner} <X aria-label="Clear" className="h-3.5 w-3.5" />
            </button>
          )}
          <p aria-live="polite" className="flex items-center gap-2 text-sm text-secondary sm:ml-auto">
            <span aria-hidden="true" className={`h-2 w-2 rounded-full ${source === 'live' ? 'line-green bg-line' : 'bg-strong'}`} />
            {source === 'checking' && 'Checking GitHub'}
            {source === 'live' && 'Live from GitHub'}
            {source === 'saved' && `GitHub didn’t answer: saved on ${formatDay(saved.saved)}`}
          </p>
        </div>

        {/* Column picker for phones */}
        <div role="group" aria-label="Column" className="mt-5 grid grid-cols-3 gap-1 rounded-2xl bg-elevated p-1 lg:hidden">
          {COLUMNS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={column === id}
              onClick={() => setColumn(id)}
              className={`rounded-xl py-2 text-sm font-bold ${column === id ? 'surface-card shadow-sm' : 'text-secondary'}`}
            >
              {label} {shown.filter((c) => c.status === id).length}
            </button>
          ))}
        </div>

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-3">
          {COLUMNS.map(({ id, label, line, empty }) => {
            const cards = shown.filter((c) => c.status === id);
            return (
              <section
                key={id}
                className={`${lineClass(line)} rounded-3xl bg-elevated p-3 sm:p-4 ${column === id ? '' : 'max-lg:hidden'}`}
              >
                <h2 className="flex items-center gap-2.5 px-1 pb-3 text-lg">
                  <span aria-hidden="true" className={`h-3 w-3 rounded-full ${line ? 'bg-line' : 'bg-strong'}`} />
                  {label}
                  <span className="ml-auto rounded-full bg-surface px-2.5 py-0.5 text-sm font-bold tabular-nums">{cards.length}</span>
                </h2>
                {cards.length === 0 ? (
                  <p className="rounded-2xl border-2 border-dashed border-subtle px-4 py-8 text-center text-sm text-secondary">
                    {kind === 'issue' && id === 'merged' ? 'Only pull requests can be merged.' : empty}
                  </p>
                ) : (
                  <ul key={`${kind}-${owner}`} className="space-y-3">
                    {cards.map((item) => (
                      <Card key={item.url} item={item} line={line} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </section>
  );
};
