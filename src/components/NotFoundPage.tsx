import React, { useState } from 'react';
import { ArrowLeft, Cat } from 'lucide-react';
import { RouteState } from '../lib/browser';
import { TextScramble } from './TextScramble';

interface NotFoundPageProps {
  rawHash: string;
  onNavigate: (route: RouteState) => void;
}

const CHEEKY_QUIPS = [
  'Checked all 16 FNV-1a shards. Still 404.',
  'Even FOR UPDATE SKIP LOCKED skipped this URL.',
  'The portfolio cat knocked this route off the table.',
  'Our replication backlog says this page never existed.',
  '0 rows affected. Zero drift, zero page.',
];

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ rawHash, onNavigate }) => {
  const [catPings, setCatPings] = useState(0);

  const handleLinkClick = (e: React.MouseEvent, target: RouteState) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <section className="animate-fade-up mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-24">
      <div className="surface-card mx-auto inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-xs accent-text">
        <span className="animate-pulse-dot h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--warn-text)' }} />
        <span>HTTP 404 // SHARD_MISS</span>
      </div>

      <h1 className="font-display animate-gradient-text mt-5 text-6xl font-bold tracking-tight sm:text-7xl">
        <TextScramble text="404" triggerOnMount />
      </h1>
      <p className="mt-3 text-lg font-medium text-primary sm:text-xl">
        <TextScramble text="You found a shard that doesn’t exist." />
      </p>
      <p className="mt-2 font-mono text-sm text-secondary">
        Requested <code className="text-primary">#{rawHash}</code> — our load balancer checked all
        16 shards and came back empty-handed.
      </p>

      {/* Playful interactive cat ping box */}
      <div className="surface-card card-interactive mx-auto mt-7 max-w-md rounded-xl border p-4 font-mono text-xs">
        <pre className="accent-text animate-float-gentle leading-snug">
          {catPings % 2 === 0
            ? '  /\\_/\\  \n ( o.o ) \n  > ^ <  '
            : '  /\\_/\\  \n ( ^.^ ) \n  > ~ <  '}
        </pre>
        <p className="mt-2 text-primary">
          {catPings === 0
            ? 'The portfolio cat is guarding this dead route.'
            : CHEEKY_QUIPS[(catPings - 1) % CHEEKY_QUIPS.length]}
        </p>
        <button
          type="button"
          onClick={() => setCatPings((n) => n + 1)}
          className="elevated-box btn-press mt-3 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs text-primary transition hover:border-current"
        >
          <Cat className="h-3.5 w-3.5 accent-text" />
          <span>Ping Cat ({catPings})</span>
        </button>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a
          href="#/"
          onClick={(e) => handleLinkClick(e, { page: 'overview' })}
          className="accent-bg btn-press btn-liquid inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Safety (Overview)</span>
        </a>
        <a
          href="#/projects"
          onClick={(e) => handleLinkClick(e, { page: 'projects' })}
          className="surface-card btn-press inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium text-primary transition hover:border-current"
        >
          <span>Explore Projects</span>
        </a>
      </div>
    </section>
  );
};
