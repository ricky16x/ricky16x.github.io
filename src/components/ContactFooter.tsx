import React from 'react';
import { Mail, Phone, FileText, Command, Copy } from 'lucide-react';
import { GitHubIcon, LinkedInIcon } from './Icons';
import { TextScramble } from './TextScramble';
import { getEmail, getPhone, getTelHref, PROFILE } from '../data/portfolio';

interface ContactFooterProps {
  onOpenPalette: () => void;
  onCopy: (text: string, label: string) => void;
}

export const ContactFooter: React.FC<ContactFooterProps> = ({ onOpenPalette, onCopy }) => {
  const email = getEmail();
  const phone = getPhone();

  return (
    <footer className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="surface-card rounded-xl border p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                <TextScramble text="Let’s build something resilient." />
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-secondary sm:text-base">
                {PROFILE.status}. Reach out directly or open my resume.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onCopy(email, 'Email')}
                className="elevated-box inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 font-mono text-xs text-primary transition hover:border-current"
              >
                <Mail className="h-4 w-4 accent-text" />
                <span>{email}</span>
                <Copy className="h-3.5 w-3.5 text-secondary" />
              </button>

              <a
                href={getTelHref()}
                className="elevated-box inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 font-mono text-xs text-primary transition hover:border-current"
              >
                <Phone className="h-4 w-4 text-secondary" />
                <span>{phone}</span>
              </a>

              <a
                href={PROFILE.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="accent-bg btn-press btn-liquid inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition hover:opacity-90"
              >
                <FileText className="h-4 w-4" />
                <span>Resume ({PROFILE.resumeUpdated})</span>
              </a>
            </div>
          </div>

          <div
            className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-5 text-xs text-secondary"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-primary transition hover:underline"
              >
                <GitHubIcon className="h-4 w-4" />
                <span>github.com/ricky16x</span>
              </a>
              <a
                href={PROFILE.linkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-primary transition hover:underline"
              >
                <LinkedInIcon className="h-4 w-4" />
                <span>linkedin.com/in/rickyxr</span>
              </a>
            </div>

            <button
              type="button"
              onClick={onOpenPalette}
              className="inline-flex items-center gap-1.5 font-mono text-secondary transition hover:text-primary"
            >
              <Command className="h-3.5 w-3.5 accent-text" />
              <span>Open Command Palette</span>
              <span className="hidden sm:inline">(Ctrl/Cmd+K)</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
