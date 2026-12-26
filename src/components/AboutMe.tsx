import React, { useRef, useState } from 'react';
import { LineColor, PROFILE, SKILL_GROUPS, SKILL_USES } from '../data/portfolio';
import { RouteState } from '../lib/browser';
import { foundEgg } from '../lib/eggs';
import { useReducedMotion } from '../lib/hooks';
import { useReveal } from '../lib/reveal';
import { sounds } from '../lib/sound';
import { A350Drawing } from './A350';
import { Horizon } from './Horizon';
import { RouteLink } from './RouteLink';

const WORK: { when: string; title: string; line: LineColor; text: string }[] = [
  {
    when: 'May – Aug 2026',
    title: 'Internship at Vibrant Biosolutions',
    line: 'green',
    text: 'I worked remotely on the backend of a platform that sells chemicals to businesses. I built REST APIs in Java and Spring Boot, which made responses 17% faster. Better schemas and indexes in PostgreSQL and MySQL took 40 ms off queries. Redis caching with Kafka and RabbitMQ took another 20 ms off handling messages.',
  },
  {
    when: 'Aug 2025 – Oct 2026',
    title: 'Research at the Network Security Lab',
    line: 'violet',
    text: 'The lab runs Android apps on 11 real phones to learn how malware behaves. One frozen phone used to hold up all the others, so I rebuilt the setup to let each phone run by itself. It has done 104,416 app runs. Our detector gets 96% right on a set of 72,000 apps.',
  },
  {
    when: '2023 – 2027',
    title: 'B.Tech at IIIT Delhi',
    line: 'home',
    text: 'Computer Science and Engineering. I ranked 11,214 out of more than a million in JEE Main, and 11,800 in JEE Advanced. On LeetCode I’ve solved 350+ problems, and my highest rating is 2003.',
  },
];

const BUILT: { name: string; year?: string; line: LineColor; to: RouteState; text: string }[] = [
  {
    name: 'TICKR',
    year: '2026',
    line: 'red',
    to: { page: 'projects', projectId: 'tickr' },
    text: 'A stock exchange that runs on pretend money. Orders get matched and settled, and the books have to add up even if a service dies halfway. It’s 12 services: 11 in Go and one in C++.',
  },
  {
    name: 'Deferra',
    year: '2026',
    line: 'blue',
    to: { page: 'projects', projectId: 'deferra' },
    text: 'Buy now, pay later, with fake shops and fake customers. It scores each customer, pays the shop and collects the instalments. A separate checker goes through every database looking for money that doesn’t add up.',
  },
  {
    name: 'Verdis-Go',
    year: '2026',
    line: 'green',
    to: { page: 'projects', projectId: 'verdis-go' },
    text: 'My own version of Redis, with no libraries. I wrote the Redis protocol, Pub/Sub, saving to disk and replication myself, so redis-cli can talk to it. In my 50-client benchmark it did 84,700 reads a second.',
  },
  {
    name: 'CipherChat',
    year: '2025',
    line: 'violet',
    to: { page: 'projects', projectId: 'cipherchat' },
    text: 'Encrypted group chat in C++, for my Computer Networks course. The server can still read the messages, so don’t plan anything secret on it.',
  },
  {
    name: 'Four by Six',
    year: '2026',
    line: 'teal',
    to: { page: 'projects', projectId: 'four-by-six' },
    text: 'Crops a photo to 4:6 and gets it under 2 MB. It runs in your browser, so the photo is never uploaded.',
  },
  {
    name: 'Samosa Run',
    year: '2026',
    line: 'yellow',
    to: { page: 'projects', projectId: 'samosa-game' },
    text: 'Deliver samosas across Delhi before they go cold. Mind the cows and the baraats.',
  },
  {
    name: 'Pesky Birds',
    year: '2024',
    line: 'orange',
    to: { page: 'projects', projectId: 'pesky-birds' },
    text: 'An Angry Birds-style game in Java. A classmate and I made it for our Advanced Programming course.',
  },
  {
    name: 'Other people’s code',
    line: 'violet',
    to: { page: 'open-source' },
    text: 'I send fixes to open source projects too. One got BleachBit’s Linux app to open again on Ubuntu 24.04.',
  },
];

const FLIGHT_MS = 6800;

/** Press it and it takes off, tucks its wheels in, and comes back to land. */
const LaunchableA350: React.FC = () => {
  const [flying, setFlying] = useState(false);
  const reduced = useReducedMotion();
  return (
    <button
      type="button"
      aria-label="Airbus A350-1000. Cleared for takeoff?"
      onClick={() => {
        if (flying) return;
        foundEgg('gearUp');
        sounds.takeoff(1.7);
        if (reduced) return;
        setFlying(true);
        window.setTimeout(() => setFlying(false), FLIGHT_MS);
      }}
      className={`parked-a350 ${flying ? 'is-flying' : ''}`}
    >
      <span className="airframe block">
        {/* The ground curves, so the nose sits slightly lower than the main wheels */}
        <A350Drawing className="block w-full origin-[52.7%_99.3%] rotate-[0.95deg]" />
      </span>
    </button>
  );
};

