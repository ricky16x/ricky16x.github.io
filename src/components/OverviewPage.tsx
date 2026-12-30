import React, { useCallback, useRef, useState } from 'react';
import { ArrowRight, Route } from 'lucide-react';
import { getNeofetchLines, LineColor, PROFILE } from '../data/portfolio';
import { RouteState } from '../lib/browser';
import { PLAIN_URL } from '../lib/pages';
import { useRest } from '../lib/hooks';
import { clamp01, useReveal, useScrub } from '../lib/reveal';
import { A350Drawing } from './A350';
import { CountUp } from './CountUp';
import { EdgeRoute } from './EdgeRoute';
import { BalanceFigure, CipherFigure, QueueFigure, ShardFigure } from './HomeFigures';
import { Horizon } from './Horizon';
import { LiveWeather } from './LiveWeather';
import { RouteLink } from './RouteLink';

interface OverviewPageProps {
  onNavigate: (route: RouteState) => void;
  onOpenTerminal: (cmd?: string) => void;
}

const SYSTEMS: { id: string; line: LineColor; name: string; head: string; text: string; figure: string; caption: string; Drawing: React.FC }[] = [
  {
    id: 'tickr',
    line: 'red',
    name: 'TICKR',
    head: 'Crash it. It picks up where it left off.',
    text: 'A 12-service trading platform in Go, C++20 and Next.js. One worker per instrument takes orders strictly in turn, and a command log brings everything back.',
    figure: '3.8 µs',
    caption: 'per order in memory, before the database commit',
    Drawing: QueueFigure,
  },
  {
    id: 'deferra',
    line: 'blue',
    name: 'Deferra',
    head: 'The books always balance.',
    text: 'A pay-later platform with 8 services and 5 databases. Every debit is written with its credit, and a 16-check verifier reconciles the lot.',
    figure: '94.7 ms',
    caption: 'p99 on the application call, 460-order local run',
    Drawing: BalanceFigure,
  },
  {
    id: 'verdis-go',
    line: 'green',
    name: 'Verdis-Go',
    head: 'Sixteen shards. No waiting in line.',
    text: 'A Redis-compatible store written from scratch in Go, with 40+ commands and nothing but the standard library.',
    figure: '84.7K',
    caption: 'GET requests a second, with 50 clients',
    Drawing: ShardFigure,
  },
  {
    id: 'cipherchat',
    line: 'violet',
    name: 'CipherChat',
    head: 'Every room gets its own key.',
    text: 'Multi-room chat in C++17 over raw TCP. Messages are sealed with AES-256-GCM on the wire.',
    figure: '256-bit',
    caption: 'random key for each room',
    Drawing: CipherFigure,
  },
];

const NUMBERS: [value: string, label: string][] = [
  ['104K+', 'Android app runs on real phones, Network Security Lab, IIIT Delhi'],
  ['96%', 'accuracy at spotting malware, on a 72K-app benchmark'],
  ['17%', 'faster API responses, as an intern at Vibrant Biosolutions'],
  ['40 ms', 'off database queries in the same internship, May to August 2026'],
  ['2003', 'highest LeetCode rating, Knight tier, with 350+ problems solved'],
  ['Top 1%', 'in JEE Main 2023, All India Rank 11,214'],
];

const MORE: { title: string; text: string; to: RouteState }[] = [
  { title: 'Four by Six', text: 'Crops any photo to 4:6, right in your browser.', to: { page: 'projects', projectId: 'four-by-six' } },
  { title: 'Samosa Run', text: 'Deliver samosas across Delhi before they go cold.', to: { page: 'projects', projectId: 'samosa-game' } },
  { title: 'Pesky Birds', text: 'A slingshot physics game in Java.', to: { page: 'projects', projectId: 'pesky-birds' } },
  { title: 'Open source', text: 'Fixes sent to BleachBit, pgmoneta and other projects people rely on.', to: { page: 'open-source' } },
  { title: 'Hangar', text: 'Six small aviation games. Land an A350-1000 on four lights.', to: { page: 'hangar' } },
  { title: 'About me', text: 'What I’ve worked on, what I’ve built, and a plane you can launch.', to: { page: 'about' } },
];

const COMMANDS = ['neofetch', 'squawk 7600', 'ping', 'whois 1.1.1.1', 'sudo hire-me'];

/** Where the cards stick, below the header, and how far one travels before the next covers it. */
const STICK = 92;
const TRAVEL = 660;

