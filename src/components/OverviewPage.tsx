import React from 'react';
import {
  ArrowRight,
  Terminal,
  FileText,
  Mail,
  Phone,
  Copy,
  Check,
  Database,
  Server,
  FlaskConical,
  Award,
  Zap,
} from 'lucide-react';
import { PROFILE } from '../data/portfolio';
import { GitHubIcon, LinkedInIcon } from './Icons';
import { PageRoute } from './TerminalModal';

interface OverviewPageProps {
  onNavigate: (route: PageRoute) => void;
  onOpenTerminal: (cmd?: string) => void;
  onCopy: (text: string, label: string) => void;
}

const TICKER_ITEMS = [
  'TICKR • 12-Service Trading Engine • 15 Kafka Topics',
  'Deferra • 8-Service BNPL • 93.3 req/s • 0 Errors',
  'Verdis-Go • 79K GET req/s • 16-Way Sharded Locks',
  'Delhi-Exe • Playable Browser Game',
  'Vibrant Biosolutions • 12+ Spring Boot APIs • 20% SQL Speedup',
  'LeetCode 2003 (Knight) • 350+ Solved',
  'NDSS 2027 • A* Research Paper (Under Review)',
];

export const OverviewPage: React.FC<OverviewPageProps> = ({
  onNavigate,
  onOpenTerminal,
  onCopy,
}) => {
  const [copiedEmail, setCopiedEmail] = React.useState(false);

  const copyEmail = () => {
    onCopy(PROFILE.email, 'Email');
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  return (
    <div className="relative overflow-hidden">
      {/* Ambient Animated Background */}
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
      <div
        className="animate-float-orb pointer-events-none absolute -top-28 left-1/4 h-96 w-96 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--accent-soft) 0%, transparent 70%)' }}
      />
      <div
        className="animate-float-orb pointer-events-none absolute top-40 right-10 h-80 w-80 rounded-full blur-3xl"
        style={{
          animationDelay: '-5s',
          background: 'radial-gradient(circle, rgba(52, 211, 153, 0.12) 0%, transparent 70%)',
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
        {/* Main Intro */}
        <div className="max-w-3xl">
          <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-1.5 font-mono text-xs text-zinc-300 backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-dot" />
            <span>IIIT Delhi B.Tech CSE ’27</span>
            <span className="text-zinc-600">•</span>
            <span>Ex-SWE Intern @ Vibrant Biosolutions</span>
          </div>

          <h1 className="font-display animate-fade-up stagger-1 animate-gradient-text mt-5 text-5xl font-bold tracking-tight sm:text-6xl">
            {PROFILE.name}
          </h1>

          <p className="animate-fade-up stagger-2 mt-4 text-lg leading-relaxed text-zinc-200 sm:text-xl">
            {PROFILE.headline}
          </p>

          <p className="animate-fade-up stagger-2 mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
            {PROFILE.aboutParagraphs[1]}
          </p>

          <div className="animate-fade-up stagger-3 mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/projects')}
              className="accent-glow inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.99]"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Zap className="h-4 w-4" />
              <span>Explore Projects &amp; Labs</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenTerminal('neofetch')}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/90 px-4 py-2.5 font-mono text-sm text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800"
            >
              <Terminal className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <span>Launch Shell</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/about')}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            >
              <FileText className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <span>View Resume</span>
            </button>
          </div>

          {/* Contact Strip */}
          <div className="animate-fade-up stagger-4 mt-7 flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={copyEmail}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-mono text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            >
              <Mail className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              <span>{PROFILE.email}</span>
              {copiedEmail ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 text-zinc-500" />
              )}
            </button>

            <a
              href={`tel:${PROFILE.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-mono text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            >
              <Phone className="h-3.5 w-3.5 text-zinc-400" />
              <span>{PROFILE.phone}</span>
            </a>

            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            >
              <GitHubIcon className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>

            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            >
              <LinkedInIcon className="h-3.5 w-3.5" />
              <span>LinkedIn</span>
            </a>
          </div>
        </div>

        {/* Live Marquee Ticker */}
        <div className="animate-fade-up stagger-4 mt-10 overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-950/80 py-2.5 backdrop-blur">
          <div className="animate-marquee gap-8 px-4 font-mono text-xs text-zinc-300">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
              <span key={idx} className="inline-flex shrink-0 items-center gap-3">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Directory / Sub-page Cards */}
        <div className="mt-10 border-t border-zinc-800/80 pt-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-wider text-zinc-400">
              Interactive Pages — Click to explore
            </h2>
            <span className="font-mono text-xs text-zinc-500">Ctrl/Cmd + K for quick jump</span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <button
              type="button"
              onClick={() => onNavigate('/projects')}
              className="card-flashy group flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/45 p-5 text-left backdrop-blur"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                    <Database className="h-4 w-4" />
                    /projects
                  </span>
                  <ArrowRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-white" />
                </div>
                <h3 className="font-display mt-3 text-lg font-semibold text-white">
                  Projects &amp; Interactive Systems Labs
                </h3>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Explore the TICKR Matching Engine, Deferra ledger, Verdis-Go RESP simulator,
                  CipherChat AEAD inspector, and Delhi-Exe browser game.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px] text-zinc-300">
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 accent-text">
                  TICKR
                </span>
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">Deferra</span>
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">Verdis-Go</span>
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">CipherChat</span>
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-cyan-200">
                  Delhi-Exe
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/experience')}
              className="card-flashy group flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/45 p-5 text-left backdrop-blur"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                    <Server className="h-4 w-4" />
                    /experience
                  </span>
                  <ArrowRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-white" />
                </div>
                <h3 className="font-display mt-3 text-lg font-semibold text-white">
                  Internship &amp; Security Research
                </h3>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Backend engineering at Vibrant Biosolutions (Java/Spring Boot, 20% SQL speedup)
                  and Android malware research at IIIT Delhi (NDSS 2027 submission).
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px] text-zinc-400">
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">
                  Vibrant Biosolutions
                </span>
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">
                  NDSS 2027
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/about')}
              className="card-flashy group flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/45 p-5 text-left backdrop-blur"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                    <Award className="h-4 w-4" />
                    /about
                  </span>
                  <ArrowRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-white" />
                </div>
                <h3 className="font-display mt-3 text-lg font-semibold text-white">
                  Skills, Ratings &amp; Embedded Resume
                </h3>
                <p className="mt-1.5 text-sm text-zinc-400">
                  LeetCode 2003 (Knight), JEE Main Top 1%, JEE Advanced AIR 11,800, full technical
                  stack, and interactive PDF resume viewer.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px] text-zinc-400">
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">
                  LeetCode 2003
                </span>
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">
                  Resume PDF
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenTerminal('help')}
              className="card-flashy group flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/45 p-5 text-left backdrop-blur"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                    <FlaskConical className="h-4 w-4" />
                    /shell
                  </span>
                  <ArrowRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-white" />
                </div>
                <h3 className="font-display mt-3 text-lg font-semibold text-white">
                  Interactive Portfolio Terminal
                </h3>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Explore everything via CLI: <code className="text-zinc-200">neofetch</code>,{' '}
                  <code className="text-zinc-200">project tickr</code>,{' '}
                  <code className="text-zinc-200">cd projects</code>,{' '}
                  <code className="text-zinc-200">sudo hire-me</code>.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px] text-zinc-400">
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">
                  Tab Autocomplete
                </span>
                <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">
                  Minimize / Maximize
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
