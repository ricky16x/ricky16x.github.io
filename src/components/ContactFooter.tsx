import React from 'react';
import { Mail, Phone, FileText, Terminal, Copy } from 'lucide-react';
import { GitHubIcon, LinkedInIcon } from './Icons';
import { PROFILE } from '../data/portfolio';

interface ContactFooterProps {
  onOpenTerminal: () => void;
  onCopy: (text: string, label: string) => void;
}

export const ContactFooter: React.FC<ContactFooterProps> = ({ onOpenTerminal, onCopy }) => {
  return (
    <footer id="contact" className="border-t border-slate-800/80 bg-[#07090e]">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b0f17] p-8 sm:p-10">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="font-mono text-xs font-semibold uppercase tracking-widest accent-text">
                // Contact
              </div>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-white">
                Let’s build something resilient.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
                Open to backend engineering, distributed systems, and infrastructure roles. Reach
                out directly or inspect my resume.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onCopy(PROFILE.email, 'Email')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 font-mono text-xs text-slate-200 transition hover:border-slate-500 hover:text-white"
              >
                <Mail className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <span>{PROFILE.email}</span>
                <Copy className="h-3.5 w-3.5 text-slate-500" />
              </button>

              <a
                href={`tel:${PROFILE.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 font-mono text-xs text-slate-300 transition hover:border-slate-600 hover:text-white"
              >
                <Phone className="h-4 w-4 text-slate-400" />
                <span>{PROFILE.phone}</span>
              </a>

              <a
                href={PROFILE.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:brightness-110"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <FileText className="h-4 w-4" />
                <span>Download Resume</span>
              </a>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-white"
              >
                <GitHubIcon className="h-4 w-4" />
                <span>github.com/ricky16x</span>
              </a>
              <a
                href={PROFILE.linkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-white"
              >
                <LinkedInIcon className="h-4 w-4" />
                <span>linkedin.com/in/rickyxr</span>
              </a>
            </div>

            <button
              type="button"
              onClick={onOpenTerminal}
              className="inline-flex items-center gap-1.5 font-mono text-slate-400 transition hover:text-white"
            >
              <Terminal className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              <span>Press Ctrl/Cmd+K or launch terminal</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
