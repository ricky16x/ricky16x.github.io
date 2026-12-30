import React, { useRef, useState } from 'react';
import { RouteState } from '../lib/browser';
import { useReducedMotion } from '../lib/hooks';
import { useReveal } from '../lib/reveal';
import { Horizon } from './Horizon';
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
  const root = useRef<HTMLDivElement>(null);
  useReveal(root);

  return (
    <div ref={root} className="sleek">
      <section className="line-home relative overflow-clip pb-16">
        <Horizon className="top-[12rem] sm:top-[15rem] lg:top-[20rem]" />
        <div className="relative mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:pt-12">
          <h1 data-in="up" className="text-[clamp(6rem,21vw,17rem)] leading-[0.86]">
            404
          </h1>
          <div className="mt-36 grid items-center gap-x-16 gap-y-12 lg:grid-cols-2">
            <div>
              <h2 data-in="up" className="text-[clamp(2.4rem,4.4vw,3.9rem)] leading-[1.04]">
                This page isn’t on the chart.
              </h2>
              <p data-in="up" data-wait="80" className="mt-5 text-xl leading-relaxed text-secondary">
                You’re in a holding pattern over <span className="break-all text-primary">{path}</span>
              </p>
              <div data-in="up" data-wait="160" className="mt-7 flex flex-wrap gap-3">
                <RouteLink to={{ page: 'overview' }} onNavigate={onNavigate} className="btn btn-bright">
                  Back to home
                </RouteLink>
                <RouteLink to={{ page: 'projects' }} onNavigate={onNavigate} className="btn btn-quiet">
                  See the projects
                </RouteLink>
              </div>
            </div>

            {/* A holding pattern flown around the tower cat. */}
            <div>
              <div className="relative flex aspect-[42/19] items-center justify-center">
                <svg viewBox="30 5 420 190" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
                  <path d={HOLD} fill="none" stroke="var(--line)" strokeWidth="2" strokeDasharray="0.1 8" strokeLinecap="round" />
                  <path d={PLANE_PATH} fill="var(--text-primary)" transform={reduced ? 'translate(240 30)' : undefined}>
                    {!reduced && <animateMotion dur="9s" repeatCount="indefinite" rotate="auto" path={HOLD} />}
                  </path>
                </svg>
                <button type="button" onClick={() => setPings((n) => n + 1)} className="relative rounded-3xl p-3 text-center transition-colors hover:text-accent" aria-label="Pet the cat">
                  <pre aria-hidden="true" className="animate-bob font-mono text-sm leading-snug sm:text-lg">
                    {pings % 2 === 0 ? ' /\\_/\\ \n( o.o )\n > ^ < ' : ' /\\_/\\ \n( ^.^ )\n > ~ < '}
                  </pre>
                  <span className="mt-1.5 block text-sm text-secondary">Pet the cat</span>
                </button>
              </div>
              <p aria-live="polite" key={pings} className="animate-line-in mt-5 text-center text-secondary">
                {QUIPS[pings % QUIPS.length]}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
