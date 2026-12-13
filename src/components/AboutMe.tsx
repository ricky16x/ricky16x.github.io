import React, { useState } from 'react';
import { ArrowRight, FileText } from 'lucide-react';
import { LineColor, PROFILE } from '../data/portfolio';
import { RouteState } from '../lib/browser';
import { foundEgg } from '../lib/eggs';
import { sounds } from '../lib/sound';
import { A350Drawing } from './Plane';
import { RouteLink } from './RouteLink';

/** What each part of the resume means in plain words. */
const RESUME: { heading: string; line: LineColor; text: string; link?: { text: string; to: RouteState } }[] = [
  {
    heading: 'The internship',
    line: 'green',
    text: 'From May to August 2026 I was a software engineering intern at Vibrant Biosolutions, working remotely. I built more than 12 API endpoints in Java and Spring Boot for stock, orders, suppliers and a chemical catalogue, and tuned the PostgreSQL queries behind them so they ran 20% faster on average.',
    link: { text: 'More on the internship', to: { page: 'experience', section: 'vibrant-biosolutions' } },
  },
  {
    heading: 'The research',
    line: 'violet',
    text: 'At IIIT Delhi’s Network Security Lab I rebuilt a testbed that runs Android apps on real phones and records what they do: 104,416 runs so far. No single signal is enough to spot malware, but system calls, network traffic and calls between apps together catch it with 96% accuracy.',
    link: { text: 'More on the research', to: { page: 'experience', section: 'nsl-iiitd' } },
  },
  {
    heading: 'The projects',
    line: 'red',
    text: 'Three carry most of the weight. TICKR is a trading platform that can crash and pick up where it left off. Deferra is a pay-later system whose books always balance. Verdis-Go is my own Redis-compatible store, at 84,700 reads a second. What links them is staying correct when things go wrong.',
    link: { text: 'Try them in the browser', to: { page: 'projects' } },
  },
  {
    heading: 'The numbers',
    line: 'orange',
    text: 'A LeetCode rating of 2003, which is the Knight tier, after 350+ problems. All India Rank 11,214 out of more than a million candidates in JEE Main 2023, which is the 99.05 percentile, then 11,800 in JEE Advanced.',
  },
];

/** Click it and it leaves. */
const LaunchableA350: React.FC = () => {
  const [flying, setFlying] = useState(false);
  return (
    <div className="overflow-hidden">
      <button
        type="button"
        aria-label="Airbus A350-1000. Cleared for takeoff?"
        onClick={() => {
          if (flying) return;
          setFlying(true);
          sounds.takeoff(1.7);
          foundEgg('gearUp');
          // Back on stand even when reduced motion skips the flight
          window.setTimeout(() => setFlying(false), 4200);
        }}
        className={`block w-full ${flying ? 'a350-fly' : ''}`}
      >
        <A350Drawing className="w-full" />
      </button>
    </div>
  );
};

export const AboutMe: React.FC<{ onNavigate: (route: RouteState) => void }> = ({ onNavigate }) => (
  <>
    <div className="line-home project-band overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-end gap-x-10 gap-y-8 px-4 pt-10 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-5 lg:pb-12">
          <h1 className="text-5xl font-black! sm:text-7xl">About me</h1>
          <div className="mt-5 space-y-3 text-lg leading-relaxed">
            <p>
              I’m Rounak, a computer science student at IIIT Delhi, graduating in 2027. I like the parts of software nobody sees
              until they break: ledgers, matching engines, storage and the queues between them.
            </p>
            <p>
              I also like aviation. It’s the same problem with higher stakes: many things happening at once, parts that will fail,
              and a system that has to stay right anyway.
            </p>
          </div>
          <a href={PROFILE.resumeUrl} target="_blank" rel="noreferrer" className="btn btn-primary mt-6">
            <FileText className="h-4 w-4" /> Open my resume
          </a>
        </div>
        <figure className="pb-10 lg:col-span-7 lg:pb-12">
          {/* Runs off the side of the page on wide screens, like a stand at the gate */}
          <div className="lg:-mr-[max(1.5rem,calc((100vw-72rem)/2))]">
            <LaunchableA350 />
            <div aria-hidden="true" className="h-1.5 bg-strong" />
            <div aria-hidden="true" className="stand-line mt-2 h-1" />
          </div>
          <figcaption className="mt-5 max-w-xl">
            <p className="text-2xl font-black">My favourite, the Airbus A350-1000</p>
            <p className="mt-1 leading-relaxed text-secondary">
              A35K on a flight plan. It’s the longest A350, with six wheels on each main leg and 97,000 pounds of thrust from each
              engine. Press it to launch it, or{' '}
              <RouteLink to={{ page: 'hangar', game: 'short-final' }} onNavigate={onNavigate} className="font-bold text-accent underline">
                land one yourself
              </RouteLink>
              .
            </p>
          </figcaption>
        </figure>
      </div>
    </div>

    <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <h2 className="text-3xl">My resume, in plain words</h2>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {RESUME.map((part) => (
          <div key={part.heading} className={`line-${part.line} tint flex flex-col rounded-[2rem] p-6 sm:p-8`}>
            <h3 className="text-3xl font-black! accent-text">{part.heading}</h3>
            <p className="mt-2 text-lg leading-relaxed">{part.text}</p>
            {part.link && (
              <RouteLink to={part.link.to} onNavigate={onNavigate} className="group mt-auto inline-flex items-center gap-1.5 self-start pt-4 font-bold hover:text-accent">
                {part.link.text} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </RouteLink>
            )}
          </div>
        ))}
      </div>
    </section>
  </>
);
