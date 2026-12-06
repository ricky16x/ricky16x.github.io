import React, { useState } from 'react';
import { ArrowLeft, Cat } from 'lucide-react';
import { LineColor } from '../data/portfolio';
import { RouteState } from '../lib/browser';
import { RouteLink } from './RouteLink';

interface NotFoundPageProps {
  rawHash: string;
  onNavigate: (route: RouteState) => void;
}

const QUIPS = [
  'The station cat is guarding this platform.',
  'Checked all 16 shards. Still 404.',
  'Even FOR UPDATE SKIP LOCKED skipped this URL.',
  'The cat knocked this route off the table.',
  'The replication backlog says this page never existed.',
  '0 rows affected. Zero drift, zero page.',
];
const TRACKS: LineColor[] = ['red', 'yellow', 'blue'];

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ rawHash, onNavigate }) => {
  const [pings, setPings] = useState(0);

  return (
    <section className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6">
      <h1 className="text-8xl font-black! sm:text-9xl">404</h1>
      <p className="mt-2 text-2xl font-extrabold sm:text-3xl">This is the end of the line</p>
      <p className="mt-2 text-secondary">
        There’s no page at <code className="break-all font-mono text-primary">#{rawHash}</code>
      </p>

      {/* Three tracks run into the buffer stop where the cat sits. */}
      <div className="mt-10 flex items-center">
        <div aria-hidden="true" className="flex-1 space-y-3">
          {TRACKS.map((c, i) => (
            <span key={c} className={`line-${c} rail animate-grow-x block h-3`} style={{ animationDelay: `${i * 140}ms` }} />
          ))}
        </div>
        <div aria-hidden="true" className="h-28 w-4 shrink-0 rounded bg-danger" />
        <button
          type="button"
          onClick={() => setPings((n) => n + 1)}
          className="surface-card lift ml-4 rounded-2xl border-2 p-4"
          aria-label="Pet the cat"
        >
          <pre aria-hidden="true" className="animate-bob font-mono text-sm leading-snug sm:text-base">
            {pings % 2 === 0 ? ' /\\_/\\ \n( o.o )\n > ^ < ' : ' /\\_/\\ \n( ^.^ )\n > ~ < '}
          </pre>
          <span className="mt-2 flex items-center justify-center gap-1.5 text-sm font-bold">
            <Cat className="h-4 w-4 accent-text" /> Pet the cat
          </span>
        </button>
      </div>
      <p aria-live="polite" key={pings} className="animate-line-in mt-6 font-bold">
        {QUIPS[pings % QUIPS.length]}
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <RouteLink to={{ page: 'overview' }} onNavigate={onNavigate} className="btn btn-primary">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </RouteLink>
        <RouteLink to={{ page: 'projects' }} onNavigate={onNavigate} className="btn">
          See the projects
        </RouteLink>
      </div>
    </section>
  );
};
