import React, { startTransition, useEffect, useOptimistic, useRef, useState } from 'react';
import { Briefcase, Check, FileText, FolderGit2, GitPullRequest, Home, Palette, Search, Terminal, TowerControl, User } from 'lucide-react';
import { LineColor, PROFILE, THEMES, ThemeId } from '../data/portfolio';
import { RouteState } from '../lib/browser';
import { Logo } from './Logo';
import { RouteLink } from './RouteLink';

interface NavbarProps {
  route: RouteState;
  onNavigate: (route: RouteState) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  onOpenTerminal: () => void;
  onOpenPalette: () => void;
}

const NAV: { label: string; short: string; route: RouteState; line: LineColor; icon: typeof Home }[] = [
  { label: 'Home', short: 'Home', route: { page: 'overview' }, line: 'home', icon: Home },
  { label: 'Projects', short: 'Projects', route: { page: 'projects' }, line: 'blue', icon: FolderGit2 },
  { label: 'Open source', short: 'Source', route: { page: 'open-source' }, line: 'violet', icon: GitPullRequest },
  { label: 'Experience', short: 'Work', route: { page: 'experience' }, line: 'green', icon: Briefcase },
  { label: 'About', short: 'About', route: { page: 'about' }, line: 'orange', icon: User },
  { label: 'Hangar', short: 'Hangar', route: { page: 'hangar' }, line: 'yellow', icon: TowerControl },
];

const ThemePicker: React.FC<Pick<NavbarProps, 'theme' | 'onThemeChange'>> = ({ theme, onThemeChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-label={`Change theme, currently ${THEMES[theme].label}`}
        title="Change theme"
        onClick={() => setOpen((v) => !v)}
        className="btn btn-sm w-10 px-0!"
      >
        <Palette className="h-4.5 w-4.5" />
      </button>
      {open && (
        <div
          role="group"
          aria-label="Themes"
          className="surface-card animate-modal-in absolute top-12 right-0 z-50 w-64 rounded-2xl border-2 p-2 shadow-xl"
        >
          {Object.values(THEMES).map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={theme === t.id}
              onClick={() => onThemeChange(t.id)}
              className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-elevated"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-12 shrink-0 items-center justify-center gap-1 rounded-lg border-2 border-strong"
                style={{ background: t.base }}
              >
                {(['red', 'blue', 'green'] as const).map((c) => (
                  <span key={c} className={`line-${c} h-4 w-1.5 rounded-full bg-line`} />
                ))}
              </span>
              <span className="flex-1">
                <span className="block text-sm font-bold">{t.label}</span>
                <span className="block text-xs text-secondary">{t.description}</span>
              </span>
              {theme === t.id && <Check className="h-4 w-4 accent-text" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const Navbar: React.FC<NavbarProps> = ({
  route,
  onNavigate,
  theme,
  onThemeChange,
  onOpenTerminal,
  onOpenPalette,
}) => {
  // The marker sets off on the click itself, and the new page is built behind it
  const [page, setPage] = useOptimistic(route.page);
  const activeIdx = NAV.findIndex((item) => item.route.page === page);
  const go = (next: RouteState) =>
    startTransition(() => {
      setPage(next.page);
      onNavigate(next);
    });

  return (
    <>
      <header className="sticky top-0 z-50 bg-ground">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <RouteLink
            to={{ page: 'overview' }}
            onNavigate={go}
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight"
          >
            <Logo />
            <span>{PROFILE.handle}</span>
          </RouteLink>

          {/* Navigation as a route: the current page is the filled stop. */}
          <nav className="relative hidden h-full grid-cols-6 lg:grid" aria-label="Main">
            <span
              aria-hidden="true"
              className="absolute right-[8.333%] bottom-4 left-[8.333%] h-1 rounded-full bg-strong opacity-60"
            />
            {activeIdx >= 0 && (
              // Moved with a transform, so it stays smooth while the page changes
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-0 z-10 flex w-1/6 justify-center transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
                style={{ transform: `translateX(${activeIdx * 100}%)` }}
              >
                <span className={`line-${NAV[activeIdx].line} h-3 w-9 rounded-full border-2 border-ground bg-line transition-colors duration-300`} />
              </span>
            )}
            {NAV.map((item, idx) => (
              <RouteLink
                key={item.label}
                to={item.route}
                onNavigate={go}
                aria-current={idx === activeIdx ? 'page' : undefined}
                className={`line-${item.line} group relative flex w-24 flex-col whitespace-nowrap xl:w-28 items-center pt-4 text-[0.95rem] font-bold transition-colors ${
                  idx === activeIdx ? 'text-primary' : 'text-secondary hover:text-primary'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`stop absolute bottom-[0.6rem] transition-transform duration-300 ${idx === activeIdx ? 'scale-0' : 'group-hover:scale-125'}`}
                />
              </RouteLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenPalette}
              aria-label="Search the site"
              title="Search (Ctrl or ⌘ + K)"
              className="btn btn-sm w-10 px-0!"
            >
              <Search className="h-4.5 w-4.5" />
            </button>
            <ThemePicker theme={theme} onThemeChange={onThemeChange} />
            <button
              type="button"
              onClick={onOpenTerminal}
              aria-label="Open terminal"
              title="Open terminal"
              className="btn btn-sm w-10 px-0!"
            >
              <Terminal className="h-4.5 w-4.5" />
            </button>
            <a
              href={PROFILE.resumeUrl}
              target="_blank"
              rel="noreferrer"
              title={`Resume PDF, updated ${PROFILE.resumeUpdated}`}
              className="btn btn-sm btn-primary hidden sm:inline-flex"
            >
              <FileText className="h-4 w-4" />
              Resume
            </a>
          </div>
        </div>
      </header>

      <nav
        aria-label="Main"
        className="surface-card fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t-2 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV.map((item, idx) => {
          const active = idx === activeIdx;
          const Icon = item.icon;
          return (
            <RouteLink
              key={item.label}
              to={item.route}
              onNavigate={go}
              aria-current={active ? 'page' : undefined}
              className={`line-${item.line} flex flex-col items-center gap-0.5 py-2 text-xs font-bold ${
                active ? 'accent-text' : 'text-secondary'
              }`}
            >
              <span className={`rounded-full px-3 py-1 transition-colors ${active ? 'accent-bg' : ''}`}>
                <Icon className="h-5 w-5" />
              </span>
              {item.short}
            </RouteLink>
          );
        })}
      </nav>
    </>
  );
};
