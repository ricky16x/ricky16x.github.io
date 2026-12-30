import React from 'react';
import { Star } from 'lucide-react';
import { GameId } from '../../data/aviation';
import { STAR_GOALS, STARS_EACH, useStars } from '../../lib/stars';

/** Game on the left, everything you need to read or press on the right. On phones the game comes first. */
export const GameLayout: React.FC<{ stage: React.ReactNode; children: React.ReactNode }> = ({ stage, children }) => (
  <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
    <div className="min-w-0">{stage}</div>
    <div className="flex flex-col gap-5">{children}</div>
  </div>
);

export const Stat: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <p>
    <span className="block text-[2.6rem] leading-none font-medium tracking-[-0.05em] tabular-nums">{value}</span>
    <span className="mt-1 block text-sm text-secondary">{label}</span>
  </p>
);

export const StarRow: React.FC<{ count: number; className?: string }> = ({ count, className = 'h-4 w-4' }) => (
  <span className="inline-flex gap-0.5" role="img" aria-label={`${count} of ${STARS_EACH} stars`}>
    {Array.from({ length: STARS_EACH }, (_, i) => (
      <Star key={i} className={`${className} ${i < count ? 'fill-current' : 'opacity-35'}`} />
    ))}
  </span>
);

/** Lies over the scene before a game, and again after it with how it went. */
export const Cover: React.FC<{ title?: string; note?: React.ReactNode; children: React.ReactNode }> = ({ title, note, children }) => (
  <div className={`scene-cover absolute inset-0 flex flex-col items-center justify-center gap-5 p-4 text-center ${title ? 'is-over' : ''}`}>
    {title && (
      <div className="animate-line-in" aria-live="polite">
        <p className="text-[clamp(1.6rem,4.4vw,3.2rem)] leading-none font-medium tracking-[-0.05em]">{title}</p>
        {note && <p className="mx-auto mt-3 max-w-md text-sm text-balance text-secondary sm:text-base">{note}</p>}
      </div>
    )}
    <div className="flex flex-wrap justify-center gap-3">{children}</div>
  </div>
);

/** Stars won so far, and what the next one takes. */
export const StarGoal: React.FC<{ game: GameId }> = ({ game }) => {
  const won = useStars()[game] ?? 0;
  return (
    <p className="line-yellow mt-auto flex items-center gap-3 pt-3 text-sm text-secondary">
      <span className="accent-text">
        <StarRow count={won} className="h-5 w-5" />
      </span>
      {won < STARS_EACH ? `Next: ${STAR_GOALS[game][won].toLowerCase()}` : 'All three won'}
    </p>
  );
};
