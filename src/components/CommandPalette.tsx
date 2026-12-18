import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Terminal,
  FolderGit2,
  FileText,
  Copy,
  Palette,
  ArrowRight,
  ExternalLink,
  TowerControl,
  X,
} from 'lucide-react';
import { getEmail, PROFILE, PROJECTS, THEMES, ThemeId } from '../data/portfolio';
import { GAMES } from '../data/aviation';
import { RouteState } from '../lib/browser';
import { useScrollLock } from '../lib/hooks';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: RouteState) => void;
  onOpenTerminal: (initialCmd?: string) => void;
  onThemeChange: (theme: ThemeId) => void;
  onCopy: (text: string, label: string) => void;
}

interface PaletteItem {
  id: string;
  label: string;
  subtitle: string;
  group: string;
  icon: React.ReactNode;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onNavigate,
  onOpenTerminal,
  onThemeChange,
  onCopy,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const prevOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    const justClosed = !open && prevOpenRef.current;
    prevOpenRef.current = open;

    if (justOpened) {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }

    if (justClosed) {
      restoreFocusRef.current?.focus();
    }
  }, [open]);

  useScrollLock(open);

  const items: PaletteItem[] = useMemo(() => {
    const navItems: PaletteItem[] = [
      {
        id: 'nav-home',
        label: 'Home',
        subtitle: 'Project map and highlights',
        group: 'Pages',
        icon: <ArrowRight className="h-4 w-4 text-secondary" />,
        action: () => {
          onNavigate({ page: 'overview' });
          onClose();
        },
      },
      {
        id: 'nav-projects',
        label: 'Projects',
        subtitle: 'All seven, with interactive demos',
        group: 'Pages',
        icon: <ArrowRight className="h-4 w-4 text-secondary" />,
        action: () => {
          onNavigate({ page: 'projects' });
          onClose();
        },
      },
      {
        id: 'nav-open-source',
        label: 'Open source',
        subtitle: 'My issues and pull requests on GitHub',
        group: 'Pages',
        icon: <ArrowRight className="h-4 w-4 text-secondary" />,
        action: () => {
          onNavigate({ page: 'open-source' });
          onClose();
        },
      },
      {
        id: 'nav-research',
        label: 'Experience',
        subtitle: 'Vibrant Biosolutions & Network Security Lab',
        group: 'Pages',
        icon: <ArrowRight className="h-4 w-4 text-secondary" />,
        action: () => {
          onNavigate({ page: 'experience' });
          onClose();
        },
      },
      {
        id: 'nav-about',
        label: 'About',
        subtitle: 'Who I am, skills, achievements and resume',
        group: 'Pages',
        icon: <ArrowRight className="h-4 w-4 text-secondary" />,
        action: () => {
          onNavigate({ page: 'about' });
          onClose();
        },
      },
    ];

    const gameItems: PaletteItem[] = GAMES.map((g) => ({
      id: `game-${g.id}`,
      label: g.name,
      subtitle: g.tagline,
      group: 'Hangar',
      icon: <TowerControl className="line-yellow h-4 w-4 accent-text" />,
      action: () => {
        onNavigate({ page: 'hangar', game: g.id });
        onClose();
      },
    }));

    const terminalItems: PaletteItem[] = [
      {
        id: 'term-open',
        label: 'Open the terminal',
        subtitle: 'Browse the site with commands',
        group: 'Terminal',
        icon: <Terminal className="h-4 w-4 accent-text" />,
        action: () => {
          onClose();
          onOpenTerminal();
        },
      },
      {
        id: 'term-hire',
        label: 'Run sudo hire-me',
        subtitle: 'See the short case for hiring Rounak',
        group: 'Terminal',
        icon: <Terminal className="h-4 w-4 secondary-accent-text" />,
        action: () => {
          onClose();
          onOpenTerminal('sudo hire-me');
        },
      },
    ];

    const projectItems: PaletteItem[] = [
      ...PROJECTS.map((project) => ({
        id: `proj-open-${project.id}`,
        label: project.name,
        subtitle: project.tagline,
        group: 'Projects',
        icon: <FolderGit2 className={`line-${project.line} h-4 w-4 accent-text`} />,
        action: () => {
          onNavigate({ page: 'projects', projectId: project.id });
          onClose();
        },
      })),
      ...PROJECTS.filter((p) => p.demo).map((project) => ({
        id: `proj-live-${project.id}`,
        label: `${project.demoLabel}: ${project.name}`,
        subtitle: new URL(project.demo!).host,
        group: 'Projects',
        icon: <ExternalLink className={`line-${project.line} h-4 w-4 accent-text`} />,
        action: () => {
          window.open(project.demo, '_blank', 'noopener,noreferrer');
          onClose();
        },
      })),
    ];

    const actionItems: PaletteItem[] = [
      {
        id: 'act-resume',
        label: 'Open resume',
        subtitle: `PDF, updated ${PROFILE.resumeUpdated}`,
        group: 'Actions',
        icon: <FileText className="h-4 w-4 text-primary" />,
        action: () => {
          window.open(PROFILE.resumeUrl, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        id: 'act-copy-email',
        label: 'Copy email address',
        subtitle: getEmail(),
        group: 'Actions',
        icon: <Copy className="h-4 w-4 text-primary" />,
        action: () => {
          onCopy(getEmail(), 'Email');
          onClose();
        },
      },
      ...(Object.keys(THEMES) as ThemeId[]).map((themeId) => ({
        id: `theme-${themeId}`,
        label: `${THEMES[themeId].label} theme`,
        subtitle: THEMES[themeId].description,
        group: 'Themes',
        icon: <Palette className="h-4 w-4 accent-text" />,
        action: () => {
          onThemeChange(themeId);
          onClose();
        },
      })),
    ];

    return [...navItems, ...projectItems, ...gameItems, ...actionItems, ...terminalItems];
  }, [onClose, onCopy, onNavigate, onOpenTerminal, onThemeChange]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  // Scroll active item into view
  useEffect(() => {
    if (!open) return;
    itemRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, open]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && e.target === inputRef.current && filtered[selectedIndex]) {
      // Only from the search box: a focused button handles its own Enter
      e.preventDefault();
      filtered[selectedIndex].action();
    } else if (e.key === 'Tab' && dialogRef.current) {
      const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-16 sm:pt-20"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="surface-card animate-modal-in w-full max-w-xl overflow-hidden rounded-3xl border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div
          className="flex items-center gap-3 border-b border-subtle px-4 py-3"
        >
          <Search className="h-4 w-4 text-secondary" />
          <label htmlFor="palette-search" className="sr-only">
            Search commands, projects, or pages
          </label>
          <input
            id="palette-search"
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search pages, projects and actions"
            className="w-full bg-transparent py-1 text-lg font-semibold text-primary outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-secondary hover:text-primary"
            aria-label="Close palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55dvh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-secondary">
              Nothing matches “{query}”. Try a project name or “theme”.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={item.action}
                  // Not mouseenter: that also fires when arrow keys scroll rows under a still pointer
                  onMouseMove={() => setSelectedIndex(idx)}
                  onFocus={() => setSelectedIndex(idx)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    active ? 'accent-bg-soft text-primary' : 'text-secondary hover:text-primary'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="elevated-box flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border">
                      {item.icon}
                    </span>
                    <div>
                      <div className="font-bold text-primary">{item.label}</div>
                      <div className="text-sm text-secondary">{item.subtitle}</div>
                    </div>
                  </div>
                  <span className="hidden shrink-0 text-sm text-secondary sm:inline">
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div
          className="elevated-box flex items-center justify-between border-t px-4 py-2 text-sm text-secondary"
        >
          <span>↑ ↓ to move, Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
