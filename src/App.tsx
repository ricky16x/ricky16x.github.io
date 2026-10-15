import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { OverviewPage } from './components/OverviewPage';
import { ProjectsSection } from './components/ProjectsSection';
import { ExperienceSection } from './components/ExperienceSection';
import { SkillsAndAchievements } from './components/SkillsAndAchievements';
import { ContactFooter } from './components/ContactFooter';
import { PageRoute, TerminalModal } from './components/TerminalModal';
import { CommandPalette } from './components/CommandPalette';
import { ThemeId } from './data/portfolio';

const THEME_STORAGE_KEY = 'ricky16x-portfolio-theme';

function parseHashRoute(): PageRoute {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === '/projects' || hash === '/experience' || hash === '/about') {
    return hash;
  }
  return '/';
}

export function App() {
  const [route, setRoute] = useState<PageRoute>(parseHashRoute);
  const [theme, setTheme] = useState<ThemeId>(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'obsidian' || saved === 'midnight' || saved === 'aurora') {
      return saved;
    }
    return 'obsidian';
  });

  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalInitialCmd, setTerminalInitialCmd] = useState<string | undefined>(undefined);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'instant' });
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

  const handleNavigate = useCallback((nextRoute: PageRoute) => {
    window.location.hash = nextRoute === '/' ? '' : nextRoute;
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleOpenTerminal = useCallback((initialCmd?: string) => {
    setTerminalInitialCmd(initialCmd);
    setTerminalOpen(true);
  }, []);

  const handleCopy = useCallback((text: string, label: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setToast(`${label} copied to clipboard`);
    window.setTimeout(() => setToast(null), 2200);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] text-zinc-100">
      <Navbar
        route={route}
        onNavigate={handleNavigate}
        theme={theme}
        onThemeChange={setTheme}
        onOpenTerminal={() => handleOpenTerminal()}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <main className="flex-1">
        {route === '/' && (
          <OverviewPage
            onNavigate={handleNavigate}
            onOpenTerminal={handleOpenTerminal}
            onCopy={handleCopy}
          />
        )}
        {route === '/projects' && <ProjectsSection onOpenTerminal={handleOpenTerminal} />}
        {route === '/experience' && <ExperienceSection />}
        {route === '/about' && <SkillsAndAchievements />}
      </main>

      <ContactFooter
        onOpenTerminal={() => handleOpenTerminal()}
        onCopy={handleCopy}
      />

      <TerminalModal
        open={terminalOpen}
        initialCommand={terminalInitialCmd}
        theme={theme}
        onClose={() => {
          setTerminalOpen(false);
          setTerminalInitialCmd(undefined);
        }}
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

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg border border-zinc-700 bg-zinc-900/95 px-4 py-2.5 font-mono text-xs text-emerald-400 shadow-xl backdrop-blur">
          ✔ {toast}
        </div>
      )}
    </div>
  );
}

export default App;
