import React from 'react';
import { Star } from 'lucide-react';
import { GameId } from '../../data/aviation';
import { STAR_GOALS, STARS_EACH, useStars } from '../../lib/stars';

/** Game on the left, everything you need to read or press on the right. On phones the game comes first. */
export const GameLayout: React.FC<{ stage: React.ReactNode; children: React.ReactNode }> = ({ stage, children }) => (
  <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
    <div className="min-w-0">{stage}</div>
    <div className="flex flex-col gap-4">{children}</div>
  </div>
);

export const Stat: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <p>
    <span className="block text-2xl leading-tight font-black">{value}</span>
    <span className="text-sm text-secondary">{label}</span>
  </p>
);

export const StarRow: React.FC<{ count: number; className?: string }> = ({ count, className = 'h-4 w-4' }) => (
  <span className="inline-flex gap-0.5" role="img" aria-label={`${count} of ${STARS_EACH} stars`}>
    {Array.from({ length: STARS_EACH }, (_, i) => (
      <Star key={i} className={`${className} ${i < count ? 'fill-current' : 'opacity-35'}`} />
    ))}
  </span>
);

/** Stars won so far, and what the next one takes. */
export const StarGoal: React.FC<{ game: GameId }> = ({ game }) => {
  const won = useStars()[game] ?? 0;
  return (
    <p className="line-yellow mt-auto flex items-center gap-3 border-t border-subtle pt-3 text-sm font-bold">
      <span className="accent-text">
        <StarRow count={won} className="h-5 w-5" />
      </span>
      {won < STARS_EACH ? `Next: ${STAR_GOALS[game][won].toLowerCase()}` : 'All three won'}
    </p>
  );
};
