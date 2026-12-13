import React, { useEffect, useRef, useState } from 'react';
import { Check, FileText, Mail, RotateCcw } from 'lucide-react';
import { getEmail, getHireCheckLines, getNeofetchLines, LineColor, PROFILE, THEMES, ThemeId } from '../data/portfolio';
import { useReducedMotion } from '../lib/hooks';
import { PlaneIcon } from './Plane';

interface SceneProps {
  /** True once the intro has played, so reopening the terminal does not replay it. */
  played: boolean;
  onPlayed: () => void;
}

/** Milliseconds since mount, counting up to `total`. Jumps to the end when skipped. */
function useElapsed(total: number, skip: boolean, onEnd: () => void): number {
  const [elapsed, setElapsed] = useState(0);
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  });
  useEffect(() => {
    if (skip) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const t = Math.min(total, performance.now() - start);
      setElapsed(t);
      if (t >= total) {
        window.clearInterval(id);
        onEndRef.current();
      }
    }, 40);
    return () => window.clearInterval(id);
  }, [total, skip]);
  return skip ? total : elapsed;
}

/* ------------------------------------------------------------- neofetch */

const W = 42;
const H = 12;
const PLANE = ['|\\', '| \\________', '>__o_o_o_o_)'];
const TAXIING = [
  ' __',
  ' \\ \\__________________',
  '  \\_o_o_o_o_o_o_o_o_o_)',
  "     'o'  \\__\\    'o'",
];
const CITY = [
  '      _           |        __     ',
  '  __ | |  _   /\\  |  ___  |  |  _  ',
  ' |  || |_| |_|  |_|_|   |_|  |_| |_',
];
const STARS: [number, number][] = [[3, 1], [9, 4], [15, 0], [20, 3], [27, 1], [31, 4], [38, 5], [6, 3], [24, 5], [13, 2]];

type Cell = { ch: string; tone: string };

function drawScene(tick: number): Cell[][] {
  const grid: Cell[][] = Array.from({ length: H }, () => Array.from({ length: W }, () => ({ ch: ' ', tone: '' })));
  const put = (text: string, x: number, y: number, tone: string, solid = false) => {
    const first = text.search(/\S/);
    Array.from(text).forEach((ch, i) => {
      const col = x + i;
      if (col < 0 || col >= W || (ch === ' ' && !(solid && i > first))) return;
      grid[y][col] = { ch, tone };
    });
  };
  STARS.forEach(([x, y], i) => put('.+*+. '[Math.floor(tick / 4 + i * 2) % 6], x, y, 'text-warn'));
  put('.-.', 36, 0, 'text-warn');
  put("'-'", 36, 1, 'text-warn');
  CITY.forEach((row, i) => put(row, 3, 5 + i, 'text-secondary'));
  const planeX = (Math.floor(tick * 0.7) % (W + 34)) - 22;
  PLANE.forEach((row, i) => put(row, planeX, 1 + i, 'text-primary', true));
  put('- - ~ ~', planeX - 8, 3, 'text-secondary');
  const taxiX = (tick % (W + 34)) - 28;
  put(Array.from({ length: W }, (_, i) => (i % 6 === 0 ? '*' : '_')).join(''), 0, 11, 'text-good');
  TAXIING.forEach((row, i) => put(row, taxiX, 7 + i, 'accent-text', true));
  return grid;
}

const AsciiScene: React.FC<{ live: boolean }> = ({ live }) => {
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(36);
  const running = live && !reduced;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 90);
    return () => window.clearInterval(id);
  }, [running]);

  return (
    <pre aria-hidden="true" className="shrink-0 overflow-hidden rounded-xl bg-elevated p-3 text-[0.72rem] leading-[1.2] font-semibold">
      {drawScene(tick).map((row, y) => {
        // Merge neighbours of the same colour so each frame stays a handful of spans
        const runs: Cell[] = [];
        row.forEach((cell) => {
          const prev = runs[runs.length - 1];
          if (prev && prev.tone === cell.tone) prev.ch += cell.ch;
          else runs.push({ ...cell });
        });
        return (
          <div key={y}>
            {runs.map((run, i) => (
              <span key={i} className={run.tone}>{run.ch}</span>
            ))}
          </div>
        );
      })}
    </pre>
  );
};

const SWATCHES: LineColor[] = ['red', 'orange', 'yellow', 'green', 'blue', 'violet', 'home'];
const CHARS_PER_MS = 0.28;