/** Holds a card's drawing, which stops while it is off screen. */
const Figure: React.FC<{ Drawing: React.FC }> = ({ Drawing }) => {
  const ref = useRef<HTMLDivElement>(null);
  useRest(ref);
  return (
    <div ref={ref}>
      <Drawing />
    </div>
  );
};

const Hero: React.FC<Pick<OverviewPageProps, 'onNavigate'> & { sky: React.Ref<HTMLDivElement> }> = ({ onNavigate, sky }) => {
  const hero = useRef<HTMLElement>(null);
  useRest(hero);
  return (
    <section ref={hero} className="line-home relative flex min-h-[51.75rem] flex-col overflow-clip">
      <div ref={sky} className="absolute inset-x-0 top-[36.9rem] h-0">
        <Horizon className="horizon-near">
          <div className="orbit">
            <A350Drawing gear={false} />
          </div>
        </Horizon>
      </div>
      <div className="relative mx-auto w-full max-w-6xl px-4 pt-16 sm:px-6 lg:pt-24">
        <h1 className="text-[clamp(4rem,12.2vw,11.5rem)] leading-[0.94]">
          {PROFILE.name.split(' ').map((word, i) => (
            <React.Fragment key={word}>
              {i > 0 && ' '}
              <span className="-mb-[0.2em] inline-block overflow-hidden pr-[0.06em] pb-[0.2em] align-top">
                <span data-in="rise" data-wait={i * 110} className="inline-block">
                  {word}
                </span>
              </span>
            </React.Fragment>
          ))}
        </h1>
        <p data-in="up" data-wait="350" className="mt-6 max-w-[17em] text-[clamp(1.3rem,2vw,1.8rem)] leading-[1.3] tracking-tight text-secondary">
          I build backend systems that stay correct under load.
        </p>
        <div data-in="up" data-wait="450" className="mt-7 flex flex-wrap gap-3">
          <RouteLink to={{ page: 'projects' }} onNavigate={onNavigate} className="btn btn-bright">
            See the projects
          </RouteLink>
          <a href={PROFILE.resumeUrl} target="_blank" rel="noreferrer" className="btn btn-quiet">
            Open my resume
          </a>
        </div>
        <p data-in="up" data-wait="550" className="mt-4">
          <a href={PLAIN_URL} className="inline-flex min-h-11 items-center text-secondary underline underline-offset-4 hover:text-primary">
            Prefer plain text?
          </a>
        </p>
      </div>
      <div className="relative mx-auto mt-auto flex w-full max-w-6xl px-4 pt-40 pb-28 sm:px-6 lg:justify-end lg:pt-28 lg:pb-6">
        <LiveWeather onNavigate={onNavigate} />
      </div>
    </section>
  );
};

