import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Shuffle } from 'lucide-react';
import {
  GLIDER_CALLSIGN, isTowerOver, makeTraffic, POLICIES, requestRunway, runPolicy, runwayWait, startTower, stepTower, Strip, TowerState,
} from '../../lib/aviation';
import { foundEgg } from '../../lib/eggs';
import { usePlaying } from '../../lib/hooks';
import { sounds } from '../../lib/sound';
import { PLANE_PATH } from '../Plane';
import { awardStars } from '../../lib/stars';
import { GameLayout, Stat, StarGoal } from './Layout';

const ROLL_SECONDS = 1.5;
const SIZE: Record<Strip['wake'], number> = { Light: 0.75, Medium: 1.15, Heavy: 1.7 };
const TONE: Record<Strip['wake'], string> = { Light: 'line-blue', Medium: 'line-green', Heavy: 'line-red' };
const FILL: Record<Strip['wake'], string> = { Light: '#7dbdff', Medium: '#4fe097', Heavy: '#ff8592' };
/** Enough places that the board rarely has to grow. */
const PLACES = 9;
const newSeed = () => Math.floor(Math.random() * 1e9);

/** An aircraft waiting its turn, with the number that clears it. */
const Waiting: React.FC<{ strip: Strip; x: number; y: number; turn?: number; linedUp: boolean; urgent: boolean }> = ({ strip, x, y, turn = 0, linedUp, urgent }) => (
  <g className="waiting" style={{ transform: `translate(${x}px, ${y}px)` }}>
    {(linedUp || urgent) && <circle r="21" fill="none" stroke={linedUp ? '#ffd640' : '#ff5b6c'} strokeWidth="2.5" />}
    <path d={PLANE_PATH} transform={`rotate(${turn}) scale(${0.7 + SIZE[strip.wake] * 0.38})`} fill={FILL[strip.wake]} />
    <text y="-23" textAnchor="middle" fontSize="13" fontWeight="800" fill="#f5f6ff">{strip.slot + 1}</text>
  </g>
);

const Runway: React.FC<{ state: TowerState }> = ({ state }) => {
  const queue = (kind: Strip['kind']) => state.strips.filter((s) => s.kind === kind).sort((a, b) => a.id - b.id);
  const marks = (s: Strip) => ({ linedUp: state.linedUp === s.id, urgent: s.deadline - state.time < 4 });
  // Nothing is left mid-roll once the shift is over
  const last = isTowerOver(state) ? null : state.last;
  const since = last ? state.time - last.at : 99;
  const t = since / ROLL_SECONDS;
  const locked = state.strips.length > 0 && state.strips.every((s) => runwayWait(state, s) > 0);
  // Wake left behind by the last aircraft, fading as it settles
  const wake = last ? Math.max(0, 1 - since / { Light: 1.6, Medium: 4.5, Heavy: 6.5 }[last.strip.wake]) : 0;
  let plane = null;
  if (last && t < 1) {
    // Arrivals slow down as they roll out, departures speed up.
    const landing = last.strip.kind === 'arrival';
    const eased = landing ? 1 - (1 - t) ** 2 : t ** 2;
    const x = landing ? -30 + eased * 600 : 90 + eased * 760;
    const lift = landing ? Math.max(0, 1 - t * 5) : Math.max(0, (t - 0.65) * 2.9);
    const size = SIZE[last.strip.wake];
    plane = (
      <g opacity={landing ? Math.min(1, (1 - t) * 5) : 1}>
        <path d={PLANE_PATH} transform={`translate(${x + 5 + lift * 10} ${52 + lift * 22}) scale(${size})`} fill="#000" opacity="0.35" />
        <path d={PLANE_PATH} transform={`translate(${x} 50) scale(${size * (1 + lift * 0.35)})`} fill="#fff" />
      </g>
    );
  }
  return (
    <svg viewBox="-200 -24 1000 206" className="block w-full" aria-hidden="true">
      <rect x="-200" y="-24" width="1000" height="206" fill="#1d3b34" />
      {/* Mown grass, the taxiway and the way onto the runway */}
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={-200 + i * 100} y="-24" width="50" height="206" fill="#fff" opacity="0.025" />
      ))}
      <path d="M62 50V142H800" fill="none" stroke="#3a4052" strokeWidth="38" strokeLinejoin="round" />
      <path d="M62 78V142H800" fill="none" stroke="#ffd640" strokeWidth="1.6" strokeDasharray="10 8" opacity="0.7" />
      <path d="M43 88H81" stroke={locked ? '#ff5b6c' : '#4be393'} strokeWidth="4" />
      <path d="M-200 50H30" stroke="#f5f6ff" strokeWidth="1.5" strokeDasharray="3 9" opacity="0.45" />
      <rect x="40" y="22" width="720" height="56" rx="3" fill="#2b2f3f" />
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x="50" y={27 + i * 8.2} width="30" height="4.5" fill="#f5f6ff" />
      ))}
      <text x="104" y="50" transform="rotate(90 104 50)" textAnchor="middle" dominantBaseline="central" fill="#f5f6ff" fontSize="24" fontWeight="800">09</text>
      <path d="M140 50H740" stroke="#f5f6ff" strokeWidth="3" strokeDasharray="30 22" />
      {wake > 0 && last && (
        <g fill="none" stroke="#b7bfea" strokeWidth="3" opacity={wake * 0.75}>
          {Array.from({ length: 9 }, (_, i) => {
            const r = 5 * SIZE[last.strip.wake] * (1.6 - wake * 0.6);
            return (
              <g key={i}>
                <circle cx={170 + i * 66} cy={50 - 9 * SIZE[last.strip.wake]} r={r} strokeDasharray={`${r * 4.2} 9`} transform={`rotate(${state.time * 260} ${170 + i * 66} ${50 - 9 * SIZE[last.strip.wake]})`} />
                <circle cx={170 + i * 66} cy={50 + 9 * SIZE[last.strip.wake]} r={r} strokeDasharray={`${r * 4.2} 9`} transform={`rotate(${-state.time * 260} ${170 + i * 66} ${50 + 9 * SIZE[last.strip.wake]})`} />
              </g>
            );
          })}
        </g>
      )}
      {Array.from({ length: 19 }, (_, i) => (
        <g key={i} fill={locked ? '#ff5b6c' : '#4be393'}>
          <circle cx={44 + i * 39.5} cy="16" r="2.6" />
          <circle cx={44 + i * 39.5} cy="84" r="2.6" />
        </g>
      ))}
      {queue('arrival').map((s, i) => (
        <Waiting key={s.id} strip={s} x={-2 - i * 47} y={50} {...marks(s)} />
      ))}
      {queue('departure').map((s, i) => (
        <Waiting key={s.id} strip={s} x={i === 0 ? 62 : 72 + i * 56} y={i === 0 ? 118 : 142} turn={i === 0 ? -90 : 180} {...marks(s)} />
      ))}
      {plane}
    </svg>
  );
};

