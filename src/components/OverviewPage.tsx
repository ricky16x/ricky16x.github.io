import React, { useState } from 'react';
import { ArrowRight, Check, Copy, FileText, Gamepad2, Terminal } from 'lucide-react';
import { ACHIEVEMENTS, EXPERIENCES, getEmail, LineColor, PROFILE, PROJECTS } from '../data/portfolio';
import { GAMES } from '../data/aviation';
import { GitHubIcon, LinkedInIcon } from './Icons';
import { EdgeRoute } from './EdgeRoute';
import { LiveWeather } from './LiveWeather';
import { LineMap } from './LineMap';
import { RouteLink } from './RouteLink';
import { Schematic } from './Schematic';
import { SplitFlap } from './SplitFlap';
import { RouteState } from '../lib/browser';

interface OverviewPageProps {
  onNavigate: (route: RouteState) => void;
  onOpenTerminal: (cmd?: string) => void;
  onCopy: (text: string, label: string) => Promise<boolean>;
}

const [internship, research] = EXPERIENCES;
const [leetcode, jeeMain] = ACHIEVEMENTS;
const verdis = PROJECTS.find((p) => p.id === 'verdis-go')!;
const deferra = PROJECTS.find((p) => p.id === 'deferra')!;

const BOARD: { flap: string; title: string; detail: string; line: LineColor; to: RouteState }[] = [
  {
    flap: verdis.metrics[0].value.replace(' req/s', '/S'),
    title: `${verdis.name} GET throughput`,
    detail: verdis.metrics[0].detail ?? '',
    line: verdis.line,
    to: { page: 'projects', projectId: verdis.id },
  },
  {
    flap: deferra.metrics[1].value,
    title: `${deferra.name} ${deferra.metrics[1].label}`,
    detail: deferra.metrics[1].detail ?? '',
    line: deferra.line,
    to: { page: 'projects', projectId: deferra.id },
  },
  {
    flap: `${internship.metrics[0].value} APIS`,
    title: internship.role,
    detail: `${internship.org}, ${internship.period}`,
    line: internship.line,
    to: { page: 'experience', section: internship.id },
  },
  {
    flap: research.metrics[0].value,
    title: 'Android apps run on real phones',
    detail: research.org,
    line: research.line,
    to: { page: 'experience', section: research.id },
  },
  { flap: leetcode.metric, title: 'LeetCode rating', detail: leetcode.badge, line: 'orange', to: { page: 'about' } },
  { flap: 'TOP 1%', title: jeeMain.title, detail: `${jeeMain.metric}, ${jeeMain.badge.toLowerCase()}`, line: 'yellow', to: { page: 'about' } },
];

