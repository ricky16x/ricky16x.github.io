import React, { useEffect, useState } from 'react';
import {
  Terminal,
  ArrowDownRight,
  FileText,
  Mail,
  Phone,
  Check,
  Copy,
  Activity,
  Cpu,
  ShieldCheck,
} from 'lucide-react';
import { GitHubIcon, LinkedInIcon } from './Icons';
import { PROFILE } from '../data/portfolio';

interface HeroProps {
  onOpenTerminal: (initialCmd?: string) => void;
  onCopy: (text: string, label: string) => void;
}

const SPARKLINE_FRAMES = [
  [54, 62, 58, 71, 76, 74, 79, 77, 75, 79],
  [58, 66, 61, 74, 73, 78, 76, 79, 77, 78],
  [60, 64, 69, 72, 77, 75, 78, 76, 79, 77],
];

export const Hero: React.FC<HeroProps> = ({ onOpenTerminal, onCopy }) => {
  const [frameIdx, setFrameIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<'telemetry' | 'focus'>('telemetry');
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % SPARKLINE_FRAMES.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  const points = SPARKLINE_FRAMES[frameIdx];
  const svgPath = points
    .map((val, idx) => {
      const x = (idx / (points.length - 1)) * 280;
      const y = 64 - ((val - 45) / 40) * 52;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const handleCopyEmail = () => {
    onCopy(PROFILE.email, 'Email');
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  return (
    <section className="relative overflow-hidden border-b border-slate-800/70">
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--accent-soft) 0%, transparent 70%)' }}
      />

      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:items-center">
        {/* Left column */}
        <div className="lg:col-span-7">
          <div className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-slate-800 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-300">
            <span
              className="h-2 w-2 rounded-full animate-pulse-dot"
              style={{ backgroundColor: 'var(--secondary-accent)' }}
            />
            <span className="font-mono uppercase tracking-wider text-slate-400">
              {PROFILE.eyebrow}
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-200">IIIT Delhi ’27</span>
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {PROFILE.name}
          </h1>

          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-300 sm:text-xl">
            {PROFILE.headline}
          </p>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {PROFILE.summary}
          </p>

          {/* Action Buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenTerminal()}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-mono text-sm font-semibold text-slate-950 shadow-lg transition hover:brightness-110"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Terminal className="h-4 w-4" />
              <span>Open Terminal</span>
            </button>

            <a
              href="#projects"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/80 px-5 py-2.5 text-sm font-medium text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
            >
              <span>View Projects</span>
              <ArrowDownRight className="h-4 w-4 text-slate-400" />
            </a>

            <a
              href={PROFILE.resumeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              <FileText className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <span>Resume PDF</span>
            </a>
          </div>

          {/* Quick Contact Strip */}
          <div className="mt-8 flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 font-mono text-slate-300 transition hover:border-slate-600 hover:text-white"
              title="Copy email address"
            >
              <Mail className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              <span>{PROFILE.email}</span>
              {copiedEmail ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 text-slate-500" />
              )}
            </button>

            <a
              href={`tel:${PROFILE.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 font-mono text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              <span>{PROFILE.phone}</span>
            </a>

            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              <GitHubIcon className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>

            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              <LinkedInIcon className="h-3.5 w-3.5" />
              <span>LinkedIn</span>
            </a>
          </div>
        </div>

        {/* Right column: Interactive Systems Telemetry Console */}
        <div className="lg:col-span-5">
          <div className="accent-glow rounded-2xl border border-slate-800/90 bg-[#0b0f17]/95 p-5 backdrop-blur">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3.5">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Node Telemetry
                </span>
              </div>

              <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('telemetry')}
                  className={`rounded-md px-2.5 py-1 font-mono transition ${
                    activeTab === 'telemetry'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Benchmarks
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('focus')}
                  className={`rounded-md px-2.5 py-1 font-mono transition ${
                    activeTab === 'focus'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Profile
                </button>
              </div>
            </div>

            {activeTab === 'telemetry' ? (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3">
                    <div className="font-mono text-[11px] uppercase text-slate-400">
                      Verdis-Go GET
                    </div>
                    <div className="mt-1 font-display text-2xl font-bold text-white">
                      79K <span className="text-xs font-normal text-slate-400">req/s</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-emerald-400">
                      sub-ms p99 latency
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3">
                    <div className="font-mono text-[11px] uppercase text-slate-400">
                      Deferra BNPL
                    </div>
                    <div className="mt-1 font-display text-2xl font-bold text-white">
                      93.3 <span className="text-xs font-normal text-slate-400">req/s</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                      8 services • 0 errors
                    </div>
                  </div>
                </div>

                {/* Live Sparkline */}
                <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3.5">
                  <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-slate-400">
                    <span>RESP THROUGHPUT PROFILE (K req/s)</span>
                    <span style={{ color: 'var(--accent)' }}>LIVE</span>
                  </div>
                  <svg
                    viewBox="0 0 280 70"
                    className="h-16 w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <path
                      d={svgPath}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="transition-all duration-700"
                    />
                  </svg>
                </div>

                {/* Key Ratings & Research */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 px-3.5 py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">LeetCode</span>
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                        Knight
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">2003</div>
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 px-3.5 py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">NDSS 2027</span>
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                        A* Paper
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-white">Under Review</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3.5">
                  <div className="flex items-center gap-2 font-mono text-xs uppercase text-slate-400">
                    <Cpu className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    <span>Primary Focus</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{PROFILE.focus}</p>
                </div>

                <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3.5">
                  <div className="flex items-center gap-2 font-mono text-xs uppercase text-slate-400">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Current Status</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{PROFILE.status}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenTerminal('neofetch')}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 font-mono text-xs text-slate-300 transition hover:border-slate-600 hover:text-white"
                >
                  <span>$ neofetch</span>
                  <span style={{ color: 'var(--accent)' }}>Run in terminal →</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