export const NeofetchScene: React.FC<SceneProps & { theme: ThemeId; live: boolean }> = ({ played, onPlayed, theme, live }) => {
  const reduced = useReducedMotion();
  const lines = getNeofetchLines(THEMES[theme].label);
  const totalChars = lines.join('').length;
  const typeMs = totalChars / CHARS_PER_MS;
  const elapsed = useElapsed(typeMs + 600, played || reduced, onPlayed);
  const typed = elapsed * CHARS_PER_MS;
  const starts = lines.map((_, i) => lines.slice(0, i).join('').length);

  return (
    <div className="flex flex-wrap items-start gap-5 py-1">
      <AsciiScene live={live} />
      <div className="min-w-0 flex-1 basis-72">
        <p className="sr-only">{lines.join('. ')}</p>
        <div aria-hidden="true">
          {lines.map((line, i) => {
            const shown = line.slice(0, Math.max(0, Math.floor(typed - starts[i])));
            const colon = line.match(/^\w+:\s*/)?.[0].length ?? 0;
            const typing = typed > starts[i] && typed < starts[i] + line.length;
            return (
              <p key={i} className={`min-h-[1.5em] break-words ${i === 0 ? 'text-lg font-semibold accent-text' : ''}`}>
                <span className="font-semibold accent-text">{shown.slice(0, colon)}</span>
                {shown.slice(colon)}
                {typing && <span className="inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-accent" />}
              </p>
            );
          })}
          <div className="mt-3 flex h-6 gap-1.5">
            {SWATCHES.map((c, i) => elapsed > typeMs + i * 70 && <span key={c} className={`line-${c} animate-modal-in h-6 w-6 rounded-full bg-line`} />)}
          </div>
        </div>
      </div>
    </div>
  );
};

/* --------------------------------------------------------- sudo hire-me */

const PASSWORD_MS = 1300;
const STOP_MS = 800;
const CHECKS = getHireCheckLines().slice(0, -1).map((l) => l.replace(/^✓\s*/, ''));
const TAKEOFF_AT = PASSWORD_MS + CHECKS.length * STOP_MS;
const PASS_AT = TAKEOFF_AT + 1500;
const HIRE_TOTAL = PASS_AT + 900;
const CHECK_LINES: LineColor[] = ['red', 'green', 'blue', 'yellow'];

const CONFETTI = Array.from({ length: 36 }, (_, i) => ({
  x: (i * 47) % 100,
  delay: (i * 83) % 900,
  drift: ((i * 31) % 80) - 40,
  color: SWATCHES[i % SWATCHES.length],
}));

const Runway: React.FC<{ still: boolean }> = ({ still }) => (
  <div aria-hidden="true" className="runway relative h-40 overflow-hidden rounded-2xl">
    <div className="stars absolute inset-0 [--star:white]" />
    {/* City lights */}
    <div className="absolute inset-x-0 bottom-5 flex items-end gap-1 opacity-70">
      {Array.from({ length: 28 }, (_, i) => (
        <span key={i} className="flex-1 bg-[#2c356f]" style={{ height: `${10 + ((i * 29) % 34)}px` }} />
      ))}
    </div>
    <div className="absolute inset-x-0 bottom-0 h-5 bg-[#0a0d24]">
      <div className={`runway-lights mt-2 h-1 ${still ? '' : 'runway-run'}`} />
    </div>
    <div className={`absolute flex items-center ${still ? 'top-8 left-[18%]' : 'takeoff'}`}>
      <span className="rounded-md bg-[#ffd640] px-3 py-1 font-sans text-lg font-black whitespace-nowrap text-[#14172b] sm:text-xl">
        HIRE ROUNAK
      </span>
      <span className="h-0.5 w-8 bg-white/80" />
      <PlaneIcon className="h-14 w-14 text-white" />
    </div>
    {!still &&
      CONFETTI.map((c, i) => (
        <span
          key={i}
          className={`line-${c.color} confetti absolute -top-3 h-2.5 w-1.5 rounded-[1px] bg-line`}
          style={{ left: `${c.x}%`, animationDelay: `${c.delay}ms`, '--drift': `${c.drift}px` } as React.CSSProperties}
        />
      ))}
  </div>
);

