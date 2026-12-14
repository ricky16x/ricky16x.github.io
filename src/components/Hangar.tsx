import React from 'react';
import { ArrowRight, Headphones, LucideIcon, Luggage, PlaneLanding, Radar as RadarIcon, TowerControl, Wind } from 'lucide-react';
import { GameId, GAMES, LOGBOOK } from '../data/aviation';
import { LineColor } from '../data/portfolio';
import { RouteState } from '../lib/browser';
import { rankFor, STARS_TOTAL, useStars } from '../lib/stars';
import { Baggage } from './games/Baggage';
import { StarRow } from './games/Layout';
import { OneRunway } from './games/OneRunway';
import { Radar } from './games/Radar';
import { Readback } from './games/Readback';
import { ShortFinal } from './games/ShortFinal';
import { WindCheck } from './games/WindCheck';
import { RouteLink } from './RouteLink';
import { SoundToggle } from './SoundToggle';

const GAME: Record<GameId, { line: LineColor; Icon: LucideIcon; Component: React.FC<{ live?: boolean }> }> = {
  'short-final': { line: 'home', Icon: PlaneLanding, Component: ShortFinal },
  radar: { line: 'green', Icon: RadarIcon, Component: Radar },
  'one-runway': { line: 'red', Icon: TowerControl, Component: OneRunway },
  baggage: { line: 'violet', Icon: Luggage, Component: Baggage },
  'wind-check': { line: 'blue', Icon: Wind, Component: WindCheck },
  readback: { line: 'orange', Icon: Headphones, Component: Readback },
};

export const Hangar: React.FC<{ game?: GameId; live?: boolean; onNavigate: (route: RouteState) => void }> = ({
  game = 'short-final',
  live,
  onNavigate,
}) => {
  const { line, Component } = GAME[game];
  const current = GAMES.find((g) => g.id === game)!;
  const stars = useStars();
  const total = Object.values(stars).reduce((sum, n) => sum + n, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-10 sm:px-6">
      <h1 className="sr-only">The hangar: {current.name}</h1>
      <nav aria-label="Games" className="grid grid-cols-3 gap-2 lg:grid-cols-6">
        {GAMES.map((g) => {
          const { Icon, line: own } = GAME[g.id];
          const active = g.id === game;
          return (
            <RouteLink
              key={g.id}
              to={{ page: 'hangar', game: g.id }}
              onNavigate={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={`line-${own} flex flex-col gap-1 rounded-2xl border px-3 py-2.5 transition-colors sm:flex-row sm:items-center sm:gap-3 ${
                active ? 'accent-bg border-transparent' : 'surface-card hover:border-line'
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${active ? '' : 'accent-text'}`} />
              <span>
                <span className="block text-sm leading-tight font-extrabold sm:text-base">{g.name}</span>
                <StarRow count={stars[g.id] ?? 0} className="h-3 w-3" />
              </span>
            </RouteLink>
          );
        })}
      </nav>
      <section className={`line-${line} surface-card mt-3 rounded-3xl border p-3 sm:p-5`}>
        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="text-lg leading-tight font-extrabold sm:text-xl">{current.tagline}</p>
          <div className="flex shrink-0 items-center gap-4">
            <p className="hidden text-sm font-bold text-secondary sm:block">
              {rankFor(total)}, {total} of {STARS_TOTAL} stars
            </p>
            <SoundToggle />
          </div>
        </div>
        <Component key={`${game}${live ? '-live' : ''}`} live={live} />
      </section>

      <section className="mt-14">
        <h2 className="text-3xl">Logbook</h2>
        <p className="mt-1 text-secondary">Ten true stories. Each one is about an aircraft, and also about software.</p>
        <ul className="mt-5 divide-y divide-subtle border-y border-subtle">
          {LOGBOOK.map((entry) => (
            <li key={entry.figure} className="line-yellow grid gap-x-8 gap-y-2 py-6 md:grid-cols-[13rem_1fr]">
              <p className="text-3xl font-black whitespace-nowrap accent-text">{entry.figure}</p>
              <div>
                <h3 className="text-xl">{entry.title}</h3>
                <div className="mt-2 grid gap-x-8 gap-y-3 leading-relaxed lg:grid-cols-2">
                  <p>
                    <span className="block text-sm font-bold text-secondary">In the air</span>
                    {entry.air}
                  </p>
                  <p>
                    <span className="block text-sm font-bold text-secondary">In the code</span>
                    {entry.code}
                  </p>
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                  <a href={entry.source.url} target="_blank" rel="noreferrer" className="py-1 text-secondary underline hover:text-primary">
                    {entry.source.label}
                  </a>
                  {entry.link && (
                    <RouteLink
                      to={entry.link.to}
                      onNavigate={onNavigate}
                      className="group inline-flex items-center gap-1.5 py-1 font-bold hover:text-accent"
                    >
                      {entry.link.text}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </RouteLink>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
