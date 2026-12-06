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

interface TerminalModalProps {
  open: boolean;
  suppressEscape: boolean;
  initialCommand?: string;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  onCopy: (text: string, label: string) => void;
  onNavigate: (route: RouteState) => void;
  onClose: () => void;
}

interface OutputEntry {
  id: number;
  command?: string;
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
const CD_TARGETS = ['overview', 'projects', 'experience', 'about'];
const THEME_IDS = Object.keys(THEMES);

export const TerminalModal: React.FC<TerminalModalProps> = ({
  open,
  suppressEscape,
  initialCommand,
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
  const [minimized, setMinimized] = useState(false);
  const [maximized, setMaximized] = useState(false);

  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const prevOpenRef = useRef(false);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const pushEntry = useCallback(
    (command: string | undefined, lines: OutputEntry['lines']) => {
      const id = nextId.current++;
      setEntries((prev) => [...prev, { id, command, lines }]);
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

      setHistory((prev) => [trimmed, ...prev.slice(0, 49)]);
      setHistoryIdx(-1);

      if (cmd === 'clear') {
        setEntries([]);
        return;
      }

      if (cmd === 'cd') {
        const target = arg.toLowerCase().replace(/^\/+/, '');
        if (!target || target === '~' || target === 'home' || target === 'overview') {
          onNavigate({ page: 'overview' });
          pushEntry(trimmed, [{ text: 'Navigated to / (Overview)', tone: 'success' }]);
        } else if (target === 'projects' || target === 'project') {
          onNavigate({ page: 'projects' });
          pushEntry(trimmed, [{ text: 'Navigated to /projects', tone: 'success' }]);
        } else if (target === 'experience' || target === 'research') {
          onNavigate({ page: 'experience' });
          pushEntry(trimmed, [{ text: 'Navigated to /experience', tone: 'success' }]);
        } else if (target === 'about' || target === 'skills' || target === 'resume') {
          onNavigate({ page: 'about' });
          pushEntry(trimmed, [{ text: 'Navigated to /about', tone: 'success' }]);
        } else {
          pushEntry(trimmed, [
            {
              text: `cd: no such page "${arg}". Try: overview, projects, experience, about`,
              tone: 'warn',
            },
          ]);
        }
        return;
      }

      if (cmd === 'help') {
        pushEntry(trimmed, [
          { text: 'Available commands:', tone: 'accent' },
          ...TERMINAL_COMMANDS.map((c) => ({
            text: `  ${c.command.padEnd(18, ' ')} ${c.description}`,
            tone: 'normal' as const,
          })),
        ]);
        return;
      }

      if (cmd === 'whoami') {
        pushEntry(trimmed, [
          { text: `${PROFILE.name} (${PROFILE.handle})`, tone: 'accent' },
          { text: `${PROFILE.title} • ${PROFILE.location}`, tone: 'normal' },
        ]);
        return;
      }

      if (cmd === 'about' || (cmd === 'cat' && arg === 'about.txt')) {
        pushEntry(trimmed, [
          { text: PROFILE.headline, tone: 'accent' },
          ...PROFILE.aboutParagraphs.map((p) => ({ text: p, tone: 'normal' as const })),
          { text: `Location: ${PROFILE.location}`, tone: 'muted' },
        ]);
        return;
      }

      if (cmd === 'skills' || (cmd === 'cat' && arg === 'skills.txt')) {
        pushEntry(
          trimmed,
          SKILL_GROUPS.map((g) => ({
            text: `${g.category}: ${g.items.join(', ')}`,
            tone: 'normal' as const,
          }))
        );
        return;
      }

      if (cmd === 'projects' || (cmd === 'cat' && arg === 'projects.json')) {
        pushEntry(trimmed, [
          { text: 'Featured Projects (run "project <name>" for details):', tone: 'accent' },
          ...PROJECTS.map((p) => ({
            text: `  • ${p.id.padEnd(14, ' ')} — ${p.tagline} (${p.startDate})`,
            tone: 'normal' as const,
          })),
        ]);
        return;
      }

      if (cmd === 'project') {
        if (!arg) {
          pushEntry(trimmed, [
            {
              text: `Usage: project <name> (${PROJECTS.map((p) => p.id).join(' | ')})`,
              tone: 'warn',
            },
          ]);
          return;
        }
        const match = PROJECTS.find(
          (p) =>
            p.id.toLowerCase() === arg.toLowerCase() ||
            p.name.toLowerCase().includes(arg.toLowerCase())
        );
        if (!match) {
          pushEntry(trimmed, [{ text: `Project "${arg}" not found.`, tone: 'warn' }]);
          return;
        }
        pushEntry(trimmed, [
          { text: `${match.name} — ${match.tagline}`, tone: 'accent' },
          { text: match.description, tone: 'normal' },
          { text: `Stack: ${match.stack.join(', ')}`, tone: 'muted' },
          ...match.features.map((f) => ({ text: `  ✓ ${f}`, tone: 'success' as const })),
          { text: `GitHub: ${match.github}`, tone: 'accent' },
        ]);
        return;
      }

      if (cmd === 'experience') {
        const lines: OutputEntry['lines'] = [];
        EXPERIENCES.forEach((exp) => {
          lines.push({ text: `${exp.role} @ ${exp.org} (${exp.period})`, tone: 'accent' });
          exp.highlights.forEach((h) => lines.push({ text: `  • ${h}`, tone: 'normal' }));
        });
        pushEntry(trimmed, lines);
        return;
      }

      if (cmd === 'education') {
        pushEntry(
          trimmed,
          EDUCATION.map((e) => ({
            text: `${e.school} — ${e.degree} (${e.period})`,
            tone: 'normal' as const,
          }))
        );
        return;
      }

      if (cmd === 'achievements') {
        pushEntry(
          trimmed,
          ACHIEVEMENTS.map((a) => ({
            text: `★ ${a.title} [${a.metric}]: ${a.detail}`,
            tone: 'normal' as const,
          }))
        );
        return;
      }

      if (cmd === 'contact') {
        pushEntry(trimmed, [
          { text: `Email:    ${getEmail()}`, tone: 'normal' },
          { text: `Phone:    ${getPhone()}`, tone: 'normal' },
          { text: `GitHub:   ${PROFILE.github}`, tone: 'accent' },
          { text: `LinkedIn: ${PROFILE.linkedin}`, tone: 'accent' },
        ]);
        return;
      }

      if (cmd === 'github') {
        window.open(PROFILE.github, '_blank', 'noopener,noreferrer');
        pushEntry(trimmed, [{ text: `Opening ${PROFILE.github}...`, tone: 'success' }]);
        return;
      }

      if (cmd === 'linkedin') {
        window.open(PROFILE.linkedin, '_blank', 'noopener,noreferrer');
        pushEntry(trimmed, [{ text: `Opening ${PROFILE.linkedin}...`, tone: 'success' }]);
        return;
      }

      if (cmd === 'resume') {
        window.open(PROFILE.resumeUrl, '_blank', 'noopener,noreferrer');
        pushEntry(trimmed, [{ text: 'Opening RounakDeyResume.pdf...', tone: 'success' }]);
        return;
      }

      if (cmd === 'neofetch') {
        pushEntry(
          trimmed,
          getNeofetchLines(THEMES[theme].label).map((text, idx) => ({
            text,
            tone: idx === 0 ? 'accent' : idx === 1 ? 'muted' : 'normal',
          }))
        );
        return;
      }

      if (cmd === 'fortune') {
        const quote = FORTUNE_QUOTES[Math.floor(Math.random() * FORTUNE_QUOTES.length)];
        pushEntry(trimmed, [{ text: quote, tone: 'accent' }]);
        return;
      }

      if (cmd === 'theme') {
        const target = arg.toLowerCase() as ThemeId;
        if (target && THEMES[target]) {
          onThemeChange(target);
          pushEntry(trimmed, [
            { text: `Theme switched to ${THEMES[target].label}.`, tone: 'success' },
          ]);
        } else {
          pushEntry(trimmed, [
            {
              text: `Current: ${theme}. Available: ${THEME_IDS.join(', ')} (usage: theme <name>)`,
              tone: 'normal',
            },
          ]);
        }
        return;
      }

      if (cmd === 'sudo' && arg.toLowerCase() === 'hire-me') {
        pushEntry(trimmed, [
          { text: '[sudo] verifying engineering credentials...', tone: 'muted' },
          ...getHireCheckLines().map((text, i, arr) => ({
            text,
            tone: (i === arr.length - 1 ? 'accent' : 'success') as 'accent' | 'success',
          })),
        ]);
        return;
      }

      if (cmd === 'copy') {
        const card = `${PROFILE.name} | ${getEmail()} | ${getPhone()} | ${PROFILE.github}`;
        onCopy(card, 'Contact card');
        pushEntry(trimmed, [{ text: 'Attempting to copy contact card...', tone: 'muted' }]);
        return;
      }

      if (cmd === 'meow') {
        pushEntry(trimmed, [
          { text: '  /\\_/\\  ', tone: 'accent' },
          { text: ' ( o.o )  > "ship resilient backends, human"', tone: 'accent' },
          { text: '  > ^ <', tone: 'accent' },
        ]);
        return;
      }

      if (cmd === 'ls') {
        pushEntry(trimmed, [
          { text: 'overview/   projects/   experience/   about/   RounakDeyResume.pdf', tone: 'normal' },
        ]);
        return;
      }

      if (cmd === 'pwd') {
        pushEntry(trimmed, [{ text: '/home/ricky16x/portfolio', tone: 'normal' }]);
        return;
      }

      if (cmd === 'date') {
        pushEntry(trimmed, [{ text: new Date().toString(), tone: 'normal' }]);
        return;
      }

      if (cmd === 'exit') {
        onClose();
        return;
      }

      pushEntry(trimmed, [
        { text: `Command not found: ${cmd}. Type "help" to see available commands.`, tone: 'warn' },
      ]);
    },
    [onClose, onCopy, onNavigate, onThemeChange, pushEntry, theme]
  );

  // Only run opening initialization when `open` transitions from false -> true
  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    const justClosed = !open && prevOpenRef.current;
    prevOpenRef.current = open;

    if (justOpened) {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      setMinimized(false);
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
                    text: 'Type "help" or click a quick command below. Press Tab to autocomplete.',
                    tone: 'muted',
                  },
                ],
              },
            ]
      );
      if (initialCommand) {
        window.setTimeout(() => executeCommand(initialCommand), 40);
      }
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }

    if (justClosed) {
      restoreFocusRef.current?.focus();
    }
  }, [open, initialCommand, executeCommand]);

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
      if (e.key === 'Tab' && dialogRef.current) {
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

  if (!open) return null;

  if (minimized) {
    return (
      <div className="surface-card fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border px-3 py-2 shadow-2xl">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="flex items-center gap-2 font-mono text-xs text-primary hover:underline"
        >
          <TerminalIcon className="h-3.5 w-3.5 accent-text" />
          <span>{PROFILE.handle}@portfolio:~</span>
          <span className="elevated-box rounded border px-1.5 py-0.5 text-xs text-secondary">
            minimized
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMinimized(false)}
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
    } else if (e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      const raw = input.trimStart().toLowerCase();
      if (!raw) return;

      if (raw.startsWith('sudo ')) {
        const sub = raw.slice(5);
        if ('hire-me'.startsWith(sub)) setInput('sudo hire-me');
        return;
      }
      if (raw === 'sudo') {
        setInput('sudo hire-me');
        return;
      }
      if (raw.startsWith('cd ')) {
        const sub = raw.slice(3);
        const match = CD_TARGETS.find((t) => t.startsWith(sub));
        if (match) setInput(`cd ${match}`);
        return;
      }
      if (raw.startsWith('project ')) {
        const sub = raw.slice(8);
        const match = PROJECTS.find((p) => p.id.startsWith(sub));
        if (match) setInput(`project ${match.id}`);
        return;
      }
      if (raw.startsWith('theme ')) {
        const sub = raw.slice(6);
        const match = THEME_IDS.find((t) => t.startsWith(sub));
        if (match) setInput(`theme ${match}`);
        return;
      }

      const cmdMatch = SINGLE_COMMANDS.find((c) => c.startsWith(raw));
      if (cmdMatch) {
        setInput(cmdMatch === 'sudo' ? 'sudo hire-me' : cmdMatch);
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
        return 'text-amber-400';
      case 'muted':
        return 'text-secondary';
      default:
        return 'text-primary';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Interactive portfolio terminal"
        className={`surface-card flex flex-col overflow-hidden rounded-xl border shadow-2xl transition-all duration-200 ${
          maximized ? 'h-[90dvh] w-full max-w-6xl' : 'h-[32rem] max-h-[85dvh] w-full max-w-3xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Titlebar with working macOS window controls */}
        <div
          className="elevated-box flex items-center justify-between border-b px-4 py-2.5"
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
              onClick={() => setMaximized((prev) => !prev)}
              title={maximized ? 'Restore size' : 'Maximize terminal'}
              aria-label={maximized ? 'Restore size' : 'Maximize terminal'}
              className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 transition hover:bg-emerald-400"
            >
              <Maximize2 className="h-2 w-2 text-emerald-950 opacity-0 group-hover:opacity-100" />
            </button>
            <span className="ml-2 font-mono text-xs text-secondary">
              {PROFILE.handle}@portfolio:~
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEntries([])}
              className="surface-card inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-xs text-secondary hover:text-primary"
              title="Clear terminal"
            >
              <Trash2 className="h-3 w-3" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-secondary hover:text-primary"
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
          className="flex-1 space-y-3 overflow-y-auto p-4 font-mono text-xs leading-relaxed sm:text-[13px]"
        >
          {entries.map((entry) => (
            <div key={entry.id} className="space-y-1">
              {entry.command && (
                <div className="flex items-center gap-1.5 text-secondary">
                  <span className="secondary-accent-text">{PROFILE.handle}@portfolio:~$</span>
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
          className="elevated-box flex items-center gap-2 border-t px-4 py-3 font-mono text-xs sm:text-[13px]"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <label htmlFor="terminal-cmd-input" className="sr-only">
            Terminal command input
          </label>
          <span className="secondary-accent-text shrink-0">{PROFILE.handle}@portfolio:~$</span>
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
            className="w-full bg-transparent text-primary outline-none"
          />
        </form>
      </div>
    </div>
  );
};
