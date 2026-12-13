import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { safeGetStorage, safeSetStorage } from '../../lib/browser';
import {
  advise, assigned, BAND, FLIGHT_SECONDS, FLIGHTS, Flight, Gains, PASS_PERCENT, percentHeld, PilotState, startPilot, stepPilot,
} from '../../lib/autopilot';
import { usePlaying } from '../../lib/hooks';
import { sounds, startEngines } from '../../lib/sound';
import { awardStars } from '../../lib/stars';
import { A350 } from '../Plane';
import { GameLayout, Stat, StarGoal } from './Layout';

const W = 800;
const H = 400;
const PLANE_X = 520;
const PX_PER_SECOND = 62;
const PX_PER_STEP = 24;
const MIDDLE = 215;
const STEP = 1 / 120;
/** The flight plays faster than real time, so a retry is never far away. */
const PACE = 1.6;
const BEST_KEY = 'ricky16x-autopilot-best';
const PATHS = {
  fin: new Path2D(A350.fin),
  body: new Path2D(A350.body),
  stabiliser: new Path2D(A350.stabiliser),
  mask: new Path2D(A350.mask),
  engine: new Path2D(A350.engine),
  wing: new Path2D(A350.wing),
};

const DIALS: { key: keyof Gains; name: string; does: string }[] = [
  { key: 'p', name: 'P', does: 'pushes harder the further off you are' },
  { key: 'i', name: 'I', does: 'remembers an error that won’t go away' },
  { key: 'd', name: 'D', does: 'brakes as you close in' },
];

const scatter = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