const BoardingPass: React.FC = () => (
  <div className="line-home animate-pass surface-card flex flex-col overflow-hidden rounded-2xl border font-sans sm:flex-row">
    <div className="flex-1">
      <div className="flex items-center justify-between accent-bg px-5 py-2.5 font-extrabold">
        <span>Boarding pass</span>
        <PlaneIcon className="h-6 w-6" />
      </div>
      <div className="px-5 py-4">
        <div className="flex items-center gap-3">
          <p>
            <span className="block text-xs text-secondary">From</span>
            <span className="text-xl font-black sm:text-2xl">IIIT Delhi</span>
          </p>
          <div aria-hidden="true" className="relative mx-1 h-6 min-w-8 flex-1">
            <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-strong" />
            <span className="shuttle-once absolute top-0 accent-text"><PlaneIcon /></span>
          </div>
          <p className="text-right">
            <span className="block text-xs text-secondary">To</span>
            <span className="text-xl font-black sm:text-2xl">Your team</span>
          </p>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
          {[['Passenger', PROFILE.name], ['Class', 'Backend'], ['Seat', '16X'], ['Graduates', '2027']].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-secondary">{k}</dt>
              <dd className="font-extrabold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
    <div className="flex flex-col justify-center gap-2 border-t border-dashed border-strong p-4 sm:w-48 sm:border-t-0 sm:border-l-2">
      <span aria-hidden="true" className="barcode mb-1 h-9" />
      <a href={`mailto:${getEmail()}`} className="btn btn-sm btn-primary"><Mail className="h-4 w-4" /> Email me</a>
      <a href={PROFILE.resumeUrl} target="_blank" rel="noreferrer" className="btn btn-sm"><FileText className="h-4 w-4" /> Resume</a>
    </div>
  </div>
);

const HireRun: React.FC<SceneProps> = ({ played, onPlayed }) => {
  const reduced = useReducedMotion();
  const still = played || reduced;
  const elapsed = useElapsed(HIRE_TOTAL, still, onPlayed);
  const dots = Math.min(10, Math.floor(elapsed / 100));
  const ride = Math.min(1, Math.max(0, (elapsed - PASSWORD_MS) / (CHECKS.length * STOP_MS)));
  const passed = Math.floor(ride * CHECKS.length + 0.001);

  return (
    <div className="space-y-4 py-1">
      <p className="text-secondary">[sudo] password for recruiter: {'•'.repeat(dots)}</p>

      {elapsed >= PASSWORD_MS && (
        <div className="animate-line-in rounded-2xl bg-elevated p-4">
          <div aria-hidden="true" className="relative mx-5 h-8">
            <span className="absolute inset-x-0 top-3.5 h-1.5 rounded-full bg-strong opacity-50" />
            <span className="rail line-green absolute top-3.5 left-0 h-1.5" style={{ width: `${ride * 100}%` }} />
            {CHECKS.map((_, i) => (
              <span key={i} className={`line-${passed > i ? 'green' : CHECK_LINES[i]} stop absolute top-[0.55rem] -translate-x-1/2`} style={{ left: `${((i + 1) / CHECKS.length) * 100}%` }} />
            ))}
            <svg viewBox="0 0 64 24" className="absolute top-0.5 h-7 w-18 -translate-x-1/2" style={{ left: `${ride * 100}%` }}>
              <path d="M6 2H44C54 2 62 10 62 18C62 20 61 21 59 21H6C4 21 2 19 2 17V6C2 4 4 2 6 2Z" fill="var(--text-primary)" stroke="var(--bg-elevated)" strokeWidth="2" />
              {[8, 20, 32].map((x) => <rect key={x} x={x} y="7" width="8" height="6" rx="1.5" fill="var(--line)" />)}
              <path d="M45 7H48C52 8 55 11 56 13H45Z" fill="var(--line)" />
            </svg>
          </div>
          <ul className="mt-4 min-h-28 space-y-1.5">
            {CHECKS.slice(0, passed).map((line) => (
              <li key={line} className="animate-line-in flex items-start gap-2 text-good">
                <Check className="mt-1 h-4 w-4 shrink-0" strokeWidth={3} /> {line}
              </li>
            ))}
            {passed < CHECKS.length && <li className="animate-pulse text-secondary">Checking stop {passed + 1} of {CHECKS.length}…</li>}
          </ul>
        </div>
      )}

      {elapsed >= TAKEOFF_AT && (
        <>
          <p className="animate-modal-in text-lg font-semibold text-good">Access granted. Cleared for takeoff.</p>
          <Runway still={still} />
        </>
      )}
      {elapsed >= PASS_AT && <BoardingPass />}
    </div>
  );
};

export const HireScene: React.FC<SceneProps> = ({ played, onPlayed }) => {
  const reduced = useReducedMotion();
  const [replays, setReplays] = useState(0);
  // Fixed at mount, so finishing the intro does not swap the running scene for its still version
  const [startDone, setStartDone] = useState(played);
  return (
    <div>
      <HireRun
        key={replays}
        played={startDone}
        onPlayed={onPlayed}
      />
      {played && !reduced && (
        <button
          type="button"
          onClick={() => {
            setStartDone(false);
            setReplays((n) => n + 1);
          }}
          className="mt-2 inline-flex items-center gap-1.5 py-1 font-sans text-sm font-bold text-secondary hover:text-primary"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Play again
        </button>
      )}
    </div>
  );
};

