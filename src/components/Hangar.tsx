import React, { useRef } from 'react';
import { ArrowLeft, ArrowRight, Headphones, LucideIcon, Luggage, PlaneLanding, Radar as RadarIcon, TowerControl, Wind } from 'lucide-react';
import { GameId, GAMES, LOGBOOK } from '../data/aviation';
import { LineColor } from '../data/portfolio';
import { RouteState } from '../lib/browser';
import { useReducedMotion } from '../lib/hooks';
import { useReveal } from '../lib/reveal';
import { rankFor, STARS_TOTAL, useStars } from '../lib/stars';
import { Baggage } from './games/Baggage';
import { StarRow } from './games/Layout';
import { OneRunway } from './games/OneRunway';
import { Radar } from './games/Radar';
import { Readback } from './games/Readback';
import { ShortFinal } from './games/ShortFinal';
import { WindCheck } from './games/WindCheck';
import { Horizon } from './Horizon';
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
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();
  useReveal(root);

  /** Moves the logbook along by one card. */
  const turn = (by: 1 | -1) => {
    const card = strip.current?.firstElementChild;
    if (card) strip.current?.scrollBy({ left: by * (card.clientWidth + 18), behavior: reduced ? 'instant' : 'smooth' });
  };

  return (
    <div ref={root} className="sleek">
      <section className="line-yellow relative overflow-clip pb-20 lg:pb-28">
        <Horizon className="top-[28rem]" />
        <div className="relative mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:pt-12">
          <h1 data-in="up" className="text-[clamp(3.75rem,10.4vw,9.4rem)] leading-[0.92]">
            Hangar<span className="sr-only">: {current.name}</span>
          </h1>
          <p data-in="up" data-wait="80" className="mt-5 text-[clamp(1.3rem,2vw,1.8rem)] tracking-tight text-secondary">
            Six small games and ten true stories.
          </p>
          <nav aria-label="Games" className="mt-8 mb-5 flex flex-wrap gap-2">
            {GAMES.map((g) => {
              const { Icon, line: own } = GAME[g.id];
              const active = g.id === game;
              return (
                <RouteLink
                  key={g.id}
                  to={{ page: 'hangar', game: g.id }}
                  onNavigate={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={`line-${own} btn ${active ? 'btn-primary' : 'btn-quiet'} min-h-13! pl-4!`}
                >
                  <Icon className={`h-4.5 w-4.5 shrink-0 ${active ? '' : 'accent-text'}`} />
                  {g.name}
                  <StarRow count={stars[g.id] ?? 0} className="h-3 w-3" />
                </RouteLink>
              );
            })}
          </nav>
          <section className={`line-${line} as-is surface-card rounded-3xl border p-3 sm:p-5`}>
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
        </div>
      </section>

      <section className="line-yellow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-5 px-4 sm:px-6">
          <div>
            <h2 data-in="up" className="text-[clamp(2.6rem,5.6vw,5rem)] leading-none">
              Logbook
            </h2>
            <p className="mt-3.5 text-xl text-secondary">Each one is about an aircraft, and also about software.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous stories" onClick={() => turn(-1)} className="btn btn-quiet w-13 px-0!">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button type="button" aria-label="More stories" onClick={() => turn(1)} className="btn btn-quiet w-13 px-0!">
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
        <ul ref={strip} aria-label="Logbook stories" tabIndex={0} className="logbook mt-10 pb-6">
          {LOGBOOK.map((entry) => (
            <li key={entry.figure} className="tint flex flex-col rounded-[2.5rem] p-7 pb-5 sm:p-9 sm:pb-6">
              <p className="text-[clamp(3rem,6vw,5.1rem)] leading-none font-medium tracking-[-0.065em] whitespace-nowrap text-accent">{entry.figure}</p>
              <h3 className="mt-5 text-[1.65rem] leading-tight">{entry.title}</h3>
              {[
                ['In the air', entry.air],
                ['In the code', entry.code],
              ].map(([label, text]) => (
                <p key={label} className="mt-4 text-[1.06rem] leading-normal text-secondary">
                  <strong className="block font-semibold text-primary">{label}</strong>
                  {text}
                </p>
              ))}
              <p className="mt-auto flex flex-wrap items-center gap-x-5 pt-4">
                <a href={entry.source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-secondary underline hover:text-primary">
                  {entry.source.label}
                </a>
                {entry.link && (
                  <RouteLink to={entry.link.to} onNavigate={onNavigate} className="group inline-flex min-h-11 items-center gap-1.5 font-medium text-accent">
                    {entry.link.text}
                    <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
                  </RouteLink>
                )}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
