import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, Trash2, Terminal as TerminalIcon, Maximize2, Minimize2 } from 'lucide-react';
import {
  ACHIEVEMENTS,
  EDUCATION,
  EXPERIENCES,
  FORTUNE_QUOTES,
  getEmail,
  getHireCheckLines,
  getNeofetchLines,
  getPhone,
  PROFILE,
  PROJECTS,
  SKILL_GROUPS,
  TERMINAL_COMMANDS,
  THEMES,
  ThemeId,
} from '../data/portfolio';
import { RouteState } from '../lib/browser';

export interface TerminalRequest {
  cmd?: string;
  nonce: number;
}

interface TerminalModalProps {
  open: boolean;
  suppressEscape: boolean;
  openRequest: TerminalRequest | null;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  onCopy: (text: string, label: string) => Promise<boolean>;
  onNavigate: (route: RouteState) => void;
  onClose: () => void;
}

type Cwd = '~' | 'projects' | 'experience' | 'about' | `projects/${string}`;

interface OutputEntry {
  id: number;
  command?: string;
  cwd?: Cwd;
  lines: { text: string; tone?: 'normal' | 'accent' | 'muted' | 'success' | 'warn' }[];
}

const QUICK_COMMANDS = [
  'help',
  'neofetch',
  'projects',
  'project tickr',
  'cd projects',
  'sudo hire-me',
];

const SINGLE_COMMANDS = TERMINAL_COMMANDS.map((c) => c.command.split(' ')[0]);
const CD_TARGETS = ['overview', 'projects', 'experience', 'about', '..'];
const THEME_IDS = Object.keys(THEMES);

