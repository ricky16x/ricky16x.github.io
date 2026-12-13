import React from 'react';
import { Copy, FileText, Mail, Phone } from 'lucide-react';
import { GitHubIcon, LinkedInIcon } from './Icons';
import { getEmail, getPhone, getTelHref, LineColor, PROFILE } from '../data/portfolio';

const STRIPES: LineColor[] = ['red', 'orange', 'yellow', 'green', 'blue', 'violet', 'home'];

export const ContactFooter: React.FC<{ onCopy: (text: string, label: string) => void }> = ({ onCopy }) => (
  <footer className="surface-card mt-12 pb-20 lg:pb-0">
    {/* The routes run in together, then step down to the contact details */}
    <svg viewBox="0 0 1440 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="block h-20 w-full bg-ground sm:h-23">
      <path d="M0 48H861L905 92H0Z" fill="var(--bg-surface)" />
      {STRIPES.map((c, i) => {
        // Moving each bend along by its offset keeps the gaps even through the diagonal
        const y = 4 + i * 7;
        const x = 880 - i * 7 * Math.tan(Math.PI / 8);
        return <path key={c} d={`M0 ${y}H${x}L${x + 42} ${y + 42}H1440`} className={`line-${c}`} fill="none" stroke="var(--line)" strokeWidth="5" />;
      })}
    </svg>
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-2 lg:items-end">
        <div>
          <h2 className="text-4xl font-black! sm:text-5xl">Let’s build something resilient.</h2>
          <p className="mt-3 text-lg text-secondary">Email is the quickest way to reach me.</p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          <a href={`mailto:${getEmail()}`} className="btn btn-primary">
            <Mail className="h-4 w-4" /> {getEmail()}
          </a>
          <button type="button" onClick={() => onCopy(getEmail(), 'Email')} aria-label="Copy email address" title="Copy email address" className="btn px-3!">
            <Copy className="h-4 w-4" />
          </button>
          <a href={getTelHref()} className="btn">
            <Phone className="h-4 w-4" /> {getPhone()}
          </a>
        </div>
      </div>
      <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-subtle pt-5 pr-16 text-sm lg:pr-0 font-bold">
        <a href={PROFILE.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 py-1 hover:text-accent">
          <GitHubIcon /> github.com/ricky16x
        </a>
        <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 py-1 hover:text-accent">
          <LinkedInIcon /> linkedin.com/in/rickyxr
        </a>
        <a href={PROFILE.resumeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 py-1 hover:text-accent">
          <FileText className="h-4 w-4" /> Resume PDF
        </a>
      </div>
    </div>
  </footer>
);