export const OverviewPage: React.FC<OverviewPageProps> = ({ onNavigate, onOpenTerminal }) => {
  const root = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const [showRoute, setShowRoute] = useState(false);
  useReveal(root);

  // The horizon sinks as you leave it, and each card steps back as the next one slides over it
  const onFrame = useCallback(() => {
    if (sky.current) sky.current.style.transform = `translateY(${-260 * clamp01(window.scrollY / 828)}px)`;
    const wide = window.innerWidth > 900;
    const tops = cards.current.map((card) => card?.getBoundingClientRect().top ?? 0);
    cards.current.forEach((card, i) => {
      if (!card) return;
      const covered = wide && i < tops.length - 1 ? clamp01(1 - (tops[i + 1] - STICK) / TRAVEL) : 0;
      card.style.transform = covered ? `scale(${1 - covered * 0.07})` : '';
      card.style.setProperty('--shade', `${covered * 0.3}`);
    });
  }, []);
  const reset = useCallback(() => {
    if (sky.current) sky.current.style.transform = '';
    cards.current.forEach((card) => card?.removeAttribute('style'));
  }, []);
  useScrub(onFrame, reset);

  return (
    <div ref={root} className="sleek">
      <Hero onNavigate={onNavigate} sky={sky} />

      <section className="px-3 pt-24 sm:px-9 lg:pt-30">
        <h2 data-in="up" className="mx-auto max-w-6xl px-1 pb-14 text-[clamp(2.4rem,5vw,4.6rem)] leading-[1.04] sm:px-6">
          Four systems, built to learn how they fail.
        </h2>
        {SYSTEMS.map(({ id, line, name, head, text, figure, caption, Drawing }, i) => (
          <article
            key={id}
            ref={(el) => {
              cards.current[i] = el;
            }}
            className={`line-${line} system-card tint mb-6 grid gap-x-14 gap-y-8 p-7 sm:p-10 lg:sticky lg:min-h-[41rem] lg:grid-cols-[1fr_1.3fr] lg:p-15`}
          >
            <div className="flex flex-col">
              <p className="text-xl accent-text">{name}</p>
              <h3 className="mt-3.5 text-[clamp(2.5rem,4.9vw,4.5rem)] leading-[1.02]">{head}</h3>
              <p className="max-w-[27em] pt-6 text-[1.18rem] leading-normal text-secondary">{text}</p>
              <RouteLink
                to={{ page: 'projects', projectId: id }}
                onNavigate={onNavigate}
                aria-label={`Explore ${name}`}
                className="group mt-auto inline-flex min-h-11 items-center gap-2 self-start pt-6 text-lg accent-text"
              >
                Explore <ArrowRight className="h-5 w-5 transition-transform duration-400 group-hover:translate-x-1.5" />
              </RouteLink>
            </div>
            <div className="flex min-w-0 flex-col justify-between">
              <Figure Drawing={Drawing} />
              <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-secondary">
                <CountUp value={figure} className="text-[clamp(2.9rem,4.8vw,4.4rem)] leading-none font-medium tracking-tighter whitespace-nowrap text-primary tabular-nums" />
                {caption}
              </p>
            </div>
          </article>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-28 sm:px-6 lg:pt-36">
        <h2 className="sr-only">In numbers</h2>
        <ul className="grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {NUMBERS.map(([value, label], i) => (
            <li key={value} data-in="up" data-wait={(i % 3) * 80}>
              <CountUp value={value} className="block text-[clamp(4.5rem,7.4vw,6.75rem)] leading-none font-medium tracking-[-0.065em] whitespace-nowrap tabular-nums" />
              <span className="mt-3.5 block max-w-[21em] text-lg leading-snug text-secondary">{label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-28 sm:px-6 lg:pt-36">
        <h2 className="sr-only">More to see</h2>
        <ul className="grid gap-x-10 gap-y-11 sm:grid-cols-2 lg:grid-cols-3">
          {MORE.map((item) => (
            <li key={item.title} data-in="up">
              <RouteLink to={item.to} onNavigate={onNavigate} className="group block">
                <span className="text-[1.6rem] font-medium tracking-tight group-hover:text-accent">{item.title}</span>
                <span className="mt-2 block text-[1.06rem] leading-normal text-secondary">{item.text}</span>
              </RouteLink>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-28 sm:px-6 lg:pt-36">
        <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-2">
          <div>
            <h2 data-in="up" className="text-[clamp(2.4rem,4.4vw,3.9rem)] leading-[1.04]">
              The whole site works from a terminal.
            </h2>
            <div data-in="up" data-wait="80" className="mt-7 flex flex-wrap gap-2">
              {COMMANDS.map((cmd) => (
                <button key={cmd} type="button" onClick={() => onOpenTerminal(cmd)} className="btn btn-quiet font-mono text-sm!">
                  {cmd}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            data-in="up"
            data-wait="160"
            aria-label="Open the terminal"
            onClick={() => onOpenTerminal('neofetch')}
            className="min-w-0 overflow-hidden rounded-[2rem] bg-surface p-6 text-left font-mono text-[clamp(0.72rem,1.05vw,0.94rem)] leading-[1.85] font-medium transition-transform duration-500 hover:scale-[1.015] sm:p-9"
          >
            <span className="block accent-text">$ neofetch</span>
            {getNeofetchLines('').slice(0, 6).map((text) => (
              <span key={text} className="block truncate whitespace-pre">
                {text}
              </span>
            ))}
            <span className="block accent-text">
              $ <i className="terminal-cursor" />
            </span>
          </button>
        </div>
        <button type="button" aria-expanded={showRoute} onClick={() => setShowRoute((v) => !v)} className="btn btn-quiet mt-8">
          <Route className="h-4.5 w-4.5" /> How this page reached you
        </button>
        {showRoute && (
          <div className="mt-6">
            <EdgeRoute onOpenTerminal={onOpenTerminal} />
          </div>
        )}
      </section>
    </div>
  );
};
