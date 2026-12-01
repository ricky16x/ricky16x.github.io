import React from 'react';
import { Terminal, Command, Palette, FileText } from 'lucide-react';
import { PROFILE, THEMES, ThemeId } from '../data/portfolio';

interface NavbarProps {
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  onOpenTerminal: () => void;
  onOpenPalette: () => void;
}

const NAV_LINKS = [
  { label: 'Projects', href: '#projects' },
  { label: 'Research', href: '#research' },
  { label: 'Skills', href: '#skills' },
  { label: 'Achievements', href: '#achievements' },
  { label: 'Contact', href: '#contact' },
];

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  onThemeChange,
  onOpenTerminal,
  onOpenPalette,
}) => {
  const themeOrder: ThemeId[] = ['obsidian', 'midnight', 'aurora'];
  const nextTheme = themeOrder[(themeOrder.indexOf(theme) + 1) % themeOrder.length];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#07090e]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <a
          href="#"
          className="group flex items-center gap-2.5 font-mono text-sm font-semibold tracking-tight text-slate-100"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/90 text-xs transition-colors group-hover:border-slate-500"
            style={{ color: 'var(--accent)' }}
          >
            &gt;_
          </span>
          <span>
            {PROFILE.handle}
            <span className="text-slate-500">@iiitd</span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-800/60 hover:text-slate-100"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onThemeChange(nextTheme)}
            title={`Theme: ${THEMES[theme].label} (click to switch)`}
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
          >
            <Palette className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            <span className="hidden sm:inline">{THEMES[theme].label.split(' ')[0]}</span>
          </button>

          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 font-mono text-xs text-slate-300 transition hover:border-slate-700 hover:text-white sm:flex"
            title="Open Command Palette (Ctrl/Cmd + K)"
          >
            <Command className="h-3.5 w-3.5 text-slate-400" />
            <span>K</span>
          </button>

          <a
            href={PROFILE.resumeUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-700 hover:bg-slate-800 lg:flex"
          >
            <FileText className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            <span>Resume</span>
          </a>

          <button
            type="button"
            onClick={onOpenTerminal}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold text-slate-950 transition hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Terminal</span>
          </button>
        </div>
      </div>
    </header>
  );
};
