import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { safeGetStorage, safeSetStorage } from '../../lib/browser';
import {
  BaggageState, BELTS, FIELD, flip, isOver, JUNCTIONS, LIVES, PLANE_FULL, pointOn, startBaggage, stepBaggage, TURNAROUND,
} from '../../lib/baggage';
import { usePlaying } from '../../lib/hooks';
import { sounds } from '../../lib/sound';
import { awardStars, starsFor } from '../../lib/stars';
import { PLANE_PATH } from '../Plane';
import { GameLayout, Stat, StarGoal } from './Layout';

const BEST_KEY = 'ricky16x-baggage-best';
const INK = '#14172b';
/** Each destination has a shape as well as a colour, so colour alone never matters. */
const CITIES = [
  { code: 'BOM', colour: '#ff6b7a', shape: 'M0-8A8 8 0 1 1 0 8A8 8 0 1 1 0-8Z' },
  { code: 'BLR', colour: '#5cb0ff', shape: 'M-7-7H7V7H-7Z' },
  { code: 'GOI', colour: '#ffd640', shape: 'M0-9L9 7H-9Z' },
  { code: 'CCU', colour: '#4fe097', shape: 'M0-10L10 0L0 10L-10 0Z' },
];
const SHADOW = 'rgb(20 23 43 / 0.45)';
const path = (belt: number) => `M${BELTS[belt].map((p) => p.join(' ')).join('L')}`;

const Suitcase: React.FC<{ to: number }> = ({ to }) => (
  <g>
    <path d="M-7-14V-20H7V-14" fill="none" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    <rect x="-18" y="-14" width="36" height="28" rx="6" fill={CITIES[to].colour} stroke={INK} strokeWidth="2.5" />
    <path d={CITIES[to].shape} fill={INK} />
  </g>
);

const Gate: React.FC<{ state: BaggageState; gate: number }> = ({ state, gate }) => {
  const [, y] = BELTS[gate + 3].at(-1)!;
  const city = CITIES[state.gates[gate]];
  // One plane pulls away in the first half of the turnaround, and the next noses in during the second
  const t = (state.time - state.leftAt[gate]) / TURNAROUND;
  const slide = t >= 1 ? 0 : t < 0.5 ? (t * 2) ** 2 * 190 : (1 - (t - 0.5) * 2) ** 2 * 190;
  const missed = state.lastLost?.gate === gate && state.time - state.lastLost.at < 0.9;
  const changed = state.change?.gates.includes(gate) && state.time - state.change.at < 4;
  return (
    <g transform={`translate(0 ${y})`}>
      <g transform={`translate(${640 + slide} 0)`}>
        <path d={PLANE_PATH} transform="scale(3.1)" fill="#f5f6ff" />
        <path d="M-27-7.500L-35-19H-42L-37-6ZM-27 7.500L-35 19H-42L-37 6Z" fill={city.colour} />
      </g>
      <rect x="541" y="-21" width="48" height="42" rx="9" fill={missed ? '#ff2f45' : city.colour} stroke={changed ? '#fff' : INK} strokeWidth={changed ? 4 : 2} />
      {missed ? (
        <path d="M557-8L573 8M573-8L557 8" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      ) : (
        <path d={city.shape} transform="translate(565 0) scale(1.25)" fill={INK} />
      )}
      <text x="565" y="37" textAnchor="middle" fontSize="14" fontWeight="800" fill="#f5f6ff">{city.code}</text>
      {Array.from({ length: PLANE_FULL }, (_, i) => (
        <circle key={i} cx={545 + i * 10} cy="-31" r="4" fill={i < state.loads[gate] ? city.colour : 'rgb(255 255 255 / 0.2)'} />
      ))}
    </g>
  );
};

/** Starting picture: a few bags already on their way. */
const DEMO: BaggageState = {
  ...startBaggage(),
  loads: [3, 1, 2, 4],
  up: [true, false, true],
  bags: [{ id: 1, to: 1, belt: 4, along: 110 }, { id: 2, to: 2, belt: 2, along: 120 }, { id: 3, to: 0, belt: 1, along: 60 }, { id: 4, to: 3, belt: 0, along: 70 }],
};

