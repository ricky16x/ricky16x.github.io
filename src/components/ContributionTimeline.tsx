import React, { useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { FIXES, REPO_NOTES } from '../data/portfolio';
import { Contribution, Status } from '../lib/contributions';
import { Avatar } from './Avatar';

const LABELS: Record<Status, string> = { merged: 'Merged', open: 'Open', closed: 'Closed' };
const ORDER: Status[] = ['merged', 'open', 'closed'];

/** Filled, ringed or grey, so the three can be told apart without colour. */
const dotStyle = (status: Status) =>
  status === 'merged'
    ? { fill: 'var(--l-violet)', stroke: 'var(--l-violet)' }
    : status === 'open'
      ? { fill: 'var(--panel)', stroke: 'var(--l-green)' }
      : { fill: 'var(--border-strong)', stroke: 'var(--border-strong)' };

const Dot: React.FC<{ status: Status }> = ({ status }) => (
  <svg viewBox="0 0 18 18" className="h-4 w-4 shrink-0" aria-hidden="true">
    <circle cx="9" cy="9" r="6.5" strokeWidth="3" style={dotStyle(status)} />
  </svg>
);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * One column for each month that has something in it; quiet months are left out. The pointer picks dots here.
 * Keyboards and screen readers use the arrows in the window beside it, and the full list below.
 */
const Chart: React.FC<{ items: Contribution[]; width: number; pitch: number; picked: Contribution; onPick: (c: Contribution) => void; className: string }> = ({
  items,
  width,
  pitch,
  picked,
  onPick,
  className,
}) => {
  // Oldest first, "2026-12" to its dots
  const piles = new Map<string, Contribution[]>();
  for (const c of [...items].reverse()) {
    const month = c.opened.slice(0, 7);
    piles.set(month, [...(piles.get(month) ?? []), c]);
  }
  const columns = [...piles];
  const step = width / columns.length;
  const across = Math.max(1, Math.min(2, Math.floor((step - 4) / pitch)));
  const rows = Math.ceil(Math.max(...columns.map(([, pile]) => pile.length)) / across);
  const base = rows * pitch + 8;
  const years = [...new Set(columns.map(([month]) => month.slice(0, 4)))];

  return (
    <svg viewBox={`0 0 ${width} ${base + 50}`} className={className} aria-hidden="true">
      {columns.map(([month, pile], col) => {
        const middle = (col + 0.5) * step;
        return (
          <g key={month}>
            <text x={middle} y={base + 18} textAnchor="middle" fontSize="13" fill="var(--text-secondary)">
              {MONTHS[Number(month.slice(5, 7)) - 1]}
            </text>
            {pile.map((c, i) => {
              const row = Math.floor(i / across);
              const inRow = Math.min(across, pile.length - row * across);
              const x = middle + ((i % across) - (inRow - 1) / 2) * pitch;
              const y = base - 6 - (row + 0.5) * pitch;
              return (
                <g key={c.url} className="timeline-dot cursor-pointer" onPointerEnter={() => onPick(c)} onClick={() => onPick(c)}>
                  <rect x={x - pitch / 2} y={y - pitch / 2} width={pitch} height={pitch} fill="transparent" />
                  {c.url === picked.url && <circle cx={x} cy={y} r={pitch * 0.47} fill="none" stroke="var(--text-primary)" strokeWidth="2" />}
                  <circle cx={x} cy={y} r={pitch * 0.29} strokeWidth={pitch * 0.13} style={dotStyle(c.status)} />
                </g>
              );
            })}
          </g>
        );
      })}
      {/* A line under each year's months. The breaks between them are where time is skipped. */}
      {years.map((year) => {
        const from = columns.findIndex(([month]) => month.startsWith(year));
        const count = columns.filter(([month]) => month.startsWith(year)).length;
        return (
          <g key={year}>
            <path d={`M${from * step + 4} ${base + 27}H${(from + count) * step - 4}`} stroke="var(--border-strong)" strokeWidth="2" />
            <text x={(from + count / 2) * step} y={base + 46} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--text-primary)">
              {year}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

/** What one dot is about. Fixes say what was broken; everything else says what the project is. */
const Context: React.FC<{ item: Contribution; onStep: (by: number) => void }> = ({ item, onStep }) => {
  const [owner, name] = item.repo.split('/');
  const fix = FIXES.find((f) => f.pull === item.url || f.issue === item.url);
  const opened = new Date(item.opened).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return (
    <section aria-label="About the selected dot" className="flex min-h-60 flex-col rounded-2xl border border-subtle bg-ground p-5">
      <div className="flex items-center gap-3">
        <Avatar owner={owner} className="h-10 w-10 rounded-lg" />
        <p className="min-w-0 flex-1 leading-tight">
          <span className="block truncate font-extrabold">{name}</span>
          <span className="line-clamp-1 text-sm text-secondary">{REPO_NOTES[item.repo] ?? owner}</span>
        </p>
        <button type="button" onClick={() => onStep(1)} aria-label="Older" title="Older" className="btn btn-sm w-9 px-0!">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => onStep(-1)} aria-label="Newer" title="Newer" className="btn btn-sm w-9 px-0!">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div aria-live="polite" className="mt-4 flex-1">
        <p className="line-clamp-3 leading-snug font-bold wrap-anywhere">{item.title}</p>
        {fix && <p className="mt-2 line-clamp-3 text-sm leading-snug text-secondary">{fix.broken}</p>}
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <Dot status={item.status} /> {LABELS[item.status]}
          </span>
          <span className="text-secondary">{opened}</span>
          <span className="text-secondary">
            {item.comments} {item.comments === 1 ? 'comment' : 'comments'}
          </span>
        </p>
      </div>
      <a href={item.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 self-start py-1 text-sm font-bold underline hover:text-accent">
        Open {item.kind} #{item.number} <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
      </a>
    </section>
  );
};

/** Every issue and pull request as a dot, piled up on the month it was opened, with a window on the one picked. */
export const ContributionTimeline: React.FC<{ items: Contribution[] }> = ({ items }) => {
  const [url, setUrl] = useState(FIXES[0].pull);
  const at = Math.max(0, items.findIndex((c) => c.url === url));
  const picked = items[at];
  if (!picked) return null;
  const pick = (c: Contribution) => setUrl(c.url);
  return (
    <div className="mt-8 grid gap-x-10 gap-y-6 lg:grid-cols-[1.45fr_1fr] lg:items-end">
      <figure>
        <Chart items={items} width={640} pitch={33} picked={picked} onPick={pick} className="hidden w-full sm:block" />
        <Chart items={items} width={350} pitch={17} picked={picked} onPick={pick} className="block w-full sm:hidden" />
        <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {ORDER.map((status) => (
            <span key={status} className="flex items-center gap-2">
              <Dot status={status} /> {LABELS[status]} <span className="font-bold">{items.filter((c) => c.status === status).length}</span>
            </span>
          ))}
          <span className="text-secondary">Pick a dot to see what it was. Quiet months are left out.</span>
        </figcaption>
      </figure>
      <Context item={picked} onStep={(by) => pick(items[(at + by + items.length) % items.length])} />
    </div>
  );
};
