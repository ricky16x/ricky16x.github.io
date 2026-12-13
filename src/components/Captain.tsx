import React, { useRef, useState } from 'react';
import { Shuffle, X } from 'lucide-react';
import { LOGBOOK } from '../data/aviation';
import { RouteState } from '../lib/browser';
import { EGG_COUNT, useEggs } from '../lib/eggs';
import { sounds } from '../lib/sound';
import { CaptainArt } from './CaptainArt';
import { RouteLink } from './RouteLink';

/**
 * Captain Kernel waits in the corner until asked, then tells a story that is half aviation,
 * half software.
 */
export const Captain: React.FC<{ route: RouteState; onNavigate: (route: RouteState) => void }> = ({ route, onNavigate }) => {
  // Holds the page it was opened on, so moving to another page puts the captain away
  const [openOn, setOpenOn] = useState<RouteState['page'] | null>(null);
  const open = openOn === route.page;
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * LOGBOOK.length));
  const eggs = useEggs();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const story = LOGBOOK[idx];

  const close = () => {
    setOpenOn(null);
    window.setTimeout(() => buttonRef.current?.focus({ preventScroll: true }), 0);
  };

  if (!open) {
    return (
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setOpenOn(route.page);
          sounds.chime();
        }}
        aria-label="Ask Captain Kernel for a story"
        title="Ask Captain Kernel for a story"
        className={`captain line-yellow lift fixed right-4 bottom-21 z-40 h-15 w-15 overflow-hidden rounded-full border-3 border-line bg-[#8fb7ff] shadow-lg lg:bottom-5 ${
          // Thumbs need that corner for the games
          route.page === 'hangar' ? 'max-lg:hidden' : ''
        }`}
      >
        <CaptainArt bust className="h-full w-full" />
      </button>
    );
  }

  return (
    <aside
      aria-label="Captain Kernel’s story"
      onKeyDown={(e) => e.key === 'Escape' && close()}
      className="captain line-yellow pointer-events-none fixed right-2 bottom-17 z-40 flex items-end justify-end max-lg:left-2 lg:right-4 lg:bottom-0"
    >
      <div className="speech surface-card pointer-events-auto relative mb-10 max-w-104 min-w-0 flex-1 rounded-3xl border p-4 shadow-2xl sm:p-5 lg:w-104">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-bold text-secondary">Captain Kernel</p>
          <button type="button" onClick={close} aria-label="Close" className="-mt-1.5 -mr-1.5 rounded-lg p-1.5 text-secondary hover:text-primary">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div key={idx} className="animate-line-in" aria-live="polite">
          <p className="text-lg leading-snug font-extrabold">
            <span className="accent-text">{story.figure}.</span> {story.title}
          </p>
          <div className="mt-2 max-h-[42dvh] space-y-2 overflow-y-auto text-[0.95rem] leading-snug">
            <p>
              <strong className="accent-text">In the air:</strong> {story.air}
            </p>
            <p>
              <strong className="accent-text">In the code:</strong> {story.code}
            </p>
            <a href={story.source.url} target="_blank" rel="noreferrer" className="inline-block text-sm text-secondary underline hover:text-primary">
              {story.source.label}
            </a>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIdx((i) => (i + 1) % LOGBOOK.length);
              sounds.click();
            }}
            className="btn btn-sm btn-primary"
          >
            <Shuffle className="h-4 w-4" /> Another one
          </button>
          <RouteLink
            to={{ page: 'hangar' }}
            onNavigate={(to) => {
              setOpenOn(null);
              onNavigate(to);
            }}
            className="btn btn-sm"
          >
            Play a game
          </RouteLink>
          <span className="ml-auto text-xs text-secondary">
            {eggs.length} of {EGG_COUNT} easter eggs
          </span>
        </div>
      </div>
      <CaptainArt waving className="captain-enter -ml-4 w-28 shrink-0 sm:w-36 lg:w-48" />
    </aside>
  );
};
