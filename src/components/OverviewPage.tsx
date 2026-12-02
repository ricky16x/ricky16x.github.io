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
} from 'lucide-react';
import { PROFILE } from '../data/portfolio';
import { GitHubIcon, LinkedInIcon } from './Icons';
import { PageRoute } from './TerminalModal';

interface OverviewPageProps {
  onNavigate: (route: PageRoute) => void;
  onOpenTerminal: (cmd?: string) => void;
  onCopy: (text: string, label: string) => void;
}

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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
      {/* Main Intro */}
      <div className="max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-1 font-mono text-xs text-zinc-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>IIIT Delhi B.Tech CSE ’27</span>
          <span className="text-zinc-600">|</span>
          <span>Ex-SWE Intern @ Vibrant Biosolutions</span>
        </div>

        <h1 className="font-display mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          {PROFILE.name}
        </h1>

        <p className="mt-4 text-lg leading-relaxed text-zinc-300 sm:text-xl">
          {PROFILE.headline}
        </p>

        <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
          {PROFILE.aboutParagraphs[1]}
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/projects')}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:brightness-110"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <span>Explore Projects &amp; Labs</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onOpenTerminal('neofetch')}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 font-mono text-sm text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800"
          >
            <Terminal className="h-4 w-4" style={{ color: 'var(--accent)' }} />
            <span>Launch Shell</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/about')}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
          >
            <FileText className="h-4 w-4" style={{ color: 'var(--accent)' }} />
            <span>View Resume</span>
          </button>
        </div>

        {/* Contact Strip */}
        <div className="mt-7 flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={copyEmail}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-mono text-zinc-300 transition hover:border-zinc-600 hover:text-white"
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
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-mono text-zinc-300 transition hover:border-zinc-600 hover:text-white"
          >
            <Phone className="h-3.5 w-3.5 text-zinc-400" />
            <span>{PROFILE.phone}</span>
          </a>

          <a
            href={PROFILE.github}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
          >
            <GitHubIcon className="h-3.5 w-3.5" />
            <span>GitHub</span>
          </a>

          <a
            href={PROFILE.linkedin}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
          >
            <LinkedInIcon className="h-3.5 w-3.5" />
            <span>LinkedIn</span>
          </a>
        </div>
      </div>

      {/* Directory / Sub-page Cards */}
      <div className="mt-14 border-t border-zinc-800/90 pt-10">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-wider text-zinc-400">
            Directory — Jump to any section
          </h2>
          <span className="font-mono text-xs text-zinc-500">Ctrl/Cmd + K for quick jump</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => onNavigate('/projects')}
            className="group flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 text-left transition hover:border-zinc-600 hover:bg-zinc-900/80"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                  <Database className="h-4 w-4" />
                  /projects
                </span>
                <ArrowRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
              </div>
              <h3 className="font-display mt-3 text-lg font-semibold text-white">
                Projects &amp; Interactive Systems Labs
              </h3>
              <p className="mt-1.5 text-sm text-zinc-400">
                Try the live Verdis-Go RESP &amp; 16-shard simulator, Deferra BNPL double-entry
                ledger simulator, and CipherChat AEAD frame inspector.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px] text-zinc-400">
              <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">Deferra</span>
              <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">Verdis-Go</span>
              <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">CipherChat</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/experience')}
            className="group flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 text-left transition hover:border-zinc-600 hover:bg-zinc-900/80"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                  <Server className="h-4 w-4" />
                  /experience
                </span>
                <ArrowRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
              </div>
              <h3 className="font-display mt-3 text-lg font-semibold text-white">
                Internship &amp; Security Research
              </h3>
              <p className="mt-1.5 text-sm text-zinc-400">
                Backend engineering at Vibrant Biosolutions (Java/Spring Boot, 20% SQL speedup) and
                Android malware research at IIIT Delhi (NDSS 2027 submission).
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px] text-zinc-400">
              <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">Vibrant Biosolutions</span>
              <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">NDSS 2027</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/about')}
            className="group flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 text-left transition hover:border-zinc-600 hover:bg-zinc-900/80"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                  <Award className="h-4 w-4" />
                  /about
                </span>
                <ArrowRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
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
              <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">LeetCode 2003</span>
              <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">Resume PDF</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenTerminal('help')}
            className="group flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 text-left transition hover:border-zinc-600 hover:bg-zinc-900/80"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                  <FlaskConical className="h-4 w-4" />
                  /shell
                </span>
                <ArrowRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
              </div>
              <h3 className="font-display mt-3 text-lg font-semibold text-white">
                Interactive Portfolio Terminal
              </h3>
              <p className="mt-1.5 text-sm text-zinc-400">
                Explore everything via CLI commands: <code className="text-zinc-200">neofetch</code>,{' '}
                <code className="text-zinc-200">project deferra</code>,{' '}
                <code className="text-zinc-200">cd projects</code>,{' '}
                <code className="text-zinc-200">sudo hire-me</code>.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px] text-zinc-400">
              <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">Tab Autocomplete</span>
              <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5">Minimize / Maximize</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
