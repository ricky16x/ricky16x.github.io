import React from 'react';
import { Terminal, Command, Palette, FileText } from 'lucide-react';
import { PROFILE, THEMES, ThemeId } from '../data/portfolio';
import { RouteState } from '../lib/browser';

interface NavbarProps {
  route: RouteState;
  onNavigate: (route: RouteState) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  onOpenTerminal: () => void;
  onOpenPalette: () => void;
}

const NAV_PAGES: { label: string; route: RouteState; href: string }[] = [
  { label: 'Overview', route: { page: 'overview' }, href: '#/' },
  { label: 'Projects', route: { page: 'projects' }, href: '#/projects' },
  { label: 'Experience', route: { page: 'experience' }, href: '#/experience' },
  { label: 'Skills & Resume', route: { page: 'about' }, href: '#/about' },
];

export const Navbar: React.FC<NavbarProps> = ({
  route,
  onNavigate,
  theme,
  onThemeChange,
  onOpenTerminal,
  onOpenPalette,
}) => {
  const themeOrder: ThemeId[] = ['obsidian', 'midnight', 'aurora', 'light'];
  const nextTheme = themeOrder[(themeOrder.indexOf(theme) + 1) % themeOrder.length];

  const handleLinkClick = (e: React.MouseEvent, target: RouteState) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <header
      className="sticky top-0 z-40 border-b"
      style={{ backgroundColor: 'var(--bg-base)', borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <a
          href="#/"
          onClick={(e) => handleLinkClick(e, { page: 'overview' })}
          className="group flex items-center gap-2.5 font-mono text-sm font-semibold tracking-tight text-primary"
        >
          <span className="elevated-box flex h-7 w-7 items-center justify-center rounded-md border text-xs accent-text">
            &gt;_
          </span>
          <span>
            {PROFILE.handle}
            <span className="text-secondary">@iiitd</span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_PAGES.map((item) => {
            const active = route.page === item.route.page;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, item.route)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? 'elevated-box border text-primary'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onThemeChange(nextTheme)}
            title={`Theme: ${THEMES[theme].label} (click to switch to ${THEMES[nextTheme].label})`}
            aria-label={`Switch theme, current ${THEMES[theme].label}`}
            className="surface-card flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium text-primary transition hover:border-current"
          >
            <Palette className="h-3.5 w-3.5 accent-text" />
            <span>{THEMES[theme].label}</span>
          </button>

          <button
            type="button"
            onClick={onOpenPalette}
            className="surface-card flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-mono text-xs text-primary transition hover:border-current"
            title="Command Palette (Ctrl/Cmd + K)"
            aria-label="Open command palette"
          >
            <Command className="h-3.5 w-3.5 text-secondary" />
            <span className="hidden sm:inline">K</span>
          </button>

          <a
            href={PROFILE.resumeUrl}
            target="_blank"
            rel="noreferrer"
            className="surface-card flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium text-primary transition hover:border-current"
            title={`Open Resume PDF (${PROFILE.resumeUpdated})`}
            aria-label="Open Resume PDF"
          >
            <FileText className="h-3.5 w-3.5 accent-text" />
            <span className="hidden sm:inline">PDF</span>
          </a>

          <button
            type="button"
            onClick={onOpenTerminal}
            className="accent-bg btn-press btn-liquid flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition hover:opacity-90"
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Shell</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <nav
        className="flex gap-1 overflow-x-auto border-t px-4 py-2 md:hidden"
        style={{ borderColor: 'var(--border-subtle)' }}
        aria-label="Mobile navigation"
      >
        {NAV_PAGES.map((item) => {
          const active = route.page === item.route.page;
          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              onClick={(e) => handleLinkClick(e, item.route)}
              className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                active ? 'elevated-box border text-primary' : 'text-secondary hover:text-primary'
              }`}
            >
              {item.label}
            </a>
          );
        })}
      </nav>
    </header>
  );
};
