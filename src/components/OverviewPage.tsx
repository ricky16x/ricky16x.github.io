import React, { useState } from 'react';
import { PROFILE, PROJECTS } from '../data/portfolio';
import { FlightMap } from './FlightMap';
import { ForwardView } from './ForwardView';
import { AboutMe, BOARD, HeroActions, internship, OffDuty, OverviewPageProps } from './HomeSections';
import { LiveWeather } from './LiveWeather';
import { RouteLink } from './RouteLink';

/** The strip across the top of a primary flight display, which says what the aircraft is doing. */
const MODES = [
  ['GO / JAVA', 'Mostly'],
  ['IIIT DELHI', 'Class of 2027'],
  ['BACKEND', 'Storage, ledgers, queues'],
  ['NEW DELHI', 'Based in'],
];

/** The projects as a flight plan: the route on one screen, the list on the other. */
const Navigation: React.FC<Pick<OverviewPageProps, 'onNavigate'>> = ({ onNavigate }) => {
  const [active, setActive] = useState(0);
  return (
    <section>
      <h2 className="text-3xl">Flight plan</h2>
      <p className="mt-1 text-white/80">Seven projects, in the order I’d show them to you.</p>
      <div className="mt-5 grid gap-x-8 gap-y-8 lg:grid-cols-2">
        <FlightMap active={active} onActive={setActive} />
        <ol className="deck-screen flex flex-col justify-between px-3 py-2 sm:px-5">
          {PROJECTS.map((p, i) => (
            <li key={p.id} className="border-b border-white/15 last:border-0">
              <RouteLink
                to={{ page: 'projects', projectId: p.id }}
                onNavigate={onNavigate}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={`flex items-baseline gap-4 rounded px-2 py-3 ${i === active ? 'bg-white/10' : ''}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-lg font-semibold text-[#5df08f]">{p.name.toUpperCase()}</span>
                  <span className="block text-sm text-white/75">{p.tagline}</span>
                </span>
                <span className="text-right">
                  <span className="block font-bold whitespace-nowrap text-[#6fdcff]">{p.metrics[0].value}</span>
                  <span className="block text-sm text-white/60">{p.metrics[0].label}</span>
                </span>
              </RouteLink>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

/** The page opens on a primary flight display, flying through the projects. */
export const OverviewPage: React.FC<OverviewPageProps> = ({ onNavigate, onOpenTerminal, onCopy }) => (
  <div className="cockpit">
    <section className="deck text-white">
      <ul className="overhead grid grid-cols-2 gap-2 px-3 py-2.5 text-center sm:grid-cols-4 lg:px-10">
        {MODES.map(([mode, label]) => (
          <li key={mode} className="annunciator">
            <span className="block font-mono font-bold text-[#5df08f]">{mode}</span>
            <span className="block text-xs text-white/80">{label}</span>
          </li>
        ))}
      </ul>
      <ForwardView onNavigate={onNavigate}>
        {/* Two equal rows, so the horizon always falls between my name and the text */}
        <div className="grid h-full grid-rows-[1fr_1fr]">
          <h1 className="self-end pt-8 pb-12 text-6xl lg:pb-8 leading-[0.95] font-black! sm:text-8xl lg:text-[7.4rem]">{PROFILE.name}</h1>
          <div className="pt-12 pb-8 lg:pt-14">
            <p className="max-w-md text-2xl leading-tight font-extrabold text-balance">I build backend systems that stay correct under load.</p>
            <p className="mt-2 mb-5 max-w-md">Previously an intern at {internship.org}.</p>
            <HeroActions onNavigate={onNavigate} onCopy={onCopy} />
          </div>
        </div>
      </ForwardView>
    </section>

      <section className="instrument-panel deck text-white">
      <div className="mx-auto max-w-6xl px-4 pt-9 pb-12 sm:px-6">
        <Navigation onNavigate={onNavigate} />
        <div className="mt-12 grid gap-x-8 gap-y-10 lg:grid-cols-2">
          <div>
            <h2 className="mb-4 text-3xl">Readings</h2>
            <ul className="deck-screen px-5 py-2">
              {BOARD.map((row) => (
                <li key={row.title} className="border-t border-white/15 first:border-0">
                  <RouteLink to={row.to} onNavigate={onNavigate} className="group grid grid-cols-[7.5rem_1fr] items-baseline gap-4 py-3">
                    <span className="text-2xl font-bold whitespace-nowrap text-[#5df08f]">{row.flap}</span>
                    <span>
                      <span className="block font-bold group-hover:underline">{row.title}</span>
                      <span className="block text-sm text-white/70">{row.detail}</span>
                    </span>
                  </RouteLink>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col">
            <h2 className="mb-4 text-3xl">Outside</h2>
            <div className="deck-screen px-5 py-5 [&_section]:border-0 [&_section]:pt-0">
              <LiveWeather onNavigate={onNavigate} className="" />
            </div>
            <h2 className="mt-10 mb-4 text-3xl">About me</h2>
            <div className="deck-screen flex-1 px-5 py-5">
              <AboutMe onNavigate={onNavigate} />
            </div>
          </div>
        </div>
      </div>
    </section>
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <OffDuty onNavigate={onNavigate} onOpenTerminal={onOpenTerminal} />
    </div>
  </div>
);
