import React, { useState } from 'react';
import { ArrowRight, Check, Copy, RefreshCw, Terminal } from 'lucide-react';
import { ACHIEVEMENTS, EXPERIENCES, FORTUNE_QUOTES, getEmail, LineColor, PROFILE, PROJECTS } from '../data/portfolio';
import { GitHubIcon, LinkedInIcon } from './Icons';
import { LineMap } from './LineMap';
import { RouteLink } from './RouteLink';
import { SplitFlap } from './SplitFlap';
import { RouteState } from '../lib/browser';

interface OverviewPageProps {
  onNavigate: (route: RouteState) => void;
  onOpenTerminal: (cmd?: string) => void;
  onCopy: (text: string, label: string) => Promise<boolean>;
}

const [internship, research] = EXPERIENCES;
const [leetcode, paper, jeeMain] = ACHIEVEMENTS;
const verdis = PROJECTS.find((p) => p.id === 'verdis-go')!;

const BOARD: { flap: string; title: string; detail: string; line: LineColor; to: RouteState }[] = [
  {
    flap: verdis.metrics[0].value.replace(' req/s', ' RPS'),
    title: `${verdis.name} GET throughput`,
    detail: verdis.metrics[0].detail ?? '',
    line: verdis.line,
    to: { page: 'projects', projectId: verdis.id },
  },
  {
    flap: 'NDSS 27',
    title: `${paper.metric}, ${paper.badge.toLowerCase()}`,
    detail: research.org,
    line: research.line,
    to: { page: 'experience' },
  },
  {
    flap: `${internship.metrics[0].value} APIS`,
    title: internship.role,
    detail: `${internship.org}, ${internship.period}`,
    line: internship.line,
    to: { page: 'experience' },
  },
  { flap: leetcode.metric, title: 'LeetCode rating', detail: leetcode.badge, line: 'orange', to: { page: 'about' } },
  { flap: jeeMain.metric, title: jeeMain.title, detail: `Of ${jeeMain.badge.toLowerCase().replace('1m+', '1M+')}`, line: 'yellow', to: { page: 'about' } },
];

export const OverviewPage: React.FC<OverviewPageProps> = ({ onNavigate, onOpenTerminal, onCopy }) => {
  const [copied, setCopied] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);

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
            <RouteLink to={{ page: 'projects' }} onNavigate={onNavigate} className="btn btn-primary">
              See the projects <ArrowRight className="arrow h-4 w-4" />
            </RouteLink>
            <button type="button" onClick={copyEmail} className="btn">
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
          </div>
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
                className={`line-${row.line} group flex items-center gap-4 rounded-2xl px-2 py-3.5 transition-colors hover:bg-white/10 sm:gap-5 sm:px-4`}
              >
                <span className="text-lg sm:text-2xl">
                  <SplitFlap text={row.flap} length={8} delay={250 + i * 180} />
                </span>
                <span aria-hidden="true" className="rail hidden h-9 w-1.5 sm:block" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{row.title}</span>
                  <span className="block text-sm text-white/75">{row.detail}</span>
                </span>
                <ArrowRight className="hidden h-5 w-5 shrink-0 text-white/60 sm:block transition-transform group-hover:translate-x-1 group-hover:text-white" />
              </RouteLink>
            </li>
          ))}
        </ul>
      </section>

      <section className="surface-card mt-8 grid gap-6 rounded-3xl border-2 p-5 sm:p-7 md:grid-cols-2 md:items-center">
        <div>
          <h2 className="text-2xl">Prefer a command line?</h2>
          <p className="mt-1 text-secondary">The whole site works from a terminal. Try one of these.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {['neofetch', 'project tickr', 'sudo hire-me'].map((cmd) => (
              <button key={cmd} type="button" onClick={() => onOpenTerminal(cmd)} className="chip font-mono">
                <Terminal className="mr-2 h-3.5 w-3.5 accent-text" />
                {cmd}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <p key={quoteIdx} className="animate-line-in min-h-18 flex-1 text-lg leading-snug font-semibold text-balance">
            {FORTUNE_QUOTES[quoteIdx]}
          </p>
          <button
            type="button"
            onClick={() => setQuoteIdx((i) => (i + 1) % FORTUNE_QUOTES.length)}
            aria-label="Show another quote"
            title="Show another quote"
            className="btn btn-sm w-10 px-0!"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
