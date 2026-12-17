import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, TriangleAlert } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { OverviewPage } from './components/OverviewPage';
import { ProjectsSection } from './components/ProjectsSection';
import { OpenSourcePage } from './components/OpenSourcePage';
import { ExperienceSection } from './components/ExperienceSection';
import { SkillsAndAchievements } from './components/SkillsAndAchievements';
import { NotFoundPage } from './components/NotFoundPage';
import { ContactFooter } from './components/ContactFooter';
import type { TerminalRequest } from './components/TerminalModal';
import { Captain } from './components/Captain';
import { Sky } from './components/Sky';
import { ScrollRail } from './components/ScrollRail';
import { DEFAULT_THEME, isThemeId, LineColor, PROJECTS, ThemeId, THEMES } from './data/portfolio';
import {
  buildUrl,
  copyToClipboard,
  routeFromLocation,
  RouteState,
  safeGetStorage,
  safeSetStorage,
} from './lib/browser';
import { describePage } from './lib/pages';
import { useEasterEggs } from './lib/useEasterEggs';

// Loaded when first opened, so the first visit doesn't pay for them
const Hangar = lazy(() => import('./components/Hangar').then((m) => ({ default: m.Hangar })));
const TerminalModal = lazy(() => import('./components/TerminalModal').then((m) => ({ default: m.TerminalModal })));
const CommandPalette = lazy(() => import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette })));

// The old site stored a theme on every visit, chosen or not. This key only ever
// holds a deliberate choice, so everyone else gets the default.
const THEME_STORAGE_KEY = 'ricky16x-theme-choice';

function getInitialTheme(): ThemeId {
  const saved = safeGetStorage(THEME_STORAGE_KEY);
  return isThemeId(saved) ? saved : DEFAULT_THEME;
}

function getLineForRoute(route: RouteState): LineColor {
  if (route.page === 'projects') return PROJECTS.find((p) => p.id === route.projectId)?.line ?? 'blue';
  if (route.page === 'open-source') return 'violet';
  if (route.page === 'experience') return 'green';
  if (route.page === 'about') return 'orange';
  if (route.page === 'hangar') return 'yellow';
  return 'home';
}

/** Identifies a screen. Filters and games are left out: changing one stays on the same screen. */
function getScreenKey(route: RouteState): string {
  if (route.page === 'projects') return `projects/${route.projectId ?? ''}`;
  return route.page === 'not-found' ? `not-found/${route.path}` : route.page;
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() => routeFromLocation(window.location));
  const [theme, setTheme] = useState<ThemeId>(getInitialTheme);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalRequest, setTerminalRequest] = useState<TerminalRequest | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteUsed, setPaletteUsed] = useState(false);
  if (paletteOpen && !paletteUsed) setPaletteUsed(true);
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
  }, [theme]);

  useEffect(() => {
    document.title = describePage(route).title;
  }, [route]);

  useEffect(() => {
    const sync = () => {
      const next = routeFromLocation(window.location);
      // Old "#/projects" links move to the real address
      if (window.location.hash && next.page !== 'not-found') window.history.replaceState(null, '', buildUrl(next));
      setRoute(next);
    };
    sync();
    // Also fires when only the hash changes
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  // A new screen starts at the top, or at the section asked for, and takes focus, unless a dialog is holding it.
  useEffect(() => {
    const section = route.page === 'experience' && route.section ? document.getElementById(route.section) : null;
    const sameScreen = lastScreenRef.current === screenKey;
    lastScreenRef.current = screenKey;
    if (section) section.scrollIntoView({ behavior: 'instant', block: 'start' });
    if (sameScreen) return;
    if (!section) window.scrollTo({ top: 0, behavior: 'instant' });
    if (!document.activeElement?.closest('[role="dialog"]')) {
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [screenKey, route]);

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

  const handleThemeChange = useCallback((next: ThemeId) => {
    setTheme(next);
    safeSetStorage(THEME_STORAGE_KEY, next);
  }, []);

  const handleNavigate = useCallback((nextRoute: RouteState) => {
    const url = buildUrl(nextRoute);
    if (url !== window.location.pathname + window.location.search + window.location.hash) window.history.pushState(null, '', url);
    setRoute(nextRoute);
  }, []);

  const handleOpenTerminal = useCallback((initialCmd?: string) => {
    setTerminalRequest({ cmd: initialCmd, nonce: nonceRef.current++ });
    setTerminalOpen(true);
  }, []);

  const handleCloseTerminal = useCallback(() => {
    setTerminalOpen(false);
  }, []);

  const showToast = useCallback((text: string, ok = true, ms = 2400) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ text, ok });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, ms);
  }, []);

  const say = useCallback((text: string) => showToast(text, true, 3800), [showToast]);
  useEasterEggs(say);

  const handleCopy = useCallback(
    async (text: string, label: string): Promise<boolean> => {
      const ok = await copyToClipboard(text);
      showToast(ok ? `${label} copied` : `Couldn’t copy the ${label.toLowerCase()}. Select it and copy by hand.`, ok);
      return ok;
    },
    [showToast]
  );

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

      {route.page === 'overview' && <Sky />}
      <Navbar
        route={route}
        onNavigate={handleNavigate}
        theme={theme}
        onThemeChange={handleThemeChange}
        onOpenTerminal={() => handleOpenTerminal()}
        onOpenPalette={() => setPaletteOpen(true)}
      />
      <ScrollRail line={getLineForRoute(route)} />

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
          {route.page === 'open-source' && <OpenSourcePage />}
          {route.page === 'experience' && <ExperienceSection />}
          {route.page === 'about' && <SkillsAndAchievements onNavigate={handleNavigate} />}
          {route.page === 'hangar' && (
            <Suspense fallback={<div className="min-h-screen" />}>
              <Hangar game={route.game} live={route.live} onNavigate={handleNavigate} />
            </Suspense>
          )}
          {route.page === 'not-found' && (
            <NotFoundPage path={route.path} onNavigate={handleNavigate} />
          )}
        </div>
      </main>

      <ContactFooter onCopy={handleCopy} />

      <Suspense fallback={null}>
        {terminalRequest && (
          <TerminalModal
            open={terminalOpen}
            suppressEscape={paletteOpen}
            openRequest={terminalRequest}
            route={route}
            theme={theme}
            onClose={handleCloseTerminal}
            onNavigate={handleNavigate}
            onThemeChange={handleThemeChange}
            onCopy={handleCopy}
          />
        )}
        {paletteUsed && (
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            onNavigate={handleNavigate}
            onOpenTerminal={handleOpenTerminal}
            onThemeChange={handleThemeChange}
            onCopy={handleCopy}
          />
        )}
      </Suspense>

      {!terminalOpen && <Captain route={route} onNavigate={handleNavigate} />}

      {showScrollTop && !terminalOpen && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          title="Back to top"
          className="btn btn-sm animate-pop-in fixed right-22 bottom-23 z-30 h-11 w-11 rounded-full! px-0! shadow-lg lg:bottom-7"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-22 z-60 flex justify-center text-center"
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