export const TerminalModal: React.FC<TerminalModalProps> = ({
  open,
  suppressEscape,
  openRequest,
  theme,
  onThemeChange,
  onCopy,
  onNavigate,
  onClose,
}) => {
  const [entries, setEntries] = useState<OutputEntry[]>([]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [cwd, setCwd] = useState<Cwd>('~');
  const [minimized, setMinimized] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 768, h: 520 });
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const prevOpenRef = useRef(false);
  const lastNonceRef = useRef<number>(-1);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const backdropPointerDownRef = useRef(false);

  const pushEntry = useCallback(
    (command: string | undefined, lines: OutputEntry['lines'], atCwd: Cwd = '~') => {
      const id = nextId.current++;
      setEntries((prev) => [...prev, { id, command, cwd: atCwd, lines }]);
    },
    []
  );

  const executeCommand = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;

      const [cmdRaw, ...rest] = trimmed.split(/\s+/);
      const cmd = cmdRaw.toLowerCase();
      const arg = rest.join(' ').trim();
      const currentCwd = cwd;

      setHistory((prev) => [trimmed, ...prev.slice(0, 49)]);
      setHistoryIdx(-1);

      if (cmd === 'clear') {
        setEntries([]);
        return;
      }

      if (cmd === 'cd') {
        const cleaned = arg
          .toLowerCase()
          .replace(/^~\/?/, '')
          .replace(/^\/+/, '')
          .replace(/\/+$/, '');

        if (cleaned === '..') {
          if (currentCwd.startsWith('projects/')) {
            setCwd('projects');
            onNavigate({ page: 'projects' });
            pushEntry(trimmed, [{ text: 'Moved up to ~/projects', tone: 'success' }], currentCwd);
          } else {
            setCwd('~');
            onNavigate({ page: 'overview' });
            pushEntry(trimmed, [{ text: 'Moved up to ~ (Overview)', tone: 'success' }], currentCwd);
          }
          return;
        }

        if (!cleaned || cleaned === '~' || cleaned === 'home' || cleaned === 'overview') {
          setCwd('~');
          onNavigate({ page: 'overview' });
          pushEntry(trimmed, [{ text: 'Navigated to ~ (Overview)', tone: 'success' }], currentCwd);
        } else if (cleaned === 'projects' || cleaned === 'project') {
          setCwd('projects');
          onNavigate({ page: 'projects' });
          pushEntry(trimmed, [{ text: 'Navigated to ~/projects', tone: 'success' }], currentCwd);
        } else if (cleaned.startsWith('projects/')) {
          const slug = cleaned.slice('projects/'.length);
          const proj = PROJECTS.find((p) => p.id.toLowerCase() === slug);
          if (proj) {
            setCwd(`projects/${proj.id}`);
            onNavigate({ page: 'projects', projectId: proj.id });
            pushEntry(
              trimmed,
              [{ text: `Navigated to ~/projects/${proj.id}`, tone: 'success' }],
              currentCwd
            );
          } else {
            pushEntry(
              trimmed,
              [{ text: `cd: no such project "${slug}"`, tone: 'warn' }],
              currentCwd
            );
          }
        } else if (
          currentCwd === 'projects' &&
          PROJECTS.some((p) => p.id.toLowerCase() === cleaned)
        ) {
          const proj = PROJECTS.find((p) => p.id.toLowerCase() === cleaned)!;
          setCwd(`projects/${proj.id}`);
          onNavigate({ page: 'projects', projectId: proj.id });
          pushEntry(
            trimmed,
            [{ text: `Opened ~/projects/${proj.id}`, tone: 'success' }],
            currentCwd
          );
        } else if (cleaned === 'experience' || cleaned === 'research') {
          setCwd('experience');
          onNavigate({ page: 'experience' });
          pushEntry(trimmed, [{ text: 'Navigated to ~/experience', tone: 'success' }], currentCwd);
        } else if (cleaned === 'about' || cleaned === 'skills' || cleaned === 'resume') {
          setCwd('about');
          onNavigate({ page: 'about' });
          pushEntry(trimmed, [{ text: 'Navigated to ~/about', tone: 'success' }], currentCwd);
        } else {
          pushEntry(
            trimmed,
            [
              {
                text: `cd: no such directory "${arg}". Try: projects, experience, about, ~, ..`,
                tone: 'warn',
              },
            ],
            currentCwd
          );
        }
        return;
      }

      if (cmd === 'cat') {
        const file = arg.toLowerCase();
        if (file === 'about.txt') {
          pushEntry(
            trimmed,
            [
              { text: PROFILE.headline, tone: 'accent' },
              ...PROFILE.aboutParagraphs.map((p) => ({ text: p, tone: 'normal' as const })),
            ],
            currentCwd
          );
        } else if (file === 'skills.txt') {
          pushEntry(
            trimmed,
            SKILL_GROUPS.map((g) => ({
              text: `${g.category}: ${g.items.join(', ')}`,
              tone: 'normal' as const,
            })),
            currentCwd
          );
        } else if (file === 'projects.json') {
          pushEntry(
            trimmed,
            PROJECTS.map((p) => ({
              text: `• ${p.id.padEnd(14, ' ')} — ${p.tagline}`,
              tone: 'normal' as const,
            })),
            currentCwd
          );
        } else if (file === 'achievements.txt') {
          pushEntry(
            trimmed,
            ACHIEVEMENTS.map((a) => ({
              text: `★ ${a.title} [${a.metric}]: ${a.detail}`,
              tone: 'normal' as const,
            })),
            currentCwd
          );
        } else {
          pushEntry(
            trimmed,
            [{ text: `cat: ${arg || '<file>'}: No such file or directory`, tone: 'warn' }],
            currentCwd
          );
        }
        return;
      }

      if (cmd === 'help') {
        pushEntry(
          trimmed,
          [
            { text: 'Available commands:', tone: 'accent' },
            ...TERMINAL_COMMANDS.map((c) => ({
              text: `  ${c.command.padEnd(18, ' ')} ${c.description}`,
              tone: 'normal' as const,
            })),
          ],
          currentCwd
        );
        return;
      }

      if (cmd === 'whoami') {
        pushEntry(
          trimmed,
          [
            { text: `${PROFILE.name} (${PROFILE.handle})`, tone: 'accent' },
            { text: `${PROFILE.title} • ${PROFILE.location}`, tone: 'normal' },
          ],
          currentCwd
        );
        return;
      }

      if (cmd === 'about') {
        pushEntry(
          trimmed,
          [
            { text: PROFILE.headline, tone: 'accent' },
            ...PROFILE.aboutParagraphs.map((p) => ({ text: p, tone: 'normal' as const })),
            { text: `Location: ${PROFILE.location}`, tone: 'muted' },
          ],
          currentCwd
        );
        return;
      }

      if (cmd === 'skills') {
        pushEntry(
          trimmed,
          SKILL_GROUPS.map((g) => ({
            text: `${g.category}: ${g.items.join(', ')}`,
            tone: 'normal' as const,
          })),
          currentCwd
        );
        return;
      }

      if (cmd === 'projects') {
        pushEntry(
          trimmed,
          [
            { text: 'Featured Projects (run "project <name>" for details):', tone: 'accent' },
            ...PROJECTS.map((p) => ({
              text: `  • ${p.id.padEnd(14, ' ')} — ${p.tagline} (${p.startDate})`,
              tone: 'normal' as const,
            })),
          ],
          currentCwd
        );
        return;
      }

      if (cmd === 'project') {
        if (!arg) {
          pushEntry(
            trimmed,
            [
              {
                text: `Usage: project <name> (${PROJECTS.map((p) => p.id).join(' | ')})`,
                tone: 'warn',
              },
            ],
            currentCwd
          );
          return;
        }
        const match = PROJECTS.find(
          (p) =>
            p.id.toLowerCase() === arg.toLowerCase() ||
            p.name.toLowerCase().includes(arg.toLowerCase())
        );
        if (!match) {
          pushEntry(trimmed, [{ text: `Project "${arg}" not found.`, tone: 'warn' }], currentCwd);
          return;
        }
        pushEntry(
          trimmed,
          [
            { text: `${match.name} — ${match.tagline}`, tone: 'accent' },
            { text: match.description, tone: 'normal' },
            { text: `Stack: ${match.stack.join(', ')}`, tone: 'muted' },
            ...match.features.map((f) => ({ text: `  ✓ ${f}`, tone: 'success' as const })),
            { text: `GitHub: ${match.github}`, tone: 'accent' },
          ],
          currentCwd
        );
        return;
      }

      if (cmd === 'experience') {
        const lines: OutputEntry['lines'] = [];
        EXPERIENCES.forEach((exp) => {
          lines.push({ text: `${exp.role} @ ${exp.org} (${exp.period})`, tone: 'accent' });
          exp.highlights.forEach((h) => lines.push({ text: `  • ${h}`, tone: 'normal' }));
        });
        pushEntry(trimmed, lines, currentCwd);
        return;
      }

      if (cmd === 'education') {
        pushEntry(
          trimmed,
          EDUCATION.map((e) => ({
            text: `${e.school} — ${e.degree} (${e.period})`,
            tone: 'normal' as const,
          })),
          currentCwd
        );
        return;
      }

      if (cmd === 'achievements') {
        pushEntry(
          trimmed,
          ACHIEVEMENTS.map((a) => ({
            text: `★ ${a.title} [${a.metric}]: ${a.detail}`,
            tone: 'normal' as const,
          })),
          currentCwd
        );
        return;
      }

      if (cmd === 'contact') {
        pushEntry(
          trimmed,
          [
            { text: `Email:    ${getEmail()}`, tone: 'normal' },
            { text: `Phone:    ${getPhone()}`, tone: 'normal' },
            { text: `GitHub:   ${PROFILE.github}`, tone: 'accent' },
            { text: `LinkedIn: ${PROFILE.linkedin}`, tone: 'accent' },
          ],
          currentCwd
        );
        return;
      }

      if (cmd === 'github') {
        window.open(PROFILE.github, '_blank', 'noopener,noreferrer');
        pushEntry(trimmed, [{ text: `Opening ${PROFILE.github}...`, tone: 'success' }], currentCwd);
        return;
      }

      if (cmd === 'linkedin') {
        window.open(PROFILE.linkedin, '_blank', 'noopener,noreferrer');
        pushEntry(trimmed, [{ text: `Opening ${PROFILE.linkedin}...`, tone: 'success' }], currentCwd);
        return;
      }

      if (cmd === 'resume') {
        window.open(PROFILE.resumeUrl, '_blank', 'noopener,noreferrer');
        pushEntry(trimmed, [{ text: 'Opening RounakDeyResume.pdf...', tone: 'success' }], currentCwd);
        return;
      }

      if (cmd === 'neofetch') {
        pushEntry(
          trimmed,
          getNeofetchLines(THEMES[theme].label).map((text, idx) => ({
            text,
            tone: idx === 0 ? 'accent' : idx === 1 ? 'muted' : 'normal',
          })),
          currentCwd
        );
        return;
      }

      if (cmd === 'fortune') {
        const quote = FORTUNE_QUOTES[Math.floor(Math.random() * FORTUNE_QUOTES.length)];
        pushEntry(trimmed, [{ text: quote, tone: 'accent' }], currentCwd);
        return;
      }

      if (cmd === 'theme') {
        const target = arg.toLowerCase();
        if (target && Object.hasOwn(THEMES, target)) {
          const validTheme = target as ThemeId;
          onThemeChange(validTheme);
          pushEntry(
            trimmed,
            [{ text: `Theme switched to ${THEMES[validTheme].label}.`, tone: 'success' }],
            currentCwd
          );
        } else if (!target) {
          pushEntry(
            trimmed,
            [
              {
                text: `Current: ${theme}. Available: ${THEME_IDS.join(', ')} (usage: theme <name>)`,
                tone: 'normal',
              },
            ],
            currentCwd
          );
        } else {
          pushEntry(
            trimmed,
            [{ text: `Unknown theme "${arg}". Available: ${THEME_IDS.join(', ')}`, tone: 'warn' }],
            currentCwd
          );
        }
        return;
      }

      if (cmd === 'sudo' && arg.toLowerCase() === 'hire-me') {
        pushEntry(
          trimmed,
          [
            { text: '[sudo] verifying engineering credentials...', tone: 'muted' },
            ...getHireCheckLines().map((text, i, arr) => ({
              text,
              tone: (i === arr.length - 1 ? 'accent' : 'success') as 'accent' | 'success',
            })),
          ],
          currentCwd
        );
        return;
      }

      if (cmd === 'copy') {
        const card = `${PROFILE.name} | ${getEmail()} | ${getPhone()} | ${PROFILE.github}`;
        void onCopy(card, 'Contact card').then((ok) => {
          pushEntry(
            trimmed,
            [
              ok
                ? { text: 'Contact card copied to clipboard.', tone: 'success' }
                : { text: 'Could not copy automatically — run "contact" to view.', tone: 'warn' },
            ],
            currentCwd
          );
        });
        return;
      }

      if (cmd === 'meow') {
        pushEntry(
          trimmed,
          [
            { text: '  /\\_/\\  ', tone: 'accent' },
            { text: ' ( o.o )  > "ship resilient backends, human"', tone: 'accent' },
            { text: '  > ^ <', tone: 'accent' },
          ],
          currentCwd
        );
        return;
      }

      if (cmd === 'ls') {
        const listing =
          currentCwd === 'projects'
            ? PROJECTS.map((p) => `${p.id}/`).join('  ')
            : currentCwd.startsWith('projects/')
              ? 'README.md  architecture.txt  demo.url'
              : currentCwd === 'experience'
                ? EXPERIENCES.map((e) => `${e.id}.md`).join('  ')
                : currentCwd === 'about'
                  ? 'skills.txt  achievements.txt  RounakDeyResume.pdf'
                  : 'projects/  experience/  about/  RounakDeyResume.pdf';
        pushEntry(trimmed, [{ text: listing, tone: 'normal' }], currentCwd);
        return;
      }

      if (cmd === 'pwd') {
        const path =
          currentCwd === '~' ? '/home/ricky16x/portfolio' : `/home/ricky16x/portfolio/${currentCwd}`;
        pushEntry(trimmed, [{ text: path, tone: 'normal' }], currentCwd);
        return;
      }

      if (cmd === 'date') {
        pushEntry(trimmed, [{ text: new Date().toString(), tone: 'normal' }], currentCwd);
        return;
      }

      if (cmd === 'exit') {
        onClose();
        return;
      }

      pushEntry(
        trimmed,
        [{ text: `Command not found: ${cmd}. Type "help" to see available commands.`, tone: 'warn' }],
        currentCwd
      );
    },
    [cwd, onClose, onCopy, onNavigate, onThemeChange, pushEntry, theme]
  );

  // Handle opening AND re-opening (when open/minimized and a new openRequest nonce arrives)
  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    const justClosed = !open && prevOpenRef.current;
    prevOpenRef.current = open;

    if (justClosed) {
      restoreFocusRef.current?.focus();
      return;
    }

    if (!open) return;

    if (justOpened) {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      setEntries((prev) =>
        prev.length > 0
          ? prev
          : [
              {
                id: 0,
                lines: [
                  {
                    text: `Welcome to ${PROFILE.handle}@portfolio — interactive engineering shell.`,
                    tone: 'accent',
                  },
                  {
                    text: 'Type "help", drag titlebar to move, or drag bottom-right corner to resize.',
                    tone: 'muted',
                  },
                ],
              },
            ]
      );
    }

    if (openRequest && openRequest.nonce !== lastNonceRef.current) {
      lastNonceRef.current = openRequest.nonce;
      setMinimized(false);
      if (openRequest.cmd) {
        window.setTimeout(() => executeCommand(openRequest.cmd!), 40);
      }
      window.setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open, openRequest, executeCommand]);

  // Body scroll lock when modal is open and not minimized
  useEffect(() => {
    if (!open || minimized) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open, minimized]);

  // Escape & Focus Trap
  useEffect(() => {
    if (!open || minimized) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !suppressEscape) {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current && e.target !== inputRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, minimized, suppressEscape, onClose]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [entries, minimized]);

  const startDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (maximized || (e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const base = { ...offset };
    const winW = dialogRef.current?.offsetWidth ?? size.w;
    const winH = dialogRef.current?.offsetHeight ?? size.h;
    const maxX = Math.max(0, (window.innerWidth - winW) / 2);
    const maxY = Math.max(0, (window.innerHeight - winH) / 2);

    const onMove = (ev: PointerEvent) => {
      const nextX = Math.max(-maxX, Math.min(maxX, base.x + (ev.clientX - startX)));
      const nextY = Math.max(-maxY, Math.min(maxY, base.y + (ev.clientY - startY)));
      setOffset({ x: nextX, y: nextY });
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      window.removeEventListener('blur', cleanup);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
    window.addEventListener('blur', cleanup);
  };

  const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (maximized) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const baseW = dialogRef.current?.offsetWidth ?? size.w;
    const baseH = dialogRef.current?.offsetHeight ?? size.h;

    const onMove = (ev: PointerEvent) => {
      const maxW = window.innerWidth - 24;
      const maxH = window.innerHeight - 24;
      setSize({
        w: Math.max(340, Math.min(maxW, baseW + (ev.clientX - startX))),
        h: Math.max(280, Math.min(maxH, baseH + (ev.clientY - startY))),
      });
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      window.removeEventListener('blur', cleanup);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
    window.addEventListener('blur', cleanup);
  };

  if (!open) return null;

  const promptPrefix = `${PROFILE.handle}@portfolio:${cwd === '~' ? '~' : `~/${cwd}`}$`;

  if (minimized) {
    return (
      <div className="surface-card fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border px-3 py-2 shadow-2xl">
        <button
          type="button"
          onClick={() => {
            setMinimized(false);
            window.setTimeout(() => inputRef.current?.focus(), 40);
          }}
          className="flex items-center gap-2 font-mono text-xs text-primary hover:underline"
        >
          <TerminalIcon className="h-3.5 w-3.5 accent-text" />
          <span>{promptPrefix}</span>
          <span className="elevated-box rounded border px-1.5 py-0.5 text-xs text-secondary">
            minimized
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMinimized(false);
            window.setTimeout(() => inputRef.current?.focus(), 40);
          }}
          className="rounded p-1 text-secondary hover:text-primary"
          aria-label="Restore terminal"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-secondary hover:text-rose-400"
          aria-label="Close terminal"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const findCompletion = (rawVal: string): string | null => {
    const raw = rawVal.trimStart().toLowerCase();
    if (!raw) return null;

    if (raw.startsWith('sudo ')) {
      const sub = raw.slice(5);
      return 'hire-me'.startsWith(sub) ? 'sudo hire-me' : null;
    }
    if (raw === 'sudo') return 'sudo hire-me';

    if (raw.startsWith('cd ')) {
      const sub = raw.slice(3);
      const match = CD_TARGETS.find((t) => t.startsWith(sub));
      return match ? `cd ${match}` : null;
    }
    if (raw.startsWith('project ')) {
      const sub = raw.slice(8);
      const match = PROJECTS.find((p) => p.id.startsWith(sub));
      return match ? `project ${match.id}` : null;
    }
    if (raw.startsWith('theme ')) {
      const sub = raw.slice(6);
      const match = THEME_IDS.find((t) => t.startsWith(sub));
      return match ? `theme ${match}` : null;
    }

    const cmdMatch = SINGLE_COMMANDS.find((c) => c.startsWith(raw));
    if (!cmdMatch) return null;
    return cmdMatch === 'sudo' ? 'sudo hire-me' : cmdMatch;
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const next = Math.min(historyIdx + 1, history.length - 1);
      setHistoryIdx(next);
      setInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setInput(history[next]);
      }
    } else if (e.key === 'Tab' && !e.shiftKey) {
      // Only hijack Tab when there is a non-empty input with a matching completion
      const completed = findCompletion(input);
      if (completed) {
        e.preventDefault();
        e.stopPropagation();
        setInput(completed);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(input);
    setInput('');
  };

  const toneClass = (tone?: string) => {
    switch (tone) {
      case 'accent':
        return 'accent-text';
      case 'success':
        return 'secondary-accent-text';
      case 'warn':
        return 'warn-text';
      case 'muted':
        return 'text-secondary';
      default:
        return 'text-primary';
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4"
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={() => {
        if (backdropPointerDownRef.current) {
          onClose();
        }
        backdropPointerDownRef.current = false;
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Interactive portfolio terminal"
        style={
          maximized
            ? undefined
            : {
                width: `${size.w}px`,
                height: `${size.h}px`,
                maxWidth: 'calc(100vw - 24px)',
                maxHeight: '85dvh',
                transform: `translate(${offset.x}px, ${offset.y}px)`,
              }
        }
        className={`surface-card animate-modal-in relative flex flex-col overflow-hidden rounded-xl border shadow-2xl ${
          maximized ? 'h-[92dvh] w-full max-w-6xl' : ''
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Draggable Titlebar with working macOS window controls */}
        <div
          onPointerDown={startDragMove}
          className={`elevated-box flex items-center justify-between border-b px-4 py-2.5 select-none ${
            maximized ? '' : 'cursor-grab active:cursor-grabbing'
          }`}
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              title="Close terminal"
              aria-label="Close terminal"
              className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-500 transition hover:bg-rose-400"
            >
              <X className="h-2.5 w-2.5 text-rose-950 opacity-0 group-hover:opacity-100" />
            </button>
            <button
              type="button"
              onClick={() => setMinimized(true)}
              title="Minimize terminal"
              aria-label="Minimize terminal"
              className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 transition hover:bg-amber-300"
            >
              <Minimize2 className="h-2 w-2 text-amber-950 opacity-0 group-hover:opacity-100" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMaximized((prev) => !prev);
                setOffset({ x: 0, y: 0 });
              }}
              title={maximized ? 'Restore size' : 'Maximize terminal'}
              aria-label={maximized ? 'Restore size' : 'Maximize terminal'}
              className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 transition hover:bg-emerald-400"
            >
              <Maximize2 className="h-2 w-2 text-emerald-950 opacity-0 group-hover:opacity-100" />
            </button>
            <span className="ml-2 font-mono text-xs text-secondary">{promptPrefix}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEntries([])}
              className="surface-card inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-xs text-secondary transition hover:border-current hover:text-primary"
              title="Clear terminal"
            >
              <Trash2 className="h-3 w-3" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-secondary transition hover:text-primary"
              aria-label="Close terminal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Quick Command Chips */}
        <div
          className="elevated-box flex flex-wrap gap-1.5 border-b px-4 py-2"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => executeCommand(cmd)}
              className="surface-card rounded border px-2 py-0.5 font-mono text-xs text-primary transition hover:border-current"
            >
              {cmd}
            </button>
          ))}
        </div>

        {/* Output */}
        <div
          ref={scrollRef}
          onClick={() => inputRef.current?.focus()}
          aria-live="polite"
          className="min-w-0 flex-1 space-y-3 overflow-y-auto px-5 py-4 font-mono text-xs leading-relaxed sm:text-[13px]"
        >
          {entries.map((entry) => (
            <div key={entry.id} className="animate-line-in min-w-0 space-y-1">
              {entry.command && (
                <div className="flex flex-wrap items-center gap-1.5 text-secondary">
                  <span className="secondary-accent-text">
                    {PROFILE.handle}@portfolio:{entry.cwd === '~' || !entry.cwd ? '~' : `~/${entry.cwd}`}$
                  </span>
                  <span className="text-primary">{entry.command}</span>
                </div>
              )}
              {entry.lines.map((line, idx) => (
                <pre
                  key={idx}
                  className={`whitespace-pre-wrap break-words font-mono ${toneClass(line.tone)}`}
                >
                  {line.text}
                </pre>
              ))}
            </div>
          ))}
        </div>

        {/* Prompt */}
        <form
          onSubmit={handleSubmit}
          className="elevated-box flex items-center gap-2 border-t px-5 py-3 font-mono text-xs sm:text-[13px]"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <label htmlFor="terminal-cmd-input" className="sr-only">
            Terminal command input
          </label>
          <span className="secondary-accent-text shrink-0">{promptPrefix}</span>
          <input
            id="terminal-cmd-input"
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="type a command (Tab to autocomplete)..."
            spellCheck={false}
            autoComplete="off"
            className="min-w-0 w-full bg-transparent text-primary outline-none"
          />
        </form>

        {/* Resize Handle (bottom-right) */}
        {!maximized && (
          <div
            onPointerDown={startResize}
            title="Drag to resize terminal"
            aria-hidden="true"
            className="absolute right-0 bottom-0 h-4 w-4 cursor-nwse-resize"
          >
            <svg viewBox="0 0 16 16" className="h-full w-full text-secondary opacity-60">
              <path d="M14 6L6 14M14 10L10 14" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
};