export const Baggage: React.FC = () => {
  const [state, setState] = useState(DEMO);
  const [playing, setPlaying] = useState(false);
  const [best, setBest] = useState(() => Number(safeGetStorage(BEST_KEY)) || 0);
  const stateRef = useRef(state);
  const over = isOver(state);
  usePlaying(playing);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      // A hidden tab stops the belt rather than skipping ahead
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const before = stateRef.current;
      const next = stepBaggage(before, dt, Math.random);
      stateRef.current = next;
      setState(next);
      if (next.lost > before.lost) sounds.wrong();
      if (next.leftAt.some((at, i) => at > before.leftAt[i])) sounds.takeoff(1);
      else if (next.delivered > before.delivered) sounds.correct();
      if (next.change !== before.change) sounds.chime();
      if (isOver(next)) {
        setPlaying(false);
        setBest((b) => Math.max(b, next.delivered));
        awardStars('baggage', starsFor(next.delivered, [10, 25, 50]));
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    safeSetStorage(BEST_KEY, String(best));
  }, [best]);

  const turn = useCallback((junction: number) => {
    stateRef.current = flip(stateRef.current, junction);
    setState(stateRef.current);
    sounds.click();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (e.target as HTMLElement).closest('input, [role="dialog"]')) return;
      const junction = ['1', '2', '3'].indexOf(e.key);
      if (junction >= 0) turn(junction);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing, turn]);

  const start = () => {
    stateRef.current = startBaggage();
    setState(stateRef.current);
    setPlaying(true);
  };

  const lit = [state.up[0] ? 1 : 2, state.up[1] ? 3 : 4, state.up[2] ? 5 : 6];
  const changing = playing && state.change && state.time - state.change.at < 4;

  return (
    <GameLayout
      stage={
        <div className="relative overflow-hidden rounded-2xl select-none">
          <svg viewBox={`0 0 ${FIELD.w} ${FIELD.h}`} className="block w-full bg-[#232a52]" role="img" aria-label="A conveyor belt that splits twice, leading to four planes">
            <rect x="540" width="180" height={FIELD.h} fill="#2f3560" />
            {BELTS.map((_, i) => (
              <path key={i} d={path(i)} fill="none" stroke={INK} strokeWidth="44" strokeLinejoin="round" strokeLinecap={i < 3 ? 'round' : 'butt'} />
            ))}
            {BELTS.map((_, i) => (
              <path key={i} d={path(i)} fill="none" stroke={i === 0 || lit.includes(i) ? '#5a659f' : '#343c6b'} strokeWidth="36" strokeLinejoin="round" strokeLinecap={i < 3 ? 'round' : 'butt'} />
            ))}
            {BELTS.map((_, i) => (
              <path key={i} d={path(i)} fill="none" stroke={SHADOW} strokeWidth="34" strokeDasharray="3 17" strokeDashoffset={-state.rolled % 20} />
            ))}
            {[0, 1, 2, 3].map((gate) => (
              <Gate key={gate} state={state} gate={gate} />
            ))}
            {JUNCTIONS.map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle r="30" fill="#f5f6ff" stroke={INK} strokeWidth="3" />
                <g className="junction" style={{ transform: `rotate(${state.up[i] ? -50 : 50}deg)` }}>
                  <path d="M-13 0H11M2-10L13 0L2 10" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </g>
            ))}
            {state.bags.map((bag) => {
              const [x, y] = pointOn(bag.belt, bag.along);
              return (
                <g key={bag.id} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                  <Suitcase to={bag.to} />
                </g>
              );
            })}
            {changing && (
              <g className="animate-backdrop-in">
                <rect x="20" y="16" width="190" height="38" rx="19" fill="#ffd640" />
                <text x="115" y="41" textAnchor="middle" fontSize="19" fontWeight="900" fill={INK}>Gate change!</text>
              </g>
            )}
          </svg>
          {/* Real buttons over the junctions, so they can be tapped, tabbed to and read out */}
          {playing &&
            JUNCTIONS.map(([x, y], i) => (
              <button
                key={i}
                type="button"
                aria-label={`Junction ${i + 1}, sending bags ${state.up[i] ? 'up' : 'down'}`}
                onPointerDown={(e) => {
                  if (e.button === 0) turn(i);
                }}
                onClick={(e) => {
                  // Keyboard presses only. Taps have already acted on the way down.
                  if (e.detail === 0) turn(i);
                }}
                className="absolute aspect-square w-[19%] -translate-x-1/2 -translate-y-1/2 touch-manipulation rounded-full"
                style={{ left: `${(x / FIELD.w) * 100}%`, top: `${(y / FIELD.h) * 100}%` }}
              />
            ))}
          {!playing && (
            <div className={`absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-white ${over ? 'bg-black/70' : 'bg-black/45'}`}>
              {over ? (
                <div className="animate-line-in" aria-live="polite">
                  <p className="text-2xl font-black sm:text-4xl">{state.delivered === 1 ? '1 bag made its flight' : `${state.delivered} bags made their flights`}</p>
                  <p className="mx-auto mt-1 max-w-md text-sm text-balance sm:text-base">Three others are having a lovely holiday without their owners.</p>
                </div>
              ) : (
                <p className="text-lg font-bold text-balance sm:text-2xl">Tap the arrows. Send each bag to the plane with its colour.</p>
              )}
              <button type="button" onClick={start} className="btn btn-primary">
                {over ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {over ? 'Another shift' : 'Start the belt'}
              </button>
            </div>
          )}
        </div>
      }
    >
      <div className="flex gap-8">
        <Stat label="delivered" value={state === DEMO ? 0 : state.delivered} />
        <Stat label="chances left" value={state === DEMO ? LIVES : LIVES - state.lost} />
        <Stat label="best" value={best} />
      </div>
      <div className="space-y-2 text-sm leading-relaxed text-secondary">
        <p>
          <strong className="text-primary">Tap an arrow to turn it.</strong> Bags go the way it points when they reach it. Match the colour and shape.
        </p>
        <p>Five bags fill a plane and off it goes. Later on, gates swap when one leaves.</p>
        <p>This is how a router works: read the address, pick the way out, and do it again at the next hop.</p>
        <p className="hidden lg:block">Keys 1, 2 and 3 turn the arrows too, from left to right, then top to bottom.</p>
      </div>
      <StarGoal game="baggage" />
    </GameLayout>
  );
};
