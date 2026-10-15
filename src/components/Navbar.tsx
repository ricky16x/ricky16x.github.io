import React from 'react';
import { Terminal, Command, Palette, FileText } from 'lucide-react';
import { PROFILE, THEMES, ThemeId } from '../data/portfolio';
import { PageRoute } from './TerminalModal';

interface NavbarProps {
  route: PageRoute;
  onNavigate: (route: PageRoute) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  onOpenTerminal: () => void;
  onOpenPalette: () => void;
}

const NAV_PAGES: { label: string; route: PageRoute }[] = [
  { label: 'Overview', route: '/' },
  { label: 'Projects & Labs', route: '/projects' },
  { label: 'Experience', route: '/experience' },
  { label: 'Skills & Resume', route: '/about' },
];

export const Navbar: React.FC<NavbarProps> = ({
  route,
  onNavigate,
  theme,
  onThemeChange,
  onOpenTerminal,
  onOpenPalette,
}) => {
  const themeOrder: ThemeId[] = ['obsidian', 'midnight', 'aurora'];
  const nextTheme = themeOrder[(themeOrder.indexOf(theme) + 1) % themeOrder.length];

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/90 bg-[#09090b]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="group flex items-center gap-2.5 font-mono text-sm font-semibold tracking-tight text-zinc-100"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 text-xs transition-colors group-hover:border-zinc-500"
            style={{ color: 'var(--accent)' }}
          >
            &gt;_
          </span>
          <span>
            {PROFILE.handle}
            <span className="text-zinc-500">@iiitd</span>
          </span>
        </button>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_PAGES.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? 'bg-zinc-800/90 text-white'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onThemeChange(nextTheme)}
            title={`Theme: ${THEMES[theme].label}`}
            className="flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/80 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
          >
            <Palette className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            <span className="hidden sm:inline">{THEMES[theme].label.split(' ')[0]}</span>
          </button>

          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/80 px-2.5 py-1.5 font-mono text-xs text-zinc-300 transition hover:border-zinc-700 hover:text-white sm:flex"
            title="Command Palette (Ctrl/Cmd + K)"
          >
            <Command className="h-3.5 w-3.5 text-zinc-400" />
            <span>K</span>
          </button>

          <a
            href={PROFILE.resumeUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800 lg:flex"
          >
            <FileText className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            <span>PDF</span>
          </a>

          <button
            type="button"
            onClick={onOpenTerminal}
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs font-semibold text-zinc-950 transition hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Shell</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <div className="flex gap-1 overflow-x-auto border-t border-zinc-800/80 px-4 py-2 md:hidden">
        {NAV_PAGES.map((item) => {
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className={`shrink-0 rounded-md px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
