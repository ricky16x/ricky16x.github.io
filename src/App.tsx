import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { OverviewPage } from './components/OverviewPage';
import { ProjectsSection } from './components/ProjectsSection';
import { ExperienceSection } from './components/ExperienceSection';
import { SkillsAndAchievements } from './components/SkillsAndAchievements';
import { NotFoundPage } from './components/NotFoundPage';
import { ContactFooter } from './components/ContactFooter';
import { TerminalModal, TerminalRequest } from './components/TerminalModal';
import { CommandPalette } from './components/CommandPalette';
import { PROJECTS, ThemeId } from './data/portfolio';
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
  const saved = safeGetStorage(THEME_STORAGE_KEY);
  if (saved === 'obsidian' || saved === 'midnight' || saved === 'aurora' || saved === 'light') {
    return saved;
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'obsidian';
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
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const mainRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const nonceRef = useRef(1);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    safeSetStorage(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.title = getTitleForRoute(route);
  }, [route]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'instant' });
      mainRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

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

  // Global tactile click ripple on buttons and links
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('button, a[href], [role="button"]');
      if (!target || (target as HTMLButtonElement).disabled) return;
      const dot = document.createElement('span');
      dot.className = 'click-ripple-dot';
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
      document.body.appendChild(dot);
      window.setTimeout(() => dot.remove(), 520);
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  // Scroll progress bar & scroll-to-top visibility + card spotlight coordinates
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
      setShowScrollTop(window.scrollY > 320);
    };
    const onPointerMove = (e: PointerEvent) => {
      const card = (e.target as HTMLElement | null)?.closest('.card-interactive') as HTMLElement | null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
      const rx = ((0.5 - y / rect.height) * 5).toFixed(2);
      const ry = ((x / rect.width - 0.5) * 5).toFixed(2);
      card.style.setProperty('--rx', `${rx}deg`);
      card.style.setProperty('--ry', `${ry}deg`);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  const handleNavigate = useCallback((nextRoute: RouteState) => {
    window.location.hash = buildHashUrl(nextRoute);
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'instant' });
    mainRef.current?.focus({ preventScroll: true });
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
        ? { text: `${label} copied to clipboard`, ok: true }
        : { text: `Could not copy ${label.toLowerCase()} automatically`, ok: false }
    );
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2400);
    return ok;
  }, []);

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}
    >
      {/* Top Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-50 h-0.5 transition-[width] duration-100"
        style={{
          width: `${scrollProgress}%`,
          backgroundColor: 'var(--accent)',
        }}
      />

      <Navbar
        route={route}
        onNavigate={handleNavigate}
        theme={theme}
        onThemeChange={setTheme}
        onOpenTerminal={() => handleOpenTerminal()}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <main ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        <div
          key={`${route.page}-${route.page === 'projects' ? (route.projectId ?? 'all') : ''}`}
          className="animate-page-enter"
        >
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

      <ContactFooter
        onOpenPalette={() => setPaletteOpen(true)}
        onCopy={handleCopy}
      />

      <TerminalModal
        open={terminalOpen}
        suppressEscape={paletteOpen}
        openRequest={terminalRequest}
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

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          title="Back to top"
          className="surface-card btn-press animate-toast-in fixed right-5 bottom-16 z-40 rounded-full border p-2.5 text-primary shadow-xl hover:border-current"
        >
          <ArrowUp className="h-4 w-4 accent-text" />
        </button>
      )}

      <div aria-live="polite" className="pointer-events-none fixed bottom-5 right-5 z-50">
        {toast && (
          <div
            className={`surface-card animate-toast-in rounded-lg border px-4 py-2.5 font-mono text-xs shadow-xl ${
              toast.ok ? 'secondary-accent-text' : 'warn-text'
            }`}
          >
            {toast.ok ? '✔ ' : '! '}
            {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