function draw(ctx: CanvasRenderingContext2D, s: PilotState, flight: Flight, trace: [number, number][]) {
  const scale = ctx.canvas.width / W;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const toX = (time: number) => PLANE_X + (time - s.time) * PX_PER_SECOND;
  const toY = (height: number) => Math.max(-40, Math.min(H + 40, MIDDLE - height * PX_PER_STEP));

  const storm = flight.gust > 0;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, storm ? '#131a33' : '#14225c');
  sky.addColorStop(1, storm ? '#3d4a66' : '#c2607f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Clouds drift by at three depths
  for (let i = 0; i < 14; i++) {
    const depth = 0.25 + (i % 3) * 0.22;
    const span = W + 260;
    const x = ((((scatter(i) * span - s.time * 60 * depth) % span) + span) % span) - 130;
    const y = 40 + scatter(i + 40) * 330;
    ctx.globalAlpha = 0.07 + depth * 0.12;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(x, y, 70 * depth + 34, 13 * depth + 7, 0, 0, 7);
    ctx.ellipse(x + 26, y - 9, 40 * depth + 14, 12 * depth + 7, 0, 0, 7);
    ctx.fill();
  }
  if (storm) {
    ctx.strokeStyle = 'rgb(200 220 255 / 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = (((scatter(i) * 900 - s.time * 420) % 900) + 900) % 900;
      const y = (scatter(i + 90) * 460 + s.time * 620) % 460;
      ctx.moveTo(x, y - 30);
      ctx.lineTo(x - 11, y - 12);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // The assigned height, with the band that counts as holding it
  const start = s.time - PLANE_X / PX_PER_SECOND;
  const end = s.time + (W - PLANE_X) / PX_PER_SECOND;
  const marks = [start, ...flight.plan.map(([at]) => at).filter((at) => at > start && at < end), end];
  ctx.fillStyle = 'rgb(255 214 64 / 0.2)';
  for (let i = 0; i < marks.length - 1; i++) {
    const height = assigned(flight, marks[i] + 1e-6);
    ctx.fillRect(toX(marks[i]), toY(height + BAND), toX(marks[i + 1]) - toX(marks[i]), BAND * 2 * PX_PER_STEP);
  }
  ctx.strokeStyle = '#ffd640';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  marks.slice(0, -1).forEach((from, i) => {
    const y = toY(assigned(flight, from + 1e-6));
    ctx.lineTo(toX(from), y);
    ctx.lineTo(toX(marks[i + 1]), y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [time, height] of trace) if (time > start - 0.2) ctx.lineTo(toX(time), toY(height));
  ctx.lineTo(PLANE_X, toY(s.height));
  ctx.stroke();

  ctx.save();
  ctx.translate(PLANE_X + 24, toY(s.height));
  ctx.rotate(Math.max(-0.4, Math.min(0.4, -s.rate * 0.11)));
  ctx.scale(0.4, 0.4);
  const part = (path: Path2D, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fill(path);
  };
  part(PATHS.fin, '#ff62b8');
  part(PATHS.body, '#f5f6ff');
  part(PATHS.stabiliser, '#b7bfea');
  part(PATHS.mask, '#10132e');
  ctx.fillStyle = '#26305f';
  for (const x of A350.windows) ctx.fillRect(x, -8, 3.4, 5);
  part(PATHS.engine, '#d5dbf5');
  part(PATHS.wing, '#8f99cc');
  ctx.restore();

  // How much of the flight is done
  ctx.fillStyle = 'rgb(255 255 255 / 0.2)';
  ctx.fillRect(0, H - 6, W, 6);
  ctx.fillStyle = '#ffd640';
  ctx.fillRect(0, H - 6, W * Math.min(1, s.time / FLIGHT_SECONDS), 6);
}

function loadBest(): number[] {
  const saved = (safeGetStorage(BEST_KEY) ?? '').split(',').map(Number);
  return FLIGHTS.map((_, i) => saved[i] || 0);
}

export const Autopilot: React.FC = () => {
  const [flightIdx, setFlightIdx] = useState(0);
  const [gains, setGains] = useState<Gains>({ p: 3, i: 0, d: 0 });
  const [flying, setFlying] = useState(false);
  const [held, setHeld] = useState(0);
  const [done, setDone] = useState(false);
  const [best, setBest] = useState(loadBest);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gainsRef = useRef(gains);
  const flight = FLIGHTS[flightIdx];
  usePlaying(flying);

  // The dials can be turned mid-flight without restarting it
  useEffect(() => {
    gainsRef.current = gains;
  }, [gains]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || flying || done) return;
    const paint = () => {
      const width = Math.round(Math.min(1600, canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
      if (width && canvas.width !== width) {
        canvas.width = width;
        canvas.height = Math.round((width * H) / W);
      }
      draw(ctx, startPilot(), flight, []);
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [flying, done, flight]);

  useEffect(() => {
    if (!flying) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const engines = startEngines();
    let state = startPilot();
    const trace: [number, number][] = [];
    let owed = 0;
    let shownAt = 0;
    let target = 0;
    let frame = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      owed += Math.min(0.1, (now - prev) / 1000) * PACE;
      prev = now;
      while (owed >= STEP && state.time < FLIGHT_SECONDS) {
        state = stepPilot(state, gainsRef.current, flight, STEP);
        owed -= STEP;
      }
      if (state.time - (trace.at(-1)?.[0] ?? -1) > 0.05) trace.push([state.time, state.height]);
      const next = assigned(flight, state.time);
      if (next !== target) {
        target = next;
        sounds.chime();
      }
      engines.set(0.5 + state.rate * 0.12, flight.gust * 0.2);
      draw(ctx, state, flight, trace);
      if (now - shownAt > 200) {
        shownAt = now;
        setHeld(percentHeld(state));
      }
      if (state.time >= FLIGHT_SECONDS) {
        const score = percentHeld(state);
        setHeld(score);
        setDone(true);
        setFlying(false);
        setBest((b) => b.map((x, i) => (i === flightIdx ? Math.max(x, score) : x)));
        if (score >= PASS_PERCENT) sounds.fanfare();
        else sounds.wrong();
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      engines.stop();
    };
  }, [flying, flight, flightIdx]);

  useEffect(() => {
    safeSetStorage(BEST_KEY, best.join(','));
    awardStars('autopilot', best.filter((b) => b >= PASS_PERCENT).length);
  }, [best]);

  const start = () => {
    setHeld(0);
    setDone(false);
    setFlying(true);
  };
  const passed = done && held >= PASS_PERCENT;
  const hasNext = passed && flightIdx < FLIGHTS.length - 1;

  return (
    <GameLayout
      stage={
        <>
          <div className="relative overflow-hidden rounded-2xl">
            <canvas ref={canvasRef} width={W} height={H} role="img" aria-label="An A350-1000 from the side, trying to follow a dashed yellow line that steps up and down" className="block w-full" />
            {!flying && (
              <div className={`absolute inset-0 flex flex-wrap content-center items-center justify-center gap-3 p-4 text-center text-white ${done ? 'bg-black/55' : 'bg-black/20'}`}>
                {done && (
                  <div className="animate-line-in basis-full" aria-live="polite">
                    <p className="text-2xl font-black sm:text-4xl">On height {held}% of the time</p>
                    <p className="mx-auto mt-1 max-w-md text-sm text-balance sm:text-base">{advise(gains, flight, held)}</p>
                  </div>
                )}
                {hasNext && (
                  <button
                    type="button"
                    onClick={() => {
                      setFlightIdx(flightIdx + 1);
                      start();
                    }}
                    className="btn btn-primary"
                  >
                    <Play className="h-4 w-4" /> Fly {FLIGHTS[flightIdx + 1].name.toLowerCase()}
                  </button>
                )}
                <button type="button" onClick={start} className={`btn ${hasNext ? '' : 'btn-primary'}`}>
                  {done ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {done ? 'Fly it again' : 'Engage the autopilot'}
                </button>
              </div>
            )}
          </div>
          <div className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-3">
            {DIALS.map(({ key, name, does }) => (
              <label key={key} className="block">
                <span className="flex items-baseline justify-between">
                  <span className="text-2xl font-black accent-text">{name}</span>
                  <span className="font-mono text-lg font-semibold">{gains[key]}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={gains[key]}
                  onChange={(e) => setGains({ ...gains, [key]: Number(e.target.value) })}
                  className="w-full"
                />
                <span className="block text-sm leading-snug text-secondary">{does}</span>
              </label>
            ))}
          </div>
        </>
      }
    >
      <div className="flex gap-8">
        <Stat label="on height" value={`${held}%`} />
        <Stat label="needed" value={`${PASS_PERCENT}%`} />
      </div>
      <div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Flight">
          {FLIGHTS.map((f, i) => (
            <button
              key={f.name}
              type="button"
              aria-pressed={i === flightIdx}
              disabled={flying}
              onClick={() => {
                setFlightIdx(i);
                setDone(false);
                setHeld(0);
              }}
              className="chip flex-col justify-center rounded-xl! px-1! py-1.5! text-center text-sm! leading-tight"
            >
              {f.name}
              <span className="text-xs font-normal">{best[i] > 0 ? `best ${best[i]}%` : 'not flown'}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-secondary">{flight.hint}</p>
      </div>
      <div className="space-y-2 text-sm leading-relaxed text-secondary">
        <p>Keep the aircraft inside the yellow band. You never touch the controls, only the three numbers that do.</p>
        <p>You can turn the dials while it flies. This is a PID loop, the same idea that steers real autopilots.</p>
      </div>
      <StarGoal game="autopilot" />
    </GameLayout>
  );
};
