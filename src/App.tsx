import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, TriangleAlert } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { OverviewPage } from './components/OverviewPage';
import { ProjectsSection } from './components/ProjectsSection';
import { ExperienceSection } from './components/ExperienceSection';
import { SkillsAndAchievements } from './components/SkillsAndAchievements';
import { NotFoundPage } from './components/NotFoundPage';
import { ContactFooter } from './components/ContactFooter';
import { TerminalModal, TerminalRequest } from './components/TerminalModal';
import { CommandPalette } from './components/CommandPalette';
import { ScrollRail } from './components/ScrollRail';
import { LineColor, normalizeTheme, PROJECTS, ThemeId, THEMES } from './data/portfolio';
import {
  buildHashUrl,
  copyToClipboard,
  parseHashRoute,
  RouteState,
  safeGetStorage,
  safeSetStorage,
} from './lib/browser';

const THEME_STORAGE_KEY = 'ricky16x-portfolio-theme';

function getInitialTheme(): ThemeId {
  const saved = normalizeTheme(safeGetStorage(THEME_STORAGE_KEY));
  if (saved) return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
}

function getLineForRoute(route: RouteState): LineColor {
  if (route.page === 'projects') return PROJECTS.find((p) => p.id === route.projectId)?.line ?? 'blue';
  if (route.page === 'experience') return 'green';
  if (route.page === 'about') return 'orange';
  return 'home';
}

/** Identifies a screen. Filters are left out: changing one stays on the same screen. */
function getScreenKey(route: RouteState): string {
  if (route.page === 'projects') return `projects/${route.projectId ?? ''}`;
  return route.page === 'not-found' ? `not-found/${route.rawHash}` : route.page;
}

function getTitleForRoute(route: RouteState): string {
  if (route.page === 'projects') {
    if (route.projectId) {
      const proj = PROJECTS.find((p) => p.id === route.projectId);
      return proj ? `${proj.name} | Projects — Rounak Dey` : 'Projects — Rounak Dey';
    }
    return 'Projects & Labs — Rounak Dey';
  }
  if (route.page === 'experience') return 'Experience & Research — Rounak Dey';
  if (route.page === 'about') return 'Skills & Resume — Rounak Dey';
  if (route.page === 'not-found') return '404 Not Found — Rounak Dey';
  return 'Rounak Dey | Backend Engineer & Systems Builder';
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() => parseHashRoute(window.location.hash));
  const [theme, setTheme] = useState<ThemeId>(getInitialTheme);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalRequest, setTerminalRequest] = useState<TerminalRequest | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const mainRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const nonceRef = useRef(1);
  const screenKey = getScreenKey(route);
  const lastScreenRef = useRef(screenKey);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEMES[theme].base);
    safeSetStorage(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.title = getTitleForRoute(route);
  }, [route]);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // A new screen starts at the top and takes focus, unless a dialog is holding it.
  useEffect(() => {
    if (lastScreenRef.current === screenKey) return;
    lastScreenRef.current = screenKey;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (!document.activeElement?.closest('[role="dialog"]')) {
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [screenKey]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavigate = useCallback((nextRoute: RouteState) => {
    window.location.hash = buildHashUrl(nextRoute);
    setRoute(nextRoute);
  }, []);

  const handleOpenTerminal = useCallback((initialCmd?: string) => {
    setTerminalRequest({ cmd: initialCmd, nonce: nonceRef.current++ });
    setTerminalOpen(true);
  }, []);

  const handleCloseTerminal = useCallback(() => {
    setTerminalOpen(false);
  }, []);

  const handleCopy = useCallback(async (text: string, label: string): Promise<boolean> => {
    const ok = await copyToClipboard(text);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(
      ok
        ? { text: `${label} copied`, ok: true }
        : { text: `Couldn’t copy the ${label.toLowerCase()}. Select it and copy by hand.`, ok: false }
    );
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2400);
    return ok;
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
        className="btn btn-primary fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0"
      >
        Skip to content
      </a>

      <Navbar
        route={route}
        onNavigate={handleNavigate}
        theme={theme}
        onThemeChange={setTheme}
        onOpenTerminal={() => handleOpenTerminal()}
        onOpenPalette={() => setPaletteOpen(true)}
      />
      <ScrollRail routeKey={screenKey} line={getLineForRoute(route)} />

      <main ref={mainRef} id="main" tabIndex={-1} className="flex-1 outline-none">
        <div key={screenKey} className="animate-page-enter">
          {route.page === 'overview' && (
            <OverviewPage
              onNavigate={handleNavigate}
              onOpenTerminal={handleOpenTerminal}
              onCopy={handleCopy}
            />
          )}
          {route.page === 'projects' && (
            <ProjectsSection
              selectedProjectId={route.projectId}
              selectedCategory={route.category}
              onNavigate={handleNavigate}
              onOpenTerminal={handleOpenTerminal}
            />
          )}
          {route.page === 'experience' && <ExperienceSection />}
          {route.page === 'about' && <SkillsAndAchievements />}
          {route.page === 'not-found' && (
            <NotFoundPage rawHash={route.rawHash} onNavigate={handleNavigate} />
          )}
        </div>
      </main>

      <ContactFooter onCopy={handleCopy} />

      <TerminalModal
        open={terminalOpen}
        suppressEscape={paletteOpen}
        openRequest={terminalRequest}
        route={route}
        theme={theme}
        onClose={handleCloseTerminal}
        onNavigate={handleNavigate}
        onThemeChange={setTheme}
        onCopy={handleCopy}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={handleNavigate}
        onOpenTerminal={handleOpenTerminal}
        onThemeChange={setTheme}
        onCopy={handleCopy}
      />

      {showScrollTop && !terminalOpen && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          title="Back to top"
          className="btn btn-sm animate-pop-in fixed right-4 bottom-24 z-30 h-11 w-11 rounded-full! px-0! shadow-lg lg:bottom-6"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-6"
      >
        {toast && (
          <div className="animate-modal-in flex items-center gap-2.5 rounded-full bg-primary px-5 py-3 text-sm font-bold text-surface shadow-xl">
            {toast.ok ? <Check className="h-4 w-4" /> : <TriangleAlert className="h-4 w-4" />}
            {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