const Results: React.FC<{ seed: number; moved: number }> = ({ seed, moved }) => {
  const total = makeTraffic(seed).length;
  const rows = [
    { name: 'You', rule: '', moved, you: true },
    ...POLICIES.map((p) => ({ name: p.name, rule: p.rule, moved: runPolicy(seed, p.next), you: false })),
  ].sort((a, b) => b.moved - a.moved || Number(b.you) - Number(a.you));
  const beaten = rows.filter((r) => !r.you && r.moved < moved).length;
  return (
    <div className="animate-line-in" aria-live="polite">
      <p className="text-xl font-extrabold">
        {['No algorithm was harmed in that shift', 'You beat one algorithm', 'You beat two algorithms', 'You beat every algorithm'][beaten]}
      </p>
      <p className="text-secondary">The same {total} aircraft, handled by you and by three scheduling rules.</p>
      <ol className="mt-4 space-y-3">
        {rows.map((r) => (
          <li key={r.name} className={r.you ? '' : 'line-blue'}>
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-bold">
                {r.name} {r.rule && <span className="text-sm font-normal text-secondary">{r.rule}</span>}
              </span>
              <span className="font-mono font-semibold">
                {r.moved}/{total}
              </span>
            </p>
            <span className="mt-1 block h-3 rounded-full bg-elevated">
              <span className={`animate-grow-x block h-full rounded-full bg-line ${r.you ? '' : 'opacity-50'}`} style={{ width: `${(r.moved / total) * 100}%` }} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
};

export const OneRunway: React.FC = () => {
  const [seed, setSeed] = useState(newSeed);
  const [state, setState] = useState<TowerState>(() => startTower(seed));
  const [running, setRunning] = useState(false);
  const over = isTowerOver(state);
  const live = running && !over;
  usePlaying(live);
  // Lets the key handler read the current board without being rebuilt every frame
  const boardRef = useRef(state.strips);
  useEffect(() => {
    boardRef.current = state.strips;
  });

  useEffect(() => {
    if (!live) return;
    let frame = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      // A hidden tab stops the clock rather than skipping ahead
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      setState((s) => stepTower(s, dt));
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [live]);

  const clear = useCallback((id: number) => {
    setState((s) => requestRunway(s, id));
    sounds.click();
  }, []);

  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, [role="dialog"]')) return;
      const strip = boardRef.current.find((s) => s.slot === Number(e.key) - 1);
      if (strip && !e.repeat) clear(strip.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [live, clear]);

  const { last, missed, moved } = state;
  useEffect(() => {
    if (!last) return;
    const size = SIZE[last.strip.wake];
    if (last.strip.kind === 'arrival') sounds.landing(size);
    else sounds.takeoff(size);
    if (last.strip.callsign === GLIDER_CALLSIGN) foundEgg('glider');
  }, [last]);
  useEffect(() => {
    if (missed > 0) sounds.wrong();
  }, [missed]);
  useEffect(() => {
    if (!running || !over) return;
    sounds.fanfare();
    awardStars('one-runway', POLICIES.filter((p) => runPolicy(seed, p.next) < moved).length);
  }, [running, over, seed, moved]);

  const start = (nextSeed: number) => {
    setSeed(nextSeed);
    setState(startTower(nextSeed));
    setRunning(true);
  };

  return (
    <GameLayout
      stage={
        <>
          <div className="overflow-hidden rounded-2xl">
            <Runway state={state} />
          </div>
          <div className="mt-3 lg:min-h-76">
            {over ? (
              <Results seed={seed} moved={state.moved} />
            ) : (
              <ul className="grid grid-cols-2 content-start gap-2 xl:grid-cols-3" aria-label="Waiting for the runway">
                {Array.from({ length: Math.max(PLACES, ...state.strips.map((s) => s.slot + 1)) }, (_, slot) => {
                  const s = state.strips.find((x) => x.slot === slot);
                  if (!s) return <li key={slot} aria-hidden="true" className="min-h-19 rounded-xl border border-dashed border-subtle opacity-50 lg:min-h-16" />;
                  const wait = runwayWait(state, s);
                  const left = s.deadline - state.time;
                  const urgent = left < 4;
                  const linedUp = state.linedUp === s.id;
                  return (
                    <li key={slot} className={TONE[s.wake]}>
                      <button
                        key={s.id}
                        type="button"
                        aria-disabled={!live}
                        // Acts on press rather than release, which feels quicker under pressure
                        onPointerDown={(e) => {
                          if (live && e.button === 0) clear(s.id);
                        }}
                        onClick={(e) => {
                          if (live && e.detail === 0) clear(s.id);
                        }}
                        aria-label={`${s.callsign}, ${s.wake} ${s.kind}. ${linedUp ? 'Lined up' : 'Clear for the runway'}`}
                        className={`strip-in relative flex min-h-19 w-full touch-manipulation items-center gap-x-2.5 max-sm:flex-wrap overflow-hidden rounded-xl border border-l-[10px] px-2 py-1.5 text-left select-none active:scale-[0.97] lg:min-h-16 ${
                          linedUp ? 'accent-border accent-bg-soft' : live && wait === 0 ? 'accent-border bg-elevated' : 'border-subtle border-l-line! bg-elevated'
                        }`}
                      >
                        <span className="hidden w-3 font-mono text-sm text-secondary lg:block">{slot + 1}</span>
                        <span className="min-w-0 flex-1 max-sm:basis-full">
                          <span className="block truncate leading-tight font-extrabold">{s.callsign}</span>
                          <span className="block text-xs leading-tight text-secondary sm:text-sm">
                            {s.callsign === GLIDER_CALLSIGN ? 'Heavy, no fuel!' : `${s.wake} ${s.kind}`}
                          </span>
                        </span>
                        <span className="text-right font-mono text-xs leading-snug max-sm:flex max-sm:w-full max-sm:justify-between sm:text-sm">
                          <span className={`block font-semibold ${linedUp ? 'accent-text' : wait > 0 ? 'text-secondary' : 'text-good'}`}>
                            {linedUp ? `next ${wait.toFixed(1)}` : wait > 0 ? `wait ${wait.toFixed(1)}` : 'clear'}
                          </span>
                          <span className={urgent ? 'font-semibold text-danger' : 'text-secondary'}>{Math.ceil(left)}s left</span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={`absolute bottom-0 left-0 h-1 w-full origin-left ${urgent ? 'bg-danger' : 'bg-line'}`}
                          style={{ transform: `scaleX(${left / (s.deadline - s.appears)})` }}
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      }
    >
      <div className="flex gap-8">
        <Stat label="moved" value={state.moved} />
        <Stat label="gave up" value={state.missed} />
        <Stat label="still to call" value={state.upcoming.length} />
      </div>
      {!live && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => start(over ? newSeed() : seed)} className="btn btn-primary flex-1">
            {over ? <Shuffle className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {over ? 'New shift' : 'Open the tower'}
          </button>
          {over && (
            <button type="button" onClick={() => start(seed)} className="btn flex-1">
              <RotateCcw className="h-4 w-4" /> Same traffic
            </button>
          )}
        </div>
      )}
      <div className="space-y-2 text-sm leading-relaxed text-secondary">
        <p>A runway is a mutex: one aircraft at a time. Click a strip, or press its number. If the runway is busy it lines up and goes the moment it can.</p>
        <p>
          Big aircraft leave turbulence that small ones must wait out. A light behind a heavy locks the runway for 6.5 seconds; a
          heavy behind a light, only 1.6. Order is everything.
        </p>
      </div>
      <StarGoal game="one-runway" />
    </GameLayout>
  );
};