/** Everything I work with. Picking a project lights up what it used. */
const Skills: React.FC = () => {
  const [picked, setPicked] = useState<string | null>(null);
  const use = SKILL_USES.find((u) => u.name === picked);
  return (
    <section className="mx-auto max-w-6xl px-4 pt-28 sm:px-6 lg:pt-36">
      <h2 data-in="up" className="text-[clamp(2.6rem,5.6vw,5rem)] leading-none">
        What I work with
      </h2>
      <div role="group" aria-label="Show where I used it" className="mt-7 flex flex-wrap gap-2">
        {SKILL_USES.map(({ name, line }) => (
          <button
            key={name}
            type="button"
            aria-pressed={picked === name}
            onClick={() => setPicked(picked === name ? null : name)}
            className={`line-${line} btn btn-quiet`}
          >
            {name}
          </button>
        ))}
      </div>
      <dl className={`mt-11 ${use ? `line-${use.line}` : ''}`}>
        {SKILL_GROUPS.map((group) => (
          <div key={group.category} className="grid items-baseline gap-x-8 gap-y-1 py-3.5 md:grid-cols-[10rem_1fr]">
            <dt className="text-[1.06rem] text-secondary">{group.category}</dt>
            <dd className="flex flex-wrap gap-x-7 gap-y-0.5 text-[clamp(1.5rem,3vw,2.6rem)] leading-[1.24] font-medium tracking-[-0.045em]">
              {group.items.map((item) => (
                <span
                  key={item}
                  className={`transition-[opacity,color] duration-500 ${!use ? '' : use.items.includes(item) ? 'text-accent' : 'opacity-20'}`}
                >
                  {item}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p className="sr-only" aria-live="polite">
        {use && `${use.name} used ${use.items.join(', ')}`}
      </p>
    </section>
  );
};

export const AboutMe: React.FC<{ onNavigate: (route: RouteState) => void }> = ({ onNavigate }) => {
  const root = useRef<HTMLDivElement>(null);
  useReveal(root);
  return (
    <div ref={root} className="sleek">
      <section className="line-orange relative flex min-h-[44rem] flex-col overflow-clip pb-10 lg:min-h-[51rem]">
        <div className="relative mx-auto w-full max-w-6xl px-4 pt-11 sm:px-6 lg:pt-14">
          <h1 data-in="up" className="text-[clamp(3.75rem,10.4vw,9.4rem)] leading-[0.92]">
            About me
          </h1>
          <p data-in="up" data-wait="90" className="mt-6 max-w-[27em] text-[clamp(1.3rem,2vw,1.8rem)] leading-[1.35] tracking-tight text-secondary">
            I’m Rounak, a computer science student at IIIT Delhi, graduating in 2027. I mostly write backend code, in Go and Java. I also like
            planes, enough to put six plane games on my portfolio.
          </p>
        </div>
        <div className="relative mt-auto pt-16">
          <div className="absolute inset-x-0 bottom-0 h-0">
            <Horizon className="horizon-flat top-0" />
          </div>
          <LaunchableA350 />
        </div>
        <p className="relative mt-16 px-5 text-center text-lg text-secondary">
          <strong className="font-semibold text-primary">My favourite, the Airbus A350-1000.</strong> Press it to launch it, or{' '}
          <RouteLink to={{ page: 'hangar', game: 'short-final' }} onNavigate={onNavigate} className="inline-block text-primary underline underline-offset-4 hover:text-accent">
            land one yourself
          </RouteLink>
          .
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <h2 data-in="up" className="mb-12 text-[clamp(2.6rem,5.6vw,5rem)] leading-none">
          Work and study
        </h2>
        {WORK.map((item) => (
          <div key={item.title} data-in="up" className={`line-${item.line} grid gap-x-12 gap-y-2 border-t border-subtle py-10 md:grid-cols-[3fr_8fr]`}>
            <p className="text-lg leading-loose text-secondary">{item.when}</p>
            <div>
              <h3 className="text-[clamp(1.6rem,2.7vw,2.4rem)] leading-tight text-accent">{item.title}</h3>
              <p className="mt-3.5 max-w-[34em] text-xl leading-relaxed text-pretty">{item.text}</p>
            </div>
          </div>
        ))}
        <div className="mt-1.5 flex flex-wrap gap-3">
          <a href={PROFILE.resumeUrl} target="_blank" rel="noreferrer" title={`PDF, updated ${PROFILE.resumeUpdated}`} className="btn btn-bright">
            Open my resume
          </a>
          <RouteLink to={{ page: 'experience' }} onNavigate={onNavigate} className="btn btn-quiet">
            More on the work
          </RouteLink>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-28 sm:px-6 lg:pt-36">
        <h2 data-in="up" className="mb-12 text-[clamp(2.6rem,5.6vw,5rem)] leading-none">
          Things I’ve built
        </h2>
        <ul>
          {BUILT.map((item) => (
            <li key={item.name} data-in="up" className={`line-${item.line} border-t border-subtle`}>
              <RouteLink to={item.to} onNavigate={onNavigate} className="group grid gap-x-12 gap-y-1.5 py-7 md:grid-cols-[5fr_6fr]">
                <h3 className="text-[clamp(2.4rem,4.9vw,4.4rem)] leading-none transition-[color,transform] duration-500 group-hover:translate-x-3 group-hover:text-accent">
                  {item.name}
                  {item.year && <span className="ml-3 align-super text-[0.95rem] tracking-normal text-secondary">{item.year}</span>}
                </h3>
                <p className="pt-2 text-[1.18rem] leading-normal text-pretty text-secondary">{item.text}</p>
              </RouteLink>
            </li>
          ))}
        </ul>
      </section>

      <Skills />
    </div>
  );
};
