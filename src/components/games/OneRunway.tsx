import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Shuffle } from 'lucide-react';
import {
  aircraftOf, GLIDER_CALLSIGN, isTowerOver, makeTraffic, POLICIES, requestRunway, runPolicy, runwayWait, startTower, stepTower, Strip, TowerState,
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
/** Enough places that the board rarely has to grow. */
const PLACES = 9;
const newSeed = () => Math.floor(Math.random() * 1e9);

/** An aircraft waiting its turn, with the number that clears it. */
const Waiting: React.FC<{ strip: Strip; x: number; y: number; turn?: number; linedUp: boolean; urgent: boolean }> = ({ strip, x, y, turn = 0, linedUp, urgent }) => (
  <g className={`waiting ${TONE[strip.wake]}`} style={{ transform: `translate(${x}px, ${y}px)` }}>
    {(linedUp || urgent) && <circle r="21" fill="none" stroke={linedUp ? 'var(--text-primary)' : 'var(--danger-text)'} strokeWidth="2" />}
    <path d={PLANE_PATH} transform={`rotate(${turn}) scale(${0.7 + SIZE[strip.wake] * 0.38})`} fill="var(--line)" />
    <text y="-23" textAnchor="middle" fontSize="14" fontWeight="500" fill="var(--text-primary)">{strip.slot + 1}</text>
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
  const signal = locked ? 'var(--danger-text)' : 'var(--good-text)';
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
      <g className={TONE[last.strip.wake]} opacity={landing ? Math.min(1, (1 - t) * 5) : 1}>
        <path d={PLANE_PATH} transform={`translate(${x + 5 + lift * 10} ${52 + lift * 22}) scale(${size})`} fill="var(--text-primary)" opacity="0.12" />
        <path d={PLANE_PATH} transform={`translate(${x} 50) scale(${size * (1 + lift * 0.35)})`} fill="var(--line)" />
      </g>
    );
  }
  return (
    <svg viewBox="-200 -24 1000 206" className="block w-full" aria-hidden="true">
      {/* The taxiway, the stop line and the runway */}
      <path d="M62 50V142H800" fill="none" stroke="var(--taxiway)" strokeWidth="36" strokeLinejoin="round" />
      <path d="M43 90H81" stroke={signal} strokeWidth="3" strokeLinecap="round" />
      <path d="M-200 50H30" stroke="var(--mark)" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="1 9" opacity="0.7" />
      <rect x="40" y="22" width="720" height="56" rx="6" fill="var(--tarmac)" />
      {Array.from({ length: 5 }, (_, i) => (
        <rect key={i} x="52" y={29.5 + i * 9.2} width="24" height="3.5" rx="1" fill="var(--mark)" />
      ))}
      <text x="103" y="50" transform="rotate(90 103 50)" textAnchor="middle" dominantBaseline="central" fill="var(--mark)" fontSize="24" fontWeight="500">09</text>
      <path d="M140 50H740" stroke="var(--mark)" strokeWidth="2" strokeDasharray="30 22" />
      {wake > 0 && last && (
        <g className={TONE[last.strip.wake]} fill="none" stroke="var(--line)" strokeWidth="2.2" opacity={wake * 0.8}>
          {Array.from({ length: 9 }, (_, i) => {
            const r = 5 * SIZE[last.strip.wake] * (1.6 - wake * 0.6);
            return [-1, 1].map((side) => {
              const [x, y] = [170 + i * 66, 50 + side * 9 * SIZE[last.strip.wake]];
              return <circle key={`${i}${side}`} cx={x} cy={y} r={r} strokeDasharray={`${r * 4.2} 9`} transform={`rotate(${-side * state.time * 260} ${x} ${y})`} />;
            });
          })}
        </g>
      )}
      {/* Edge lights: red while the lock is held */}
      <path d="M44 16H756M44 84H756" stroke={signal} strokeWidth="4" strokeLinecap="round" strokeDasharray="0 39.5" />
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
      <p className="text-3xl leading-tight font-medium tracking-tight">
        {['No algorithm was harmed in that shift', 'You beat one algorithm', 'You beat two algorithms', 'You beat every algorithm'][beaten]}
      </p>
      <p className="text-secondary">The same {total} aircraft, handled by you and by three scheduling rules.</p>
      <ol className="mt-4 space-y-3">
        {rows.map((r) => (
          <li key={r.name} className={r.you ? '' : 'line-blue'}>
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-medium">
                {r.name} {r.rule && <span className="text-sm font-normal text-secondary">{r.rule}</span>}
              </span>
              <span className="font-medium tabular-nums">
                {r.moved}/{total}
              </span>
            </p>
            <span className="mt-1 scene block h-3 rounded-full!">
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
          <div className="scene">
            <Runway state={state} />
          </div>
          <div className="mt-3 lg:min-h-76">
            {over ? (
              <Results seed={seed} moved={state.moved} />
            ) : (
              <ul className="grid grid-cols-2 content-start gap-2 xl:grid-cols-3" aria-label="Waiting for the runway">
                {Array.from({ length: Math.max(PLACES, ...state.strips.map((s) => s.slot + 1)) }, (_, slot) => {
                  const s = state.strips.find((x) => x.slot === slot);
                  if (!s) return <li key={slot} aria-hidden="true" className="min-h-20 rounded-2xl bg-ground opacity-45" />;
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
                        aria-label={`${s.callsign}, ${aircraftOf(s.callsign)}, ${s.wake} ${s.kind}. ${linedUp ? 'Lined up' : 'Clear for the runway'}`}
                        className={`strip-in flight-strip relative flex min-h-20 w-full touch-manipulation items-start gap-x-2.5 overflow-hidden rounded-2xl px-3.5 py-2.5 text-left leading-tight select-none active:scale-[0.97] max-sm:flex-wrap ${linedUp ? 'is-next' : ''}`}
                      >
                        <span className="hidden text-accent tabular-nums lg:block">{slot + 1}</span>
                        <span className="min-w-0 flex-1 max-sm:basis-full">
                          <span className="block truncate font-medium">{s.callsign}</span>
                          <span className="block truncate text-sm text-secondary">{aircraftOf(s.callsign)}</span>
                          <span className="block truncate text-sm text-accent">{s.callsign === GLIDER_CALLSIGN ? 'Heavy, no fuel!' : `${s.wake} ${s.kind}`}</span>
                        </span>
                        <span className="text-right text-sm tabular-nums max-sm:flex max-sm:w-full max-sm:justify-between">
                          <span className={`block font-medium ${linedUp ? 'text-primary' : wait > 0 ? 'text-secondary' : 'text-good'}`}>
                            {linedUp ? `next ${wait.toFixed(1)}` : wait > 0 ? `wait ${wait.toFixed(1)}` : 'clear'}
                          </span>
                          <span className={urgent ? 'font-medium text-danger' : 'text-secondary'}>{Math.ceil(left)}s left</span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={`absolute bottom-0 left-0 h-[3px] w-full origin-left ${urgent ? 'bg-danger' : 'bg-line'}`}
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
            <button type="button" onClick={() => start(seed)} className="btn btn-quiet flex-1">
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
