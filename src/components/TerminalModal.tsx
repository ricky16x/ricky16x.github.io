import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, Trash2, Terminal as TerminalIcon, Maximize2, Minimize2 } from 'lucide-react';
import {
  ACHIEVEMENTS,
  EDUCATION,
  EXPERIENCES,
  FORTUNE_QUOTES,
  PROFILE,
  PROJECTS,
  SKILL_GROUPS,
  TERMINAL_COMMANDS,
  THEMES,
  ThemeId,
} from '../data/portfolio';

export type PageRoute = '/' | '/projects' | '/experience' | '/about';

interface TerminalModalProps {
  open: boolean;
  initialCommand?: string;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  onCopy: (text: string, label: string) => void;
  onNavigate: (route: PageRoute) => void;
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
  'project deferra',
  'cd projects',
  'sudo hire-me',
];

export const TerminalModal: React.FC<TerminalModalProps> = ({
  open,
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
        const target = arg.toLowerCase().replace(/^\//, '');
        if (!target || target === '~' || target === 'home') {
          onNavigate('/');
          pushEntry(trimmed, [{ text: 'Navigated to / (Overview)', tone: 'success' }]);
        } else if (target === 'projects' || target === 'project') {
          onNavigate('/projects');
          pushEntry(trimmed, [{ text: 'Navigated to /projects', tone: 'success' }]);
        } else if (target === 'experience' || target === 'research') {
          onNavigate('/experience');
          pushEntry(trimmed, [{ text: 'Navigated to /experience', tone: 'success' }]);
        } else if (target === 'about' || target === 'skills' || target === 'resume') {
          onNavigate('/about');
          pushEntry(trimmed, [{ text: 'Navigated to /about', tone: 'success' }]);
        } else {
          pushEntry(trimmed, [
            { text: `cd: no such page "${arg}". Try: ~, projects, experience, about`, tone: 'warn' },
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
          { text: '  cd <page>          Navigate pages (~ | projects | experience | about)', tone: 'normal' },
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
            text: `  • ${p.id.padEnd(14, ' ')} — ${p.tagline}${p.startDate ? ` (${p.startDate})` : ''}`,
            tone: 'normal' as const,
          })),
        ]);
        return;
      }

      if (cmd === 'project') {
        if (!arg) {
          pushEntry(trimmed, [
            { text: 'Usage: project <name> (e.g. project deferra, project verdis-go)', tone: 'warn' },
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
          ...(match.github ? [{ text: `GitHub: ${match.github}`, tone: 'accent' as const }] : []),
          ...(match.demo ? [{ text: `Live demo: ${match.demo}`, tone: 'accent' as const }] : []),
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
          { text: `Email:    ${PROFILE.email}`, tone: 'normal' },
          { text: `Phone:    ${PROFILE.phone}`, tone: 'normal' },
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
        pushEntry(trimmed, [
          { text: `ricky16x@iiitd`, tone: 'accent' },
          { text: `--------------`, tone: 'muted' },
          { text: `OS:       IIIT Delhi B.Tech CSE (2023–2027)`, tone: 'normal' },
          { text: `Role:     Backend Engineer / Systems Builder`, tone: 'normal' },
          { text: `Intern:   Vibrant Biosolutions (Java/Spring Boot/PostgreSQL)`, tone: 'normal' },
          { text: `Research: Network Security Lab (NDSS 2027 submission)`, tone: 'normal' },
          { text: `Flagship: TICKR (12-svc) • Deferra (8-svc) • Verdis-Go (79K/s)`, tone: 'normal' },
          { text: `Ratings:  LeetCode Knight (2003) • JEE Main Top 1%`, tone: 'success' },
        ]);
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
              text: `Current: ${theme}. Available: obsidian, midnight, aurora (usage: theme <name>)`,
              tone: 'normal',
            },
          ]);
        }
        return;
      }

      if (cmd === 'sudo' && arg.toLowerCase() === 'hire-me') {
        pushEntry(trimmed, [
          { text: '[sudo] password for recruiter: ********', tone: 'muted' },
          { text: '✓ Verified: Strong fundamentals in Go, Java/Spring Boot, C++17, PostgreSQL', tone: 'success' },
          { text: '✓ Verified: TICKR (12-svc trading engine) + Deferra + Verdis-Go (79K/s)', tone: 'success' },
          { text: `Reach out at ${PROFILE.email} or ${PROFILE.phone}`, tone: 'accent' },
        ]);
        return;
      }

      if (cmd === 'copy') {
        const card = `${PROFILE.name} | ${PROFILE.email} | ${PROFILE.phone} | ${PROFILE.github}`;
        onCopy(card, 'Contact card');
        pushEntry(trimmed, [{ text: 'Contact card copied to clipboard.', tone: 'success' }]);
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

  useEffect(() => {
    if (!open) return;
    setMinimized(false);
    if (entries.length === 0) {
      setEntries([
        {
          id: 0,
          lines: [
            { text: `Welcome to ${PROFILE.handle}@portfolio — interactive engineering shell.`, tone: 'accent' },
            { text: 'Type "help" or click a quick command below. Use the window dots to close, minimize, or maximize.', tone: 'muted' },
          ],
        },
      ]);
    }
    if (initialCommand) {
      window.setTimeout(() => executeCommand(initialCommand), 60);
    }
    window.setTimeout(() => inputRef.current?.focus(), 40);
  }, [open, initialCommand, executeCommand]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [entries, minimized]);

  useEffect(() => {
    if (!open || minimized) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, minimized, onClose]);

  if (!open) return null;

  // Minimized floating dock bar
  if (minimized) {
    return (
      <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0c111b]/95 px-3 py-2 shadow-2xl backdrop-blur">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="flex items-center gap-2 font-mono text-xs text-slate-200 hover:text-white"
        >
          <TerminalIcon className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
          <span>{PROFILE.handle}@portfolio:~</span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
            minimized
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          title="Restore terminal"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
          title="Close terminal"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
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
      const q = input.trim().toLowerCase();
      if (!q) return;
      const match = TERMINAL_COMMANDS.map((c) => c.command.split(' ')[0]).find((c) =>
        c.startsWith(q)
      );
      if (match) setInput(match);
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
        return 'text-emerald-400';
      case 'warn':
        return 'text-amber-400';
      case 'muted':
        return 'text-slate-500';
      default:
        return 'text-slate-200';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Interactive portfolio terminal"
    >
      <div
        className={`flex flex-col overflow-hidden rounded-2xl border border-slate-700/90 bg-[#080c13] shadow-2xl transition-all duration-200 ${
          maximized ? 'h-[92vh] w-full max-w-6xl' : 'h-[34rem] w-full max-w-3xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Titlebar with working macOS window controls */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0c111b] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              title="Close terminal"
              aria-label="Close terminal"
              className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-500/90 transition hover:bg-rose-400"
            >
              <X className="h-2.5 w-2.5 text-rose-950 opacity-0 group-hover:opacity-100" />
            </button>
            <button
              type="button"
              onClick={() => setMinimized(true)}
              title="Minimize terminal"
              aria-label="Minimize terminal"
              className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400/90 transition hover:bg-amber-300"
            >
              <Minimize2 className="h-2 w-2 text-amber-950 opacity-0 group-hover:opacity-100" />
            </button>
            <button
              type="button"
              onClick={() => setMaximized((prev) => !prev)}
              title={maximized ? 'Restore size' : 'Maximize terminal'}
              aria-label={maximized ? 'Restore size' : 'Maximize terminal'}
              className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500/90 transition hover:bg-emerald-400"
            >
              <Maximize2 className="h-2 w-2 text-emerald-950 opacity-0 group-hover:opacity-100" />
            </button>
            <span className="ml-2 font-mono text-xs text-slate-400">
              {PROFILE.handle}@portfolio:~
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEntries([])}
              className="inline-flex items-center gap-1 rounded-md border border-slate-800 px-2 py-1 font-mono text-[11px] text-slate-400 hover:border-slate-700 hover:text-white"
              title="Clear terminal"
            >
              <Trash2 className="h-3 w-3" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close terminal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Quick Command Chips */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-800/80 bg-[#0a0f18] px-4 py-2">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => executeCommand(cmd)}
              className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-0.5 font-mono text-[11px] text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              {cmd}
            </button>
          ))}
        </div>

        {/* Output */}
        <div
          ref={scrollRef}
          onClick={() => inputRef.current?.focus()}
          className="flex-1 space-y-3 overflow-y-auto p-4 font-mono text-xs leading-relaxed sm:text-[13px]"
        >
          {entries.map((entry) => (
            <div key={entry.id} className="space-y-1">
              {entry.command && (
                <div className="flex items-center gap-1.5 text-slate-400">
                  <span className="text-emerald-400">{PROFILE.handle}@portfolio:~$</span>
                  <span className="text-white">{entry.command}</span>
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
          className="flex items-center gap-2 border-t border-slate-800 bg-[#0a0f18] px-4 py-3 font-mono text-xs sm:text-[13px]"
        >
          <span className="shrink-0 text-emerald-400">{PROFILE.handle}@portfolio:~$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="type a command (e.g. help, neofetch, cd projects)..."
            spellCheck={false}
            autoComplete="off"
            className="w-full bg-transparent text-slate-100 placeholder-slate-600 outline-none"
          />
        </form>
      </div>
    </div>
  );
};
