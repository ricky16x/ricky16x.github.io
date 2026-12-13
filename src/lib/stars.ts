import { useSyncExternalStore } from 'react';
import { GameId, GAMES } from '../data/aviation';
import { safeGetStorage, safeSetStorage } from './browser';

/** Up to three stars a game, kept on this device. */
export const STARS_EACH = 3;
export const STARS_TOTAL = GAMES.length * STARS_EACH;

/** What each star takes, in the order they are won. */
export const STAR_GOALS: Record<GameId, [string, string, string]> = {
  'one-runway': ['Beat one algorithm', 'Beat two algorithms', 'Beat all three'],
  'short-final': ['Score 60 in any weather', 'Score 60 in two kinds of weather', 'Score 60 in all four'],
  radar: ['Land 5 in one shift', 'Land 12 in one shift', 'Land 25 in one shift'],
  autopilot: ['Hold one flight', 'Hold two flights', 'Hold all three'],
  'wind-check': ['3 right in a row', '6 right in a row', '10 right in a row'],
  readback: ['Copy 8 values', 'Copy 16 values', 'Copy 30 values'],
};

/** How many of three rising targets a score reaches. */
export const starsFor = (score: number, [one, two, three]: [number, number, number]) =>
  score >= three ? 3 : score >= two ? 2 : score >= one ? 1 : 0;

const RANKS = ['Student pilot', 'Private pilot', 'Second officer', 'First officer', 'Senior first officer', 'Captain'];
export const rankFor = (total: number) => RANKS[Math.min(RANKS.length - 1, Math.floor((total / STARS_TOTAL) * (RANKS.length - 1)))];

type Stars = Partial<Record<GameId, number>>;
const KEY = 'ricky16x-hangar-stars';

function load(): Stars {
  const pairs = (safeGetStorage(KEY) ?? '').split(',').map((pair) => pair.split(':'));
  return Object.fromEntries(
    GAMES.flatMap((g) => {
      const saved = Number(pairs.find(([id]) => id === g.id)?.[1]);
      return saved > 0 ? [[g.id, Math.min(STARS_EACH, Math.floor(saved))]] : [];
    })
  );
}

let stars = load();
const listeners = new Set<() => void>();

/** Keeps the best result. Losing never takes a star away. */
export function awardStars(id: GameId, count: number): void {
  if (count <= (stars[id] ?? 0)) return;
  stars = { ...stars, [id]: count };
  safeSetStorage(KEY, Object.entries(stars).map(([game, n]) => `${game}:${n}`).join(','));
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useStars = (): Stars => useSyncExternalStore(subscribe, () => stars);
