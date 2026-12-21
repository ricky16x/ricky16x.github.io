import React, { useRef, useState } from 'react';
import { ArrowRight, Check, Copy, FileText, Gamepad2, Route, Terminal } from 'lucide-react';
import { ACHIEVEMENTS, EXPERIENCES, getEmail, LineColor, PROFILE, PROJECTS } from '../data/portfolio';
import { GAMES } from '../data/aviation';
import { RouteState } from '../lib/browser';
import { EdgeRoute } from './EdgeRoute';
import { GitHubIcon, LinkedInIcon } from './Icons';
import { RouteLink } from './RouteLink';

export interface OverviewPageProps {
  onNavigate: (route: RouteState) => void;
  onOpenTerminal: (cmd?: string) => void;
  onCopy: (text: string, label: string) => Promise<boolean>;
}

export const [internship, research] = EXPERIENCES;
const [leetcode, jeeMain] = ACHIEVEMENTS;
const verdis = PROJECTS.find((p) => p.id === 'verdis-go')!;
const deferra = PROJECTS.find((p) => p.id === 'deferra')!;

export const BOARD: { flap: string; title: string; detail: string; line: LineColor; to: RouteState }[] = [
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
export const OffDuty: React.FC<Pick<OverviewPageProps, 'onNavigate' | 'onOpenTerminal'>> = ({ onNavigate, onOpenTerminal }) => {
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

export const AboutMe: React.FC<Pick<OverviewPageProps, 'onNavigate'>> = ({ onNavigate }) => (
  <>
    <p className="leading-relaxed">
      I like the parts of software nobody sees until they break. I’ve shipped Java APIs, researched Android malware, and built systems to
      learn how they fail. Off the clock, it’s aviation: the A350-1000 most of all.
    </p>
    <RouteLink to={{ page: 'about' }} onNavigate={onNavigate} className="btn mt-4">
      My resume, in plain words <ArrowRight className="arrow h-4 w-4" />
    </RouteLink>
  </>
);

/** The two things a visitor most likely wants to do, then where else to find me. */
export const HeroActions: React.FC<Pick<OverviewPageProps, 'onNavigate' | 'onCopy'>> = ({ onNavigate, onCopy }) => {
  const [copied, setCopied] = useState(false);
  const copyEmail = async () => {
    if (!(await onCopy(getEmail(), 'Email'))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <RouteLink to={{ page: 'projects' }} onNavigate={onNavigate} className="btn btn-primary whitespace-nowrap">
          See the projects <ArrowRight className="arrow h-4 w-4" />
        </RouteLink>
        <button type="button" onClick={copyEmail} className="btn whitespace-nowrap">
          {copied ? <Check className="h-4 w-4 text-good" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Email copied' : 'Copy my email'}
        </button>
        {/* The header has this from the sm breakpoint up */}
        <a href={PROFILE.resumeUrl} target="_blank" rel="noreferrer" className="btn sm:hidden">
          <FileText className="h-4 w-4" /> Resume
        </a>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm font-bold">
        <a href={PROFILE.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 py-1 hover:underline">
          <GitHubIcon /> GitHub
        </a>
        <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 py-1 hover:underline">
          <LinkedInIcon /> LinkedIn
        </a>
        <RouteLink to={{ page: 'hangar' }} onNavigate={onNavigate} className="inline-flex items-center gap-2 py-1 hover:underline">
          <Gamepad2 className="h-4 w-4" /> Play a game
        </RouteLink>
      </div>
    </>
  );
};
