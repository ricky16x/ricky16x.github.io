import React, { useRef, useState } from 'react';
import { ArrowRight, Check, Copy, Crop, FileText, Gamepad2, Route, Terminal } from 'lucide-react';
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
const fourBySix = PROJECTS.find((p) => p.id === 'four-by-six')!;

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

type Tab = 'games' | 'route' | 'terminal';

const TABS: { id: Tab; label: string; Icon: typeof Gamepad2 }[] = [
  { id: 'games', label: 'Games', Icon: Gamepad2 },
  { id: 'route', label: 'How this page reached you', Icon: Route },
  { id: 'terminal', label: 'Terminal', Icon: Terminal },
];

/** The extras, one at a time, so they don't crowd out the work above. */
const OffDuty: React.FC<Pick<OverviewPageProps, 'onNavigate' | 'onOpenTerminal'>> = ({ onNavigate, onOpenTerminal }) => {
  const [tab, setTab] = useState<Tab>('games');
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  // Arrow keys move between tabs, as in any tab list
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length;
    setTab(TABS[next].id);
    tabs.current[next]?.focus();
  };

  return (
    <section className="mt-16">
      <h2 className="text-3xl">Off duty</h2>
      <div role="tablist" aria-label="Extras" onKeyDown={onKeyDown} className="mt-5 flex flex-wrap gap-2">
        {TABS.map(({ id, label, Icon }, i) => (
          <button
            key={id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`off-duty-${id}`}
            aria-selected={tab === id}
            aria-controls="off-duty-panel"
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            className="chip gap-2"
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      <div id="off-duty-panel" role="tabpanel" aria-labelledby={`off-duty-${tab}`} className="mt-5 min-h-48">
        {tab === 'games' && (
          <>
            <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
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
          </>
        )}
        {tab === 'route' && <EdgeRoute onOpenTerminal={onOpenTerminal} />}
        {tab === 'terminal' && (
          <>
            <p className="text-secondary">The whole site works from a terminal.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {['neofetch', 'squawk 7600', 'ping', 'whois 1.1.1.1', 'sudo hire-me'].map((cmd) => (
                <button key={cmd} type="button" onClick={() => onOpenTerminal(cmd)} className="chip font-mono">
                  <Terminal className="mr-2 h-3.5 w-3.5 accent-text" />
                  {cmd}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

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
            Mostly Go and Java. IIIT Delhi, class of 2027. Previously an intern at {internship.org}.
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
            <a href={fourBySix.demo} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 py-1 hover:text-accent">
              <Crop className="h-4 w-4" /> Crop a portrait
            </a>
          </div>
          <LiveWeather onNavigate={onNavigate} />
        </div>
        <LineMap onNavigate={onNavigate} />
      </div>

      <section className="mt-14">
        <h2 className="text-3xl">Highlights</h2>
        <ul className="board mt-5 grid gap-px overflow-hidden rounded-3xl bg-white/10 ring-2 ring-white/10 sm:grid-cols-2 lg:grid-cols-3">
          {BOARD.map((row, i) => (
            <li key={row.title} className="board">
              <RouteLink
                to={row.to}
                onNavigate={onNavigate}
                className={`line-${row.line} group flex h-full flex-col gap-2 px-5 py-4 transition-colors hover:bg-white/10`}
              >
                <span className="text-xl sm:text-2xl">
                  <SplitFlap text={row.flap} length={8} delay={250 + i * 180} />
                </span>
                <span className="flex items-start gap-3">
                  <span aria-hidden="true" className="rail mt-1 h-8 w-1 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug">{row.title}</span>
                    <span className="block text-sm text-white/70">{row.detail}</span>
                  </span>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-white/50 transition-transform group-hover:translate-x-1 group-hover:text-white" />
                </span>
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
          <p className="text-lg leading-relaxed">
            I like the parts of software nobody sees until they break. I’ve shipped Java APIs, researched Android malware, and
            built systems to learn how they fail. Off the clock, it’s aviation: the A350-1000 most of all.
          </p>
          <RouteLink to={{ page: 'about' }} onNavigate={onNavigate} className="btn mt-5">
            My resume, in plain words <ArrowRight className="arrow h-4 w-4" />
          </RouteLink>
        </div>
      </section>

      <OffDuty onNavigate={onNavigate} onOpenTerminal={onOpenTerminal} />
    </div>
  );
};
