import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EXPERIENCES } from '../data/portfolio';
import { RouteState } from '../lib/browser';
import { useReducedMotion, useRest, useSeen } from '../lib/hooks';
import { clamp01, useReveal, useScrub } from '../lib/reveal';
import { CountUp } from './CountUp';
import { RouteLink } from './RouteLink';

const internship = EXPERIENCES.find((e) => e.id === 'vibrant-biosolutions')!;
const research = EXPERIENCES.find((e) => e.id === 'nsl-iiitd')!;

const monthIndex = (yyyyMm: string) => {
  const [year, month] = yyyyMm.split('-').map(Number);
  return year * 12 + month - 1;
};
const FIRST = monthIndex(research.start);
const MONTHS = Array.from({ length: monthIndex(research.end) - FIRST + 1 }, (_, i) => {
  const at = FIRST + i;
  const name = new Date(Date.UTC(2000, at % 12)).toLocaleString('en', { month: 'short', timeZone: 'UTC' });
  return { name, year: i === 0 || at % 12 === 0 ? `’${String(Math.floor(at / 12)).slice(2)}` : '' };
});

/** Both jobs on one calendar. */
const Calendar: React.FC<{ onNavigate: (route: RouteState) => void }> = ({ onNavigate }) => (
  <div className="mt-14 grid gap-y-2.5" style={{ gridTemplateColumns: `repeat(${MONTHS.length}, minmax(0, 1fr))` }}>
    {MONTHS.map(({ name, year }, i) => (
      <span key={i} aria-hidden="true" className="border-l border-subtle pb-1.5 pl-1.5 text-xs whitespace-nowrap text-secondary sm:pl-2 sm:text-sm">
        <span className={i % 3 ? 'max-md:hidden' : ''}>
          {name} {year}
        </span>
      </span>
    ))}
    {[
      { job: research, label: 'Network Security Lab', className: 'panel-violet', wait: 200 },
      { job: internship, label: internship.org, className: 'panel-green', wait: 700 },
    ].map(({ job, label, className, wait }) => (
      <RouteLink
        key={job.id}
        to={{ page: 'experience', section: job.id }}
        onNavigate={onNavigate}
        data-in="grow"
        data-wait={wait}
        aria-label={`${label}, ${job.period}`}
        className={`${className} flex min-h-13 origin-left items-center overflow-hidden rounded-full px-3 text-sm font-semibold whitespace-nowrap hover:brightness-110 sm:px-5 sm:text-lg`}
        style={{ gridColumn: `${monthIndex(job.start) - FIRST + 1} / ${monthIndex(job.end) - FIRST + 2}` }}
      >
        {label.split(' ').map((word, i) => (
          <span key={word} className={i > 0 && job === internship ? 'max-md:hidden' : ''}>
            {i > 0 && '\u00a0'}
            {word}
          </span>
        ))}
      </RouteLink>
    ))}
  </div>
);

const PHONES = Array.from({ length: 11 }, (_, i) => i);
const TILES = ['#160d2b', '#5b2fb8', '#ffffff', '#160d2b', '#5b2fb8'];
const TILE_HEIGHTS = [34, 18, 52, 26, 40];

