import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Terminal,
  FolderGit2,
  FileText,
  Copy,
  Palette,
  ArrowRight,
  X,
} from 'lucide-react';
import { getEmail, PROFILE, PROJECTS, THEMES, ThemeId } from '../data/portfolio';
import { RouteState } from '../lib/browser';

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

  // Body scroll lock
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const items: PaletteItem[] = useMemo(() => {
    const navItems: PaletteItem[] = [
      {
        id: 'nav-home',
        label: 'Go to Overview',
        subtitle: 'Home page & directory',
        group: 'Pages',
        icon: <ArrowRight className="h-4 w-4 text-secondary" />,
        action: () => {
          onNavigate({ page: 'overview' });
          onClose();
        },
      },
      {
        id: 'nav-projects',
        label: 'Go to Projects & Labs',
        subtitle: 'Interactive TICKR, Deferra, Verdis-Go, CipherChat simulators',
        group: 'Pages',
        icon: <ArrowRight className="h-4 w-4 text-secondary" />,
        action: () => {
          onNavigate({ page: 'projects' });
          onClose();
        },
      },
      {
        id: 'nav-research',
        label: 'Go to Experience & Research',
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
        label: 'Go to Skills & Resume',
        subtitle: 'Technical stack, LeetCode 2003, PDF Resume',
        group: 'Pages',
        icon: <ArrowRight className="h-4 w-4 text-secondary" />,
        action: () => {
          onNavigate({ page: 'about' });
          onClose();
        },
      },
    ];

    const terminalItems: PaletteItem[] = [
      {
        id: 'term-open',
        label: 'Open Interactive Shell',
        subtitle: 'Launch ricky16x@portfolio:~$ terminal',
        group: 'Shell',
        icon: <Terminal className="h-4 w-4 accent-text" />,
        action: () => {
          onClose();
          onOpenTerminal();
        },
      },
      {
        id: 'term-hire',
        label: 'Run sudo hire-me',
        subtitle: 'Execute hiring readiness check in shell',
        group: 'Shell',
        icon: <Terminal className="h-4 w-4 secondary-accent-text" />,
        action: () => {
          onClose();
          onOpenTerminal('sudo hire-me');
        },
      },
      ...PROJECTS.map((project) => ({
        id: `proj-open-${project.id}`,
        label: `Open ${project.name}`,
        subtitle: project.tagline,
        group: 'Projects',
        icon: <FolderGit2 className="h-4 w-4 accent-text" />,
        action: () => {
          onNavigate({ page: 'projects', projectId: project.id });
          onClose();
        },
      })),
    ];

    const actionItems: PaletteItem[] = [
      {
        id: 'act-resume',
        label: 'Open Resume PDF',
        subtitle: `RounakDeyResume.pdf (${PROFILE.resumeUpdated})`,
        group: 'Actions',
        icon: <FileText className="h-4 w-4 text-primary" />,
        action: () => {
          window.open(PROFILE.resumeUrl, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        id: 'act-copy-email',
        label: 'Copy Email Address',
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
        label: `Switch Theme: ${THEMES[themeId].label}`,
        subtitle: THEMES[themeId].description,
        group: 'Themes',
        icon: <Palette className="h-4 w-4 accent-text" />,
        action: () => {
          onThemeChange(themeId);
          onClose();
        },
      })),
    ];

    return [...terminalItems, ...navItems, ...actionItems];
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
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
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
      className="animate-backdrop-in fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-16 sm:pt-20"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="surface-card animate-modal-in w-full max-w-xl overflow-hidden rounded-xl border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div
          className="flex items-center gap-3 border-b px-4 py-3"
          style={{ borderColor: 'var(--border-subtle)' }}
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
            placeholder="Type a command, project, page, or theme..."
            className="w-full bg-transparent text-sm text-primary outline-none"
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

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center font-mono text-xs text-secondary">
              No matching commands found.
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
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition ${
                    active ? 'elevated-box text-primary' : 'text-secondary hover:text-primary'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="elevated-box flex h-8 w-8 items-center justify-center rounded-md border">
                      {item.icon}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-primary">{item.label}</div>
                      <div className="text-xs text-secondary">{item.subtitle}</div>
                    </div>
                  </div>
                  <span className="elevated-box rounded border px-2 py-0.5 font-mono text-xs text-secondary">
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div
          className="elevated-box flex items-center justify-between border-t px-4 py-2 font-mono text-xs text-secondary"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <span>↑↓ navigate • ↵ select</span>
          <span>ESC close</span>
        </div>
      </div>
    </div>
  );
};
