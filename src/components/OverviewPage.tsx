import React, { useState } from 'react';
import {
  ArrowRight,
  Terminal,
  Mail,
  Phone,
  Copy,
  Check,
  Database,
  Server,
  Award,
  Pause,
  Play,
  RefreshCw,
  Layers,
} from 'lucide-react';
import {
  FORTUNE_QUOTES,
  getEmail,
  getPhone,
  getTelHref,
  getTickerItems,
  PROFILE,
  SKILL_GROUPS,
} from '../data/portfolio';
import { GitHubIcon, LinkedInIcon } from './Icons';
import { TextScramble } from './TextScramble';
import { RouteState } from '../lib/browser';

interface OverviewPageProps {
  onNavigate: (route: RouteState) => void;
  onOpenTerminal: (cmd?: string) => void;
  onCopy: (text: string, label: string) => Promise<boolean>;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  onNavigate,
  onOpenTerminal,
  onCopy,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);

  const email = getEmail();
  const phone = getPhone();
  const tickerItems = getTickerItems();

  const copyEmail = async () => {
    const ok = await onCopy(email, 'Email');
    if (ok) {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    }
  };

  const handleLinkClick = (e: React.MouseEvent, target: RouteState) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <div className="relative overflow-hidden">
      <div className="bg-grid-pattern pointer-events-none absolute inset-0" />

      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
        <div className="max-w-3xl">
          <div className="surface-card animate-fade-up inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-xs text-secondary">
            <span
              className="animate-pulse-dot h-2 w-2 rounded-full"
              style={{ backgroundColor: 'var(--secondary-accent)' }}
            />
            <span className="text-primary">{PROFILE.status}</span>
          </div>

          <h1 className="font-display animate-fade-up stagger-1 animate-gradient-text mt-5 text-4xl font-bold tracking-tight sm:text-6xl">
            <TextScramble text={PROFILE.name} triggerOnMount />
          </h1>

          <p className="animate-fade-up stagger-2 mt-4 text-lg leading-relaxed text-primary sm:text-xl">
            {PROFILE.headline}
          </p>

          <p className="animate-fade-up stagger-2 mt-3 text-sm leading-relaxed text-secondary sm:text-base">
            {PROFILE.aboutParagraphs[1]}
          </p>

          {/* One clear primary CTA + secondary shell trigger */}
          <div className="animate-fade-up stagger-3 mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#/projects"
              onClick={(e) => handleLinkClick(e, { page: 'projects' })}
              className="accent-bg btn-press btn-liquid inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition hover:opacity-90"
            >
              <span>Explore Projects &amp; Labs</span>
              <ArrowRight className="h-4 w-4" />
            </a>

            <button
              type="button"
              onClick={() => onOpenTerminal('neofetch')}
              className="surface-card inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 font-mono text-sm text-primary transition hover:border-current"
            >
              <Terminal className="h-4 w-4 accent-text" />
              <span>Open Shell</span>
            </button>
          </div>

          {/* Contact Strip */}
          <div className="animate-fade-up stagger-3 mt-7 flex flex-wrap items-center gap-2 text-xs">
            <a
              href={`mailto:${email}`}
              className="surface-card inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-primary transition hover:border-current"
            >
              <Mail className="h-3.5 w-3.5 accent-text" />
              <span>{email}</span>
            </a>

            <button
              type="button"
              onClick={copyEmail}
              aria-label="Copy email address"
              className="surface-card inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-mono text-secondary transition hover:text-primary"
            >
              {copiedEmail ? (
                <Check className="h-3.5 w-3.5 secondary-accent-text" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
            </button>

            <a
              href={getTelHref()}
              className="surface-card inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-primary transition hover:border-current"
            >
              <Phone className="h-3.5 w-3.5 text-secondary" />
              <span>{phone}</span>
            </a>

            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="surface-card inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium text-primary transition hover:border-current"
            >
              <GitHubIcon className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>

            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noreferrer"
              className="surface-card inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium text-primary transition hover:border-current"
            >
              <LinkedInIcon className="h-3.5 w-3.5" />
              <span>LinkedIn</span>
            </a>
          </div>
        </div>

        {/* Accessible Marquee Ticker */}
        <div className="surface-card mt-10 flex items-center overflow-hidden rounded-lg border py-2">
          <button
            type="button"
            onClick={() => setTickerPaused((p) => !p)}
            aria-label={tickerPaused ? 'Play highlights ticker' : 'Pause highlights ticker'}
            className="elevated-box z-10 ml-2 flex shrink-0 items-center justify-center rounded border p-1.5 text-secondary transition hover:border-current hover:text-primary"
          >
            {tickerPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>
          <div className="flex-1 ticker-viewport">
            <div className={`animate-marquee gap-8 px-4 font-mono text-xs text-primary ${tickerPaused ? 'paused' : ''}`}>
              <div className="flex shrink-0 items-center gap-8">
                {tickerItems.map((item, idx) => (
                  <span key={idx} className="inline-flex shrink-0 items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                    <span>{item}</span>
                  </span>
                ))}
              </div>
              <div className="ticker-dup flex shrink-0 items-center gap-8" aria-hidden="true">
                {tickerItems.map((item, idx) => (
                  <span key={`dup-${idx}`} className="inline-flex shrink-0 items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Quick CLI & Proverb Strip */}
        <div className="surface-card mt-6 flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            <span className="text-secondary">Quick shell:</span>
            {['neofetch', 'project tickr', 'sudo hire-me'].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => onOpenTerminal(cmd)}
                className="elevated-box btn-press rounded border px-2 py-1 text-primary hover:border-current"
              >
                $ {cmd}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-secondary">
            <span key={quoteIdx} className="animate-line-in italic">
              {FORTUNE_QUOTES[quoteIdx]}
            </span>
            <button
              type="button"
              onClick={() => setQuoteIdx((i) => (i + 1) % FORTUNE_QUOTES.length)}
              aria-label="Next engineering proverb"
              title="Next engineering proverb"
              className="elevated-box btn-press shrink-0 rounded border p-1.5 text-secondary hover:border-current hover:text-primary"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Directory Cards (3 focused destinations — zero redundancy with Shell CTA) */}
        <div className="mt-10 border-t pt-8" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="font-mono text-xs uppercase tracking-wider text-secondary">
            Sections
          </h2>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <a
              href="#/projects"
              onClick={(e) => handleLinkClick(e, { page: 'projects' })}
              className="surface-card card-interactive group flex flex-col justify-between rounded-xl border p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                    <Database className="h-4 w-4" />
                    /projects
                  </span>
                  <ArrowRight className="h-4 w-4 text-secondary transition group-hover:translate-x-0.5 group-hover:text-primary" />
                </div>
                <h3 className="font-display mt-3 text-lg font-semibold text-primary">
                  Projects &amp; Simulations
                </h3>
                <p className="mt-1.5 text-sm text-secondary">
                  TICKR matching engine, Deferra integer-paise ledger, Verdis-Go RESP shard router,
                  and WebCrypto CipherChat inspector.
                </p>
              </div>
            </a>

            <a
              href="#/experience"
              onClick={(e) => handleLinkClick(e, { page: 'experience' })}
              className="surface-card card-interactive group flex flex-col justify-between rounded-xl border p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                    <Server className="h-4 w-4" />
                    /experience
                  </span>
                  <ArrowRight className="h-4 w-4 text-secondary transition group-hover:translate-x-0.5 group-hover:text-primary" />
                </div>
                <h3 className="font-display mt-3 text-lg font-semibold text-primary">
                  Experience &amp; Research
                </h3>
                <p className="mt-1.5 text-sm text-secondary">
                  Vibrant Biosolutions SWE internship and Network Security Lab Android malware
                  research (NDSS 2027 submission).
                </p>
              </div>
            </a>

            <a
              href="#/about"
              onClick={(e) => handleLinkClick(e, { page: 'about' })}
              className="surface-card card-interactive group flex flex-col justify-between rounded-xl border p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono text-xs accent-text">
                    <Award className="h-4 w-4" />
                    /about
                  </span>
                  <ArrowRight className="h-4 w-4 text-secondary transition group-hover:translate-x-0.5 group-hover:text-primary" />
                </div>
                <h3 className="font-display mt-3 text-lg font-semibold text-primary">
                  Skills, Ratings &amp; Resume
                </h3>
                <p className="mt-1.5 text-sm text-secondary">
                  Technical stack, LeetCode 2003 (Knight), JEE rankings, and on-demand PDF resume
                  viewer (updated {PROFILE.resumeUpdated}).
                </p>
              </div>
            </a>
          </div>
        </div>

        {/* Technical Skills Section */}
        <div className="mt-12 border-t pt-8" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-primary">
                <TextScramble text="Technical Skills" />
              </h2>
              <p className="mt-1 text-sm text-secondary">
                Core languages, backend frameworks, databases, and infrastructure tools.
              </p>
            </div>
            <a
              href="#/about"
              onClick={(e) => handleLinkClick(e, { page: 'about' })}
              className="inline-flex items-center gap-1.5 font-mono text-xs accent-text hover:underline"
            >
              <span>Ratings &amp; Resume</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SKILL_GROUPS.map((group, idx) => (
              <div
                key={group.category}
                className={`surface-card card-interactive animate-pop-in stagger-${(idx % 6) + 1} rounded-xl border p-4`}
              >
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider accent-text">
                  <Layers className="h-3.5 w-3.5" />
                  <span>{group.category}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="elevated-box rounded border px-2 py-1 font-mono text-xs text-primary"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
