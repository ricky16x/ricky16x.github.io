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
import { PROFILE, PROJECTS, THEMES, ThemeId } from '../data/portfolio';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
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
  onOpenTerminal,
  onThemeChange,
  onCopy,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items: PaletteItem[] = useMemo(() => {
    const navItems: PaletteItem[] = [
      {
        id: 'nav-projects',
        label: 'Jump to Projects',
        subtitle: 'Verdis-Go, CipherChat, Pesky Birds',
        group: 'Navigation',
        icon: <ArrowRight className="h-4 w-4 text-slate-400" />,
        action: () => {
          document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
          onClose();
        },
      },
      {
        id: 'nav-research',
        label: 'Jump to Research',
        subtitle: 'Network Security Lab, IIIT Delhi',
        group: 'Navigation',
        icon: <ArrowRight className="h-4 w-4 text-slate-400" />,
        action: () => {
          document.getElementById('research')?.scrollIntoView({ behavior: 'smooth' });
          onClose();
        },
      },
      {
        id: 'nav-skills',
        label: 'Jump to Skills & Stack',
        subtitle: 'C/C++, Golang, Java, Kafka, Redis, PostgreSQL',
        group: 'Navigation',
        icon: <ArrowRight className="h-4 w-4 text-slate-400" />,
        action: () => {
          document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' });
          onClose();
        },
      },
      {
        id: 'nav-achievements',
        label: 'Jump to Achievements & Education',
        subtitle: 'LeetCode Knight (1977), Codeforces Expert (1671)',
        group: 'Navigation',
        icon: <ArrowRight className="h-4 w-4 text-slate-400" />,
        action: () => {
          document.getElementById('achievements')?.scrollIntoView({ behavior: 'smooth' });
          onClose();
        },
      },
    ];

    const terminalItems: PaletteItem[] = [
      {
        id: 'term-open',
        label: 'Open Interactive Terminal',
        subtitle: 'Launch ricky16x@portfolio:~$ shell',
        group: 'Terminal',
        icon: <Terminal className="h-4 w-4" style={{ color: 'var(--accent)' }} />,
        action: () => {
          onClose();
          onOpenTerminal();
        },
      },
      {
        id: 'term-hire',
        label: 'Run sudo hire-me',
        subtitle: 'Execute hiring readiness check in terminal',
        group: 'Terminal',
        icon: <Terminal className="h-4 w-4 text-emerald-400" />,
        action: () => {
          onClose();
          onOpenTerminal('sudo hire-me');
        },
      },
      ...PROJECTS.map((project) => ({
        id: `term-proj-${project.id}`,
        label: `Inspect ${project.name} in Terminal`,
        subtitle: project.tagline,
        group: 'Projects',
        icon: <FolderGit2 className="h-4 w-4" style={{ color: 'var(--accent)' }} />,
        action: () => {
          onClose();
          onOpenTerminal(`project ${project.id}`);
        },
      })),
    ];

    const actionItems: PaletteItem[] = [
      {
        id: 'act-resume',
        label: 'Open Resume PDF',
        subtitle: 'RounakDeyResume.pdf',
        group: 'Actions',
        icon: <FileText className="h-4 w-4 text-slate-300" />,
        action: () => {
          window.open(PROFILE.resumeUrl, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        id: 'act-copy-email',
        label: 'Copy Email Address',
        subtitle: PROFILE.email,
        group: 'Actions',
        icon: <Copy className="h-4 w-4 text-slate-300" />,
        action: () => {
          onCopy(PROFILE.email, 'Email');
          onClose();
        },
      },
      ...(Object.keys(THEMES) as ThemeId[]).map((themeId) => ({
        id: `theme-${themeId}`,
        label: `Switch Theme: ${THEMES[themeId].label}`,
        subtitle: THEMES[themeId].description,
        group: 'Themes',
        icon: <Palette className="h-4 w-4" style={{ color: THEMES[themeId].accent }} />,
        action: () => {
          onThemeChange(themeId);
          onClose();
        },
      })),
    ];

    return [...terminalItems, ...navItems, ...actionItems];
  }, [onClose, onCopy, onOpenTerminal, onThemeChange]);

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

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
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
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0b1019] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, project, section, or theme..."
            className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center font-mono text-xs text-slate-500">
              No matching commands found.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                    active ? 'bg-slate-800/90 text-white' : 'text-slate-300 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900">
                      {item.icon}
                    </span>
                    <div>
                      <div className="text-sm font-medium">{item.label}</div>
                      <div className="text-xs text-slate-400">{item.subtitle}</div>
                    </div>
                  </div>
                  <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/60 px-4 py-2 font-mono text-[11px] text-slate-500">
          <span>↑↓ navigate • ↵ select</span>
          <span>ESC close</span>
        </div>
      </div>
    </div>
  );
};