export const OverviewPage: React.FC<OverviewPageProps> = ({ onNavigate, onOpenTerminal, onCopy }) => {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    if (!(await onCopy(getEmail(), 'Email'))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6 lg:pt-12">
      <div className="grid items-center gap-8 lg:grid-cols-[5fr_7fr] lg:gap-10">
        <div>
          <h1 className="text-6xl leading-[0.92] font-black! sm:text-7xl lg:text-[5.4rem]">{PROFILE.name}</h1>
          <p className="mt-5 text-xl leading-snug font-bold text-balance sm:text-2xl">
            I build backend systems that stay correct under load.
          </p>
          <p className="mt-3 max-w-prose leading-relaxed text-secondary">
            Trading engines, payment ledgers and storage, mostly in Go and Java. Computer science at IIIT Delhi, class of
            2027, and previously a software engineering intern at {internship.org}.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <RouteLink to={{ page: 'projects' }} onNavigate={onNavigate} className="btn btn-primary flex-1 whitespace-nowrap sm:flex-none">
              See the projects <ArrowRight className="arrow h-4 w-4" />
            </RouteLink>
            {/* The header has this from the sm breakpoint up */}
            <a href={PROFILE.resumeUrl} target="_blank" rel="noreferrer" className="btn flex-1 sm:hidden">
              <FileText className="h-4 w-4" /> Resume
            </a>
            <button type="button" onClick={copyEmail} className="btn flex-1 whitespace-nowrap sm:flex-none">
              {copied ? <Check className="h-4 w-4 text-good" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Email copied' : 'Copy my email'}
            </button>
          </div>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
            <a href={PROFILE.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 py-1 hover:text-accent">
              <GitHubIcon /> GitHub
            </a>
            <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 py-1 hover:text-accent">
              <LinkedInIcon /> LinkedIn
            </a>
            <RouteLink to={{ page: 'hangar' }} onNavigate={onNavigate} className="inline-flex items-center gap-2 py-1 hover:text-accent">
              <Gamepad2 className="h-4 w-4" /> Play a game
            </RouteLink>
          </div>
          <LiveWeather onNavigate={onNavigate} />
        </div>
        <LineMap onNavigate={onNavigate} />
      </div>

      <section className="mt-14">
        <h2 className="text-3xl">Highlights</h2>
        <ul className="board mt-5 divide-y divide-white/10 overflow-hidden rounded-3xl p-2 ring-2 ring-white/10 sm:p-3">
          {BOARD.map((row, i) => (
            <li key={row.title}>
              <RouteLink
                to={row.to}
                onNavigate={onNavigate}
                className={`line-${row.line} group flex items-center gap-4 rounded-2xl px-2 py-3.5 transition-colors hover:bg-white/10 sm:gap-6 sm:px-5 sm:py-4`}
              >
                <span className="text-lg sm:text-3xl lg:text-4xl">
                  <SplitFlap text={row.flap} length={8} delay={250 + i * 180} />
                </span>
                <span aria-hidden="true" className="rail hidden h-9 w-1.5 sm:block" />
                <span className="min-w-0 flex-1 items-baseline gap-6 lg:grid lg:grid-cols-2">
                  <span className="block font-bold lg:text-xl">{row.title}</span>
                  <span className="block text-sm text-white/75 lg:text-base">{row.detail}</span>
                </span>
                <ArrowRight className="hidden h-5 w-5 shrink-0 text-white/60 sm:block transition-transform group-hover:translate-x-1 group-hover:text-white" />
              </RouteLink>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 className="text-3xl">How the main projects work</h2>
          <RouteLink to={{ page: 'projects' }} onNavigate={onNavigate} className="group inline-flex items-center gap-1.5 py-1 font-bold hover:text-accent">
            All projects <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </RouteLink>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {PROJECTS.slice(0, 4).map((project) => (
            <RouteLink
              key={project.id}
              to={{ page: 'projects', projectId: project.id }}
              onNavigate={onNavigate}
              className={`line-${project.line} tint lift group flex flex-col rounded-[2rem] p-5 sm:p-7`}
            >
              <Schematic projectId={project.id} />
              <span className="mt-4 flex items-center justify-between gap-4">
                <span className="text-3xl font-black tracking-tight">{project.name}</span>
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </span>
              <span className="mt-1 font-bold accent-text">{project.tagline}</span>
            </RouteLink>
          ))}
        </div>
      </section>

      <section className="mt-16 grid gap-x-14 gap-y-3 lg:grid-cols-[1fr_2fr]">
        <h2 className="text-3xl">About me</h2>
        <div>
          <div className="space-y-3 text-lg leading-relaxed">
            <p>
              I’m a computer science student who likes the parts of software nobody sees until they break. I’ve shipped Java APIs
              as an intern, researched Android malware on real phones, and built a trading platform, a payments ledger and a
              data store to learn how each one fails.
            </p>
            <p>
              I also love aviation, and the Airbus A350-1000 most of all. Aircraft and backends have a lot in common: plenty
              happening at once, and no good moment to crash.
            </p>
          </div>
          <RouteLink to={{ page: 'about' }} onNavigate={onNavigate} className="btn mt-5">
            My resume, in plain words <ArrowRight className="arrow h-4 w-4" />
          </RouteLink>
        </div>
      </section>

      <EdgeRoute onOpenTerminal={onOpenTerminal} />

      <section className="mt-16">
        <h2 className="text-3xl">Waiting for a build?</h2>
        <p className="mt-1 text-secondary">Six short games where air traffic turns out to be a systems problem.</p>
        <ul className="mt-5 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((g) => (
            <li key={g.id}>
              <RouteLink
                to={{ page: 'hangar', game: g.id }}
                onNavigate={onNavigate}
                className="group flex h-full flex-col border-t border-strong py-4 transition-colors hover:border-accent hover:text-accent"
              >
                <span className="flex items-center justify-between gap-2 text-lg font-extrabold">
                  {g.name} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
                <span className="mt-0.5 text-sm leading-snug text-secondary">{g.tagline}</span>
              </RouteLink>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-3xl">Prefer a command line?</h2>
          <p className="mt-1 text-secondary">The whole site works from a terminal. Try one of these.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['neofetch', 'squawk 7600', 'sudo hire-me'].map((cmd) => (
            <button key={cmd} type="button" onClick={() => onOpenTerminal(cmd)} className="chip font-mono">
              <Terminal className="mr-2 h-3.5 w-3.5 accent-text" />
              {cmd}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