/** The lab's phones. Freezing one used to stop them all. */
const PhoneWall: React.FC = () => {
  const [frozen, setFrozen] = useState<number[]>([]);
  const wall = useRef<HTMLDivElement>(null);
  useRest(wall);
  return (
    <>
      <div className="mt-16 flex flex-wrap items-end justify-between gap-x-14 gap-y-5">
        <p className="max-w-[27em] text-xl leading-snug">
          One frozen phone used to stall the rest. I rebuilt the testbed so that each phone runs on its own. Tap one to freeze it and watch the
          others carry on.
        </p>
        <p aria-live="polite" className="text-lg font-semibold whitespace-nowrap tabular-nums">
          {PHONES.length - frozen.length} of {PHONES.length} running
        </p>
      </div>
      <div ref={wall} className="mt-7 grid grid-cols-6 gap-3 md:grid-cols-11">
        {PHONES.map((i) => {
          const off = frozen.includes(i);
          return (
            <button
              key={i}
              type="button"
              aria-label={`Phone ${i + 1}`}
              aria-pressed={off}
              onClick={() => setFrozen(off ? frozen.filter((n) => n !== i) : [...frozen, i])}
              className="lab-phone"
            >
              <span>
                {Array.from({ length: 12 }, (_, j) => (
                  <i
                    key={j}
                    style={{
                      background: TILES[(i + j) % 5],
                      height: TILE_HEIGHTS[(i * 2 + j) % 5],
                      animationDelay: `-${((i * 1.37) % 6).toFixed(2)}s`,
                      animationDuration: `${5 + ((i * 7) % 4)}s`,
                    }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
};

/** Where the misses fall among the hundred dots, in the order they are used. */
const MISSES = [23, 48, 71, 94, 7, 36, 62, 85, 15, 54, 79];
const SIGNALS = research.comparison!;

/** A hundred apps, and how many of them the detector gets right with the signals it is given. */
const Detector: React.FC = () => {
  const [at, setAt] = useState(SIGNALS.length - 1);
  const { accuracy } = SIGNALS[at];
  const missed = MISSES.slice(0, 100 - accuracy);
  return (
    <div className="mt-24 grid items-center gap-x-16 gap-y-10 lg:mt-28 lg:grid-cols-2">
      <div>
        <h3 aria-live="polite" className="text-[clamp(2.1rem,4vw,3.5rem)] leading-[1.02]">
          Out of every 100 apps, it gets {accuracy} right.
        </h3>
        <p className="mt-5 max-w-[25em] text-xl leading-normal">I tested it on 72,000 apps, some malware and some safe. Pick what the detector is allowed to look at.</p>
        <div role="group" aria-label="What the detector looks at" className="mt-7 flex flex-wrap gap-2">
          {SIGNALS.map((signal, i) => (
            <button key={signal.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="panel-pill">
              {signal.name}
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="grid grid-cols-10 gap-[clamp(5px,0.75vw,10px)] md:grid-cols-20 lg:grid-cols-20">
        {Array.from({ length: 100 }, (_, i) => (
          <i key={i} className={`app-dot ${missed.includes(i) ? 'is-missed' : ''}`} />
        ))}
      </div>
    </div>
  );
};

/** Two responses set off together. The second one needs 17% less time. */
const ResponseRace: React.FC = () => {
  const box = useRef<HTMLDivElement>(null);
  const seen = useSeen(box);
  const reduced = useReducedMotion();
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!seen || reduced) return;
    const lanes = [...box.current!.querySelectorAll<HTMLElement>('[data-ms]')].map((lane) =>
      lane.animate([{ transform: 'translateX(-100%)' }, { transform: 'none' }], { duration: Number(lane.dataset.ms), easing: 'linear' })
    );
    return () => lanes.forEach((lane) => lane.cancel());
  }, [seen, reduced, run]);
  return (
    <>
      <div ref={box} className="mt-14 grid gap-3.5">
        {[
          { label: 'Response time, before', ms: 2000, width: '100%' },
          { label: 'After', ms: 1660, width: '83%' },
        ].map((lane) => (
          <div key={lane.label} className="relative h-[clamp(4rem,7.4vw,6.5rem)] overflow-hidden rounded-[1.6rem] bg-[#04200f]/13">
            <span data-ms={lane.ms} aria-hidden="true" className="absolute inset-y-0 left-0 rounded-[1.6rem] bg-[#04200f]" style={{ width: lane.width }} />
            <span className="absolute top-1/2 left-5 -translate-y-1/2 text-[clamp(1.1rem,2.2vw,1.9rem)] font-semibold tracking-tight text-white sm:left-7">{lane.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-5">
        <p className="max-w-[27em] text-xl leading-snug">REST APIs in Java and Spring Boot, for a platform that sells chemicals to businesses.</p>
        {!reduced && (
          <button type="button" onClick={() => setRun((n) => n + 1)} className="panel-pill is-dark">
            Run it again
          </button>
        )}
      </div>
    </>
  );
};

const Notes: React.FC<{ items: [title: string, text: string][]; stack: string[] }> = ({ items, stack }) => (
  <>
    <dl className="mt-20 grid gap-x-11 gap-y-8 md:grid-cols-3">
      {items.map(([title, text]) => (
        <div key={title}>
          <dt className="text-2xl font-semibold tracking-tight">{title}</dt>
          <dd className="mt-2 text-lg leading-normal">{text}</dd>
        </div>
      ))}
    </dl>
    <p className="mt-14 text-lg font-semibold">{stack.join(', ')}</p>
  </>
);

const Panel: React.FC<{
  id: string;
  className: string;
  org: string;
  role: string;
  title: React.ReactNode;
  panelRef: (el: HTMLElement | null) => void;
  children: React.ReactNode;
}> = ({ id, className, org, role, title, panelRef, children }) => (
  <article
    id={id}
    ref={panelRef}
    className={`${className} mx-2 mb-4.5 origin-top scroll-mt-21 rounded-[clamp(2rem,4vw,3.75rem)] py-[clamp(2.5rem,6.4vw,6rem)] lg:mx-4`}
  >
    <div className="mx-auto max-w-6xl px-5 sm:px-6">
      <p className="flex flex-wrap justify-between gap-x-8 gap-y-1 text-lg font-semibold">
        <span>{org}</span>
        <span>{role}</span>
      </p>
      <h2 className="mt-8 text-[clamp(3rem,8.6vw,7.75rem)] leading-[0.93]">{title}</h2>
      {children}
    </div>
  </article>
);

export const ExperienceSection: React.FC<{ onNavigate: (route: RouteState) => void }> = ({ onNavigate }) => {
  const root = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLElement | null)[]>([]);
  useReveal(root);

  // Each panel grows to full width as it arrives
  const onFrame = useCallback(() => {
    for (const panel of panels.current) {
      if (!panel) continue;
      const arrived = clamp01((window.innerHeight - panel.getBoundingClientRect().top) / (window.innerHeight * 0.6));
      panel.style.transform = arrived < 1 ? `scale(${0.93 + 0.07 * arrived})` : '';
    }
  }, []);
  const reset = useCallback(() => panels.current.forEach((panel) => panel?.style.removeProperty('transform')), []);
  useScrub(onFrame, reset);

  return (
    <div ref={root} className="line-green sleek">
      <section className="mx-auto max-w-6xl px-4 pt-11 pb-24 sm:px-6 lg:pt-14 lg:pb-30">
        <h1 data-in="up" className="text-[clamp(3.75rem,10.4vw,9.4rem)] leading-[0.92] max-sm:text-[3.4rem]">
          Experience
        </h1>
        <p data-in="up" data-wait="90" className="mt-6 max-w-[27em] text-[clamp(1.3rem,2vw,1.8rem)] leading-[1.35] tracking-tight text-secondary">
          Fifteen months of asking phones what malware does, and one summer of Java APIs in the middle.
        </p>
        <Calendar onNavigate={onNavigate} />
      </section>

      <Panel
        id={research.id}
        className="panel-violet"
        org={research.org}
        role={`Student researcher, ${research.period}`}
        title={
          <>
            <CountUp value="104,416" className="tabular-nums" /> app runs. Eleven real phones.
          </>
        }
        panelRef={(el) => {
          panels.current[0] = el;
        }}
      >
        <PhoneWall />
        <Detector />
        <Notes
          stack={research.stack}
          items={[
            [
              'Traces into graphs',
              'A six-stage pipeline turns Perfetto traces into graphs of which process called which, and restores names the kernel cuts at 15 characters.',
            ],
            ['Packets put right', 'Fixed packet parsing that was corrupting HTTP features from Android captures.'],
            ['Trained on every process', 'An MLP on system calls from every process an app starts, with 106K+ features from 19.5K samples.'],
          ]}
        />
      </Panel>

      <Panel
        id={internship.id}
        className="panel-green"
        org={`${internship.org}, remote`}
        role={`Software engineering intern, ${internship.period}`}
        title="Same answers. 17% less waiting."
        panelRef={(el) => {
          panels.current[1] = el;
        }}
      >
        <ResponseRace />
        <h3 className="mt-24 text-[clamp(2.1rem,4vw,3.5rem)] leading-[1.02]">Three workflows, cached and queued.</h3>
        <ul className="mt-8 grid gap-3.5 sm:grid-cols-3">
          {['Orders', 'Inventory', 'Notifications'].map((name, i) => (
            <li key={name} className="flex min-h-38 flex-col justify-between gap-5 rounded-[1.75rem] bg-[#04200f]/10 p-6 text-[1.6rem] font-semibold tracking-tight">
              {name}
              <span aria-hidden="true" className="request-line">
                <i style={{ animationDelay: `-${i * 0.7}s` }} />
              </span>
            </li>
          ))}
        </ul>
        <Notes
          stack={internship.stack}
          items={[
            ['40 ms off queries', 'Designed the schemas, indexes and transactions in PostgreSQL and MySQL.'],
            ['20 ms off messages', 'Redis caching, with Kafka and RabbitMQ carrying the messages.'],
            ['One place for errors', 'Requests are validated first, and every exception is handled centrally.'],
          ]}
        />
      </Panel>
    </div>
  );
};
