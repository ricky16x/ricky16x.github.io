import React, { useState } from 'react';
import { ArrowLeft, Cat } from 'lucide-react';
import { RouteState } from '../lib/browser';
import { useReducedMotion } from '../lib/hooks';
import { PLANE_PATH } from './Plane';
import { RouteLink } from './RouteLink';

interface NotFoundPageProps {
  path: string;
  onNavigate: (route: RouteState) => void;
}

const QUIPS = [
  'Tower cat has no record of your flight plan.',
  'Checked all 16 shards. Still 404.',
  'Even FOR UPDATE SKIP LOCKED skipped this URL.',
  'The cat knocked this route off the table.',
  'The replication backlog says this page never existed.',
  '0 rows affected. Zero drift, zero page.',
];
const HOLD = 'M120 30H360A70 70 0 0 1 360 170H120A70 70 0 0 1 120 30Z';

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ path, onNavigate }) => {
  const [pings, setPings] = useState(0);
  const reduced = useReducedMotion();

  return (
    <section className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6">
      <h1 className="text-8xl font-black! sm:text-9xl">404</h1>
      <p className="mt-2 text-2xl font-extrabold sm:text-3xl">This page isn’t on the chart</p>
      <p className="mt-2 text-secondary">
        You’re in a holding pattern over <code className="break-all font-mono text-primary">{path}</code>
      </p>

      {/* A holding pattern flown around the tower cat. */}
      <div className="relative mx-auto mt-8 flex max-w-xl items-center justify-center py-12">
        <svg viewBox="30 10 420 180" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
          <path d={HOLD} fill="none" stroke="var(--line)" strokeWidth="3" strokeDasharray="3 9" strokeLinecap="round" />
          <path d={PLANE_PATH} fill="var(--text-primary)" transform={reduced ? 'translate(240 30)' : undefined}>
            {!reduced && <animateMotion dur="9s" repeatCount="indefinite" rotate="auto" path={HOLD} />}
          </path>
        </svg>
        <button
          type="button"
          onClick={() => setPings((n) => n + 1)}
          className="surface-card lift relative rounded-2xl border p-4"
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
