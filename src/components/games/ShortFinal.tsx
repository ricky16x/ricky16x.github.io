import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Play, RotateCcw } from 'lucide-react';
import { safeGetStorage, safeSetStorage } from '../../lib/browser';
import {
  AIM_POINT, APPROACH_LEVELS, blendApproach, ApproachLevel, ApproachState, GROUND_SPEED, heightCallout, judgeLanding, Landing, LANDING_LIMIT, papiWhites,
  START_DISTANCE, startApproach, stepApproach,
} from '../../lib/aviation';
import { foundEgg } from '../../lib/eggs';
import { usePlaying, useReducedMotion } from '../../lib/hooks';
import { preloadVoice, sounds, speak, startEngines, stopSpeaking, VoiceClip } from '../../lib/sound';
import { A350 } from '../Plane';
import { awardStars } from '../../lib/stars';
import { fade, mix, Palette, usePalette } from '../../lib/scene';
import { Cover, GameLayout, StarGoal } from './Layout';

const W = 800;
const H = 400;
const GROUND = 345;
const PLANE_X = 190;
const PX_PER_M = 0.62;
const PX_PER_M_UP = 1.75;
const RUNWAY_END = 1500;

const PLANE_SCALE = 0.36;
const ROLLOUT_SECONDS = 2.4;
const BEST_KEY = 'ricky16x-short-final-best';
const PASS_SCORE = 60;
/** Physics runs at a fixed rate and the screen draws in between, so every display sees the same flight. */
const STEP = 1 / 120;
const READOUT_MS = 90;

// Parsed once instead of every frame
const PATHS = {
  fin: new Path2D(A350.fin),
  body: new Path2D(A350.body),
  stabiliser: new Path2D(A350.stabiliser),
  mask: new Path2D(A350.mask),
  engine: new Path2D(A350.engine),
  wing: new Path2D(A350.wing),
};

/** Repeatable scatter, so the skyline does not flicker between frames. */
const scatter = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

interface Scene {
  state: ApproachState;
  level: ApproachLevel;
  /** Seconds since touchdown, or null while flying. */
  rolled: number | null;
  /** Some nights the tower cat comes out to watch. */
  cat: boolean;
  /** Lightning is left out for anyone who asked for less motion. */
  calm?: boolean;
  colours: Palette;
}

/** The cat from the 404 page, sitting on the grass with its tail going. */
function drawCat(ctx: CanvasRenderingContext2D, x: number, time: number) {
  ctx.save();
  ctx.translate(x, GROUND + 24);
  ctx.strokeStyle = '#ffb05c';
  ctx.fillStyle = '#ffb05c';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -2);
  ctx.quadraticCurveTo(17, -2, 15 + Math.sin(time * 4) * 4, -13);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -7, 7, 8, 0, 0, 7);
  ctx.ellipse(-1, -18, 6.5, 5.5, 0, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-7, -20);
  ctx.lineTo(-6, -28);
  ctx.lineTo(-1, -23);
  ctx.lineTo(4, -28);
  ctx.lineTo(5, -20);
  ctx.fill();
  ctx.fillStyle = '#10132e';
  ctx.fillRect(-4, -20, 2, 3);
  ctx.fillRect(1, -20, 2, 3);
  ctx.restore();
}

/** Cloud base, and one bolt every few seconds with a soft glow rather than a flash. */
function drawStorm(ctx: CanvasRenderingContext2D, time: number, { base, ink }: Palette, calm = false) {
  const bolt = Math.floor(time / 4.2);
  const since = time - bolt * 4.2 - 1.4;
  if (!calm && since > 0 && since < 0.7) {
    const glowing = 1 - since / 0.7;
    const x = 300 + scatter(bolt + 3) * 430;
    const glow = ctx.createRadialGradient(x, 70, 10, x, 70, 320);
    glow.addColorStop(0, fade(ink, 0.16 * glowing));
    glow.addColorStop(1, fade(ink, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, GROUND);
    ctx.strokeStyle = fade(ink, glowing);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, 60);
    for (let k = 1; k <= 7; k++) ctx.lineTo(x + (scatter(bolt * 9 + k) - 0.5) * 56, 60 + k * 37);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const x = ((((scatter(i + 20) * 1100 - time * 16) % 1100) + 1100) % 1100) - 150;
    ctx.fillStyle = mix(ink, base, i % 2 ? 0.17 : 0.12);
    ctx.beginPath();
    ctx.ellipse(x, 26 + scatter(i + 60) * 32, 120, 30, 0, 0, 7);
    ctx.fill();
  }
}

/** The flight just flown against the perfect three degrees. */
const Debrief: React.FC<{ track: [number, number][] }> = ({ track }) => {
  const x = (distance: number) => 250 - ((distance + AIM_POINT) / (START_DISTANCE + AIM_POINT)) * 240;
  const y = (height: number) => 92 - Math.min(125, height) * 0.68;
  const ideal = (distance: number) => Math.max(0, (distance + AIM_POINT) * Math.tan((3 * Math.PI) / 180));
  return (
    <figure className="animate-line-in">
      <svg viewBox="0 0 260 100" className="block w-full scene" role="img" aria-label="Your descent compared with the ideal glide path">
        <path d="M0 92H260" stroke="var(--border-strong)" strokeWidth="2" />
        <path d={`M${x(START_DISTANCE)} ${y(ideal(START_DISTANCE))}L${x(-AIM_POINT)} 92`} stroke="var(--text-secondary)" strokeWidth="2" strokeDasharray="3 6" strokeLinecap="round" />
        <polyline points={track.map(([d, h]) => `${x(d).toFixed(1)},${y(h).toFixed(1)}`).join(' ')} fill="none" stroke="var(--line)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <figcaption className="mt-1 text-sm text-secondary">Your path, against the ideal dotted line</figcaption>
    </figure>
  );
};

function draw(ctx: CanvasRenderingContext2D, { state: s, level, rolled, cat, calm, colours }: Scene) {
  // Sharp on dense screens: draw in 800 by 400 units at whatever size the canvas really is
  const scale = ctx.canvas.width / W;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const toX = (metresPastThreshold: number) => PLANE_X + (metresPastThreshold + s.distance) * PX_PER_M;
  const toY = (height: number) => GROUND - height * PX_PER_M_UP;

  const { base, ink, line, green, red, dark } = colours;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);
  if (dark && !level.storm) {
    ctx.fillStyle = ink;
    for (let i = 0; i < 34; i++) {
      ctx.globalAlpha = 0.12 + scatter(i + 9) * 0.4;
      ctx.fillRect(scatter(i) * W, scatter(i + 200) * 210, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;
  }
  if (level.storm) drawStorm(ctx, s.time, colours, calm);

  // The camera leans in over the last few metres
  const near = Math.max(0, Math.min(1, (30 - s.height) / 30));
  const zoom = 1 + 0.4 * near * near * (3 - 2 * near);
  ctx.save();
  ctx.translate(PLANE_X - 60, GROUND + 18);
  ctx.scale(zoom, zoom);
  ctx.translate(-(PLANE_X - 60), -(GROUND + 18));

  // Glow over a lit horizon, the same one as on the pages
  const glow = ctx.createLinearGradient(0, GROUND - 120, 0, GROUND);
  for (const [at, alpha] of [[0, 0], [0.45, 0.05], [0.75, 0.16], [0.92, 0.36], [1, 0.6]]) glow.addColorStop(at, fade(line, alpha * (level.storm ? 0.5 : 1)));
  ctx.fillStyle = glow;
  ctx.fillRect(-W, GROUND - 120, W * 3, 120);

  // A quiet skyline, drifting slower than the ground
  const drift = -(s.distance * 0.1);
  ctx.fillStyle = mix(line, base, 0.13);
  for (let i = 0; i < 34; i++) {
    const x = ((((i * 42 - drift) % 1428) + 1428) % 1428) - 60;
    const h = 8 + scatter(i + 50) ** 2 * 46;
    ctx.fillRect(x, GROUND - h, 22 + scatter(i + 80) * 14, h);
  }

  ctx.fillStyle = mix(line, base, 0.04);
  ctx.fillRect(-W, GROUND, W * 3, H);
  ctx.fillStyle = mix(ink, line, dark ? 0.75 : 0.2);
  ctx.fillRect(-W, GROUND - 0.8, W * 3, 1.6);
  ctx.fillStyle = mix(ink, base, 0.2);
  ctx.fillRect(toX(0), GROUND, RUNWAY_END * PX_PER_M, 13);
  ctx.fillStyle = mix(ink, base, 0.85);
  for (let m = 30; m < RUNWAY_END; m += 60) ctx.fillRect(toX(m), GROUND + 5.5, 18, 2);
  ctx.fillStyle = green;
  ctx.fillRect(toX(0) - 2, GROUND - 6, 4, 6);
  // Touchdown zone
  ctx.fillRect(toX(150), GROUND + 17, 450 * PX_PER_M, 3);
  // Approach lights, with a rabbit running to the threshold
  for (let i = 1; i <= 9; i++) {
    ctx.fillStyle = Math.floor(s.time * 12) % 10 === 9 - i ? ink : mix(line, base, 0.7);
    ctx.fillRect(toX(-i * 45), GROUND - 4, 4, 4);
  }

  if (cat) drawCat(ctx, toX(250), s.time);

  if (level.showPath) {
    ctx.strokeStyle = fade(ink, 0.4);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.moveTo(toX(AIM_POINT), GROUND);
    ctx.lineTo(toX(AIM_POINT - 2600), toY(2600 * Math.tan((3 * Math.PI) / 180)));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (level.fog) {
    // Clears as the runway gets close
    ctx.globalAlpha = Math.max(0, Math.min(0.97, s.distance / 380 + 0.1));
    const fog = ctx.createLinearGradient(PLANE_X + 50, 0, PLANE_X + 190, 0);
    fog.addColorStop(0, fade(mix(ink, base, 0.22), 0));
    fog.addColorStop(1, mix(ink, base, 0.22));
    ctx.fillStyle = fog;
    ctx.fillRect(PLANE_X + 50, 0, W, H);
    ctx.globalAlpha = 1;
  }

  if (level.storm) {
    ctx.strokeStyle = fade(ink, 0.22);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (((scatter(i) * 900 - s.time * 520) % 900) + 900) % 900;
      const y = (scatter(i + 90) * 460 + s.time * 760) % 460;
      ctx.moveTo(x, y - 30);
      ctx.lineTo(x - 14, y - 8);
    }
    ctx.stroke();
  }

  // Tyre smoke stays where the wheels first touched
  if (rolled !== null) {
    const back = GROUND_SPEED * PX_PER_M * (rolled - rolled ** 2 / (2 * ROLLOUT_SECONDS));
    for (let i = 0; i < 7; i++) {
      ctx.globalAlpha = Math.max(0, 0.6 - rolled * 0.4);
      ctx.fillStyle = mix(ink, base, 0.6);
      ctx.beginPath();
      ctx.arc(PLANE_X - 14 - back - scatter(i) * 26, GROUND - 3 - scatter(i + 5) * 10 * (1 + rolled), 5 + rolled * 12 * scatter(i + 3), 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The A350-1000, pitched with its vertical speed. After landing the nose comes down.
  const pitch = rolled === null ? Math.max(-4, s.vs + 6.2) : Math.max(0, 3.5 - rolled * 3);
  ctx.save();
  ctx.translate(PLANE_X, toY(s.height) + 3);
  ctx.scale(PLANE_SCALE, PLANE_SCALE);
  ctx.translate(-27, 0);
  ctx.rotate((-pitch * Math.PI) / 180);
  ctx.translate(27, -50);
  ctx.strokeStyle = mix(ink, base, 0.5);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-27, 16);
  ctx.lineTo(-27, 43);
  ctx.moveTo(184, 16);
  ctx.lineTo(184, 45);
  ctx.stroke();
  for (const [x, y, radius] of A350.wheels) {
    ctx.fillStyle = dark ? '#000000' : ink;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 7);
    ctx.fill();
  }
  const part = (path: Path2D, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fill(path);
  };
  part(PATHS.fin, line);
  part(PATHS.body, '#f4f0ea');
  if (!dark) {
    // White on a pale sky needs an edge
    ctx.strokeStyle = fade(ink, 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke(PATHS.body);
  }
  part(PATHS.stabiliser, '#b5aea6');
  part(PATHS.mask, '#17120e');
  ctx.fillStyle = '#5b4a40';
  for (const x of A350.windows) ctx.fillRect(x, -8, 3.4, 5);
  part(PATHS.engine, '#cfc9c1');
  part(PATHS.wing, '#8f8780');
  ctx.restore();
  ctx.restore();

  const callout = rolled === null ? heightCallout(s.height) : null;
  if (callout && s.distance < 400) {
    ctx.font = '500 60px "Archivo Variable", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = callout === 'RETARD' ? line : ink;
    ctx.fillText(callout, W / 2, 130);
  }

  // The four guidance lights, drawn large
  ctx.fillStyle = 'rgb(16 13 10 / 0.88)';
  ctx.beginPath();
  ctx.roundRect(W - 232, 18, 214, 60, 30);
  ctx.fill();
  const whites = papiWhites(s);
  for (let i = 0; i < 4; i++) {
    const white = i < whites;
    const x = W - 200 + i * 50;
    const colour = lightsBehind(s) ? '#4a4139' : white ? '#ffffff' : dark ? red : '#ff4f6a';
    ctx.fillStyle = colour;
    if (!lightsBehind(s)) {
      // Layered discs glow for a fraction of the cost of a canvas shadow
      ctx.globalAlpha = 0.06;
      for (const r of [25, 23, 21, 19, 17, 15]) {
        ctx.beginPath();
        ctx.arc(x, 48, r, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(x, 48, 13, 0, 7);
    ctx.fill();
  }
}

const PATH_WORDS = ['Far too low', 'Low', 'On path', 'High', 'Far too high'];

const lightsBehind = (s: ApproachState) => s.distance <= -AIM_POINT;

const readouts = (s: ApproachState) => [
  `${Math.round(s.height * 3.281)} ft`,
  `${Math.max(0, Math.round((-s.vs * 196.85) / 10) * 10)} ft/min`,
  s.distance > 0 ? `${Math.round(s.distance / 10) * 10} m` : 'Below you',
  lightsBehind(s) ? 'Behind you' : PATH_WORDS[papiWhites(s)],
];

/** The readouts change constantly, so they skip React, and update slowly enough to read. */
function fillReadouts(list: HTMLElement | null, s: ApproachState) {
  const values = readouts(s);
  list?.querySelectorAll('dd').forEach((dd, i) => {
    if (dd.textContent !== values[i]) dd.textContent = values[i];
  });
}

/** Matches the canvas to the pixels it covers. Returns true if it changed, which also clears it. */
function fitCanvas(canvas: HTMLCanvasElement): boolean {
  const width = Math.round(Math.min(1600, canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
  if (!width || canvas.width === width) return false;
  canvas.width = width;
  canvas.height = Math.round((width * H) / W);
  return true;
}

function loadBest(): number[] {
  const saved = (safeGetStorage(BEST_KEY) ?? '').split(',').map(Number);
  return APPROACH_LEVELS.map((_, i) => saved[i] || 0);
}

const describe = (l: Landing) => {
  if (l.outcome === 'short') return 'You met the grass first. Two reds and two whites all the way down keeps you on the path.';
  if (l.outcome === 'long') return `Still flying ${LANDING_LIMIT} m down the runway, so you climb away to try again. Any pilot would approve.`;
  const word = l.feetPerMinute <= 300 ? '' : ' Ease the nose up sooner to land softer.';
  return `Touched down ${l.touchdown} m past the threshold at ${l.feetPerMinute} ft/min.${word}`;
};

export const ShortFinal: React.FC = () => {
  const [levelIdx, setLevelIdx] = useState(0);
  const [flying, setFlying] = useState(false);
  const [result, setResult] = useState<Landing | null>(null);
  const [best, setBest] = useState(loadBest);
  const [track, setTrack] = useState<[number, number][]>([]);
  const calm = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readoutRef = useRef<HTMLDListElement>(null);
  const inputRef = useRef<-1 | 0 | 1>(0);
  const level = APPROACH_LEVELS[levelIdx];
  const paletteRef = useRef<Palette | null>(null);
  const repaintRef = useRef<(() => void) | null>(null);
  usePlaying(flying);
  usePalette(canvasRef, paletteRef, repaintRef);

  useEffect(preloadVoice, []);

  // Idle picture behind the start button
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || flying || result) return;
    const state = startApproach(() => 0.4);
    const paint = () => {
      fitCanvas(canvas);
      if (paletteRef.current) draw(ctx, { state, level, rolled: null, cat: false, calm, colours: paletteRef.current });
    };
    paint();
    repaintRef.current = paint;
    fillReadouts(readoutRef.current, state);
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [flying, result, level, calm]);

  useEffect(() => {
    if (!flying) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    inputRef.current = 0;
    const cat = Math.random() < 0.35;
    const engines = startEngines();
    let before = startApproach(Math.random);
    let state = before;
    let owed = 0;
    let prev = performance.now();
    let readoutAt = 0;
    let frame = 0;
    let touched: Landing | null = null;
    let rolled = 0;
    let called: string | null = null;
    const flown: [number, number][] = [];

    const finish = (landing: Landing) => {
      setResult(landing);
      setTrack(flown);
      setFlying(false);
      setBest((prev) => prev.map((b, i) => (i === levelIdx ? Math.max(b, landing.score) : b)));
      if (landing.outcome !== 'landed') sounds.wrong();
      else if (landing.score >= PASS_SCORE) sounds.fanfare();
      if (landing.outcome === 'landed' && cat) foundEgg('cat');
      if (landing.outcome === 'landed' && landing.feetPerMinute < 120) foundEgg('butter');
    };

    const paint = (shown: ApproachState) => {
      const scene = { state: shown, level, rolled: touched ? rolled : null, cat, calm };
      repaintRef.current = () => {
        if (paletteRef.current) draw(ctx, { ...scene, colours: paletteRef.current });
      };
      repaintRef.current();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      fitCanvas(canvas);
      let shown: ApproachState;
      if (touched) {
        // Brake along the runway before showing the score
        rolled += dt;
        const speed = GROUND_SPEED * Math.max(0, 1 - rolled / ROLLOUT_SECONDS);
        state = { ...state, time: state.time + dt, distance: state.distance - speed * dt };
        shown = state;
        engines.set(Math.max(0, 0.9 - rolled * 0.5), 0);
      } else {
        owed += dt;
        let landing: Landing | null = null;
        while (owed >= STEP && !landing) {
          before = state;
          state = stepApproach(state, inputRef.current, level, STEP);
          owed -= STEP;
          landing = judgeLanding(state);
        }
        if (state.distance < (flown.at(-1)?.[0] ?? Infinity) - 12 || landing) flown.push([state.distance, state.height]);
        shown = landing ? state : blendApproach(before, state, owed / STEP);
        engines.set(0.45 + state.stick * 0.4, level.gust * Math.abs(Math.sin(state.time * 0.9 + state.phase)) * 0.5);

        const callout = heightCallout(state.height);
        if (callout && callout !== called && state.distance < 400) {
          called = callout;
          const word = callout.toLowerCase() as VoiceClip;
          void speak(callout === 'RETARD' ? [[word], [word]] : [[word]], { pause: 0.12 });
        }
        if (landing?.outcome === 'landed') {
          touched = landing;
          sounds.touchdown(landing.feetPerMinute > 450);
        } else if (landing) {
          paint(shown);
          finish(landing);
          return;
        }
      }
      paint(shown);
      if (now - readoutAt > READOUT_MS) {
        readoutAt = now;
        fillReadouts(readoutRef.current, shown);
      }
      if (touched && rolled >= ROLLOUT_SECONDS) {
        fillReadouts(readoutRef.current, shown);
        finish(touched);
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      const dir = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      if (!dir || (e.target as HTMLElement).closest('input, [role="dialog"]')) return;
      e.preventDefault();
      if (e.type === 'keydown') inputRef.current = dir;
      else if (inputRef.current === dir) inputRef.current = 0;
    };
    const release = () => {
      inputRef.current = 0;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    window.addEventListener('blur', release);
    return () => {
      cancelAnimationFrame(frame);
      engines.stop();
      stopSpeaking();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', release);
    };
  }, [flying, level, levelIdx, calm]);

  useEffect(() => {
    safeSetStorage(BEST_KEY, best.join(','));
    const passes = best.filter((b) => b >= PASS_SCORE).length;
    awardStars('short-final', passes >= APPROACH_LEVELS.length ? 3 : Math.min(2, passes));
  }, [best]);

  const start = () => {
    setResult(null);
    setFlying(true);
  };

  const hold = (dir: -1 | 1) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      inputRef.current = dir;
    },
    onPointerUp: () => {
      inputRef.current = 0;
    },
    onPointerCancel: () => {
      inputRef.current = 0;
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const passed = result !== null && result.score >= PASS_SCORE && levelIdx < APPROACH_LEVELS.length - 1;

  return (
    <GameLayout
      stage={
        <>
          <div className="scene relative">
            <canvas ref={canvasRef} width={W} height={H} role="img" aria-label="Side view of an A350-1000 approaching a runway, with four red or white guidance lights" className="block w-full" />
            {!flying && (
              <Cover
                title={result?.title}
                note={
                  result && (
                    <>
                      {describe(result)}
                      {result.outcome === 'landed' && <span className="mt-2 block text-lg text-primary">{result.score} out of 100</span>}
                    </>
                  )
                }
              >
                {passed && (
                  <button
                    type="button"
                    onClick={() => {
                      setLevelIdx(levelIdx + 1);
                      start();
                    }}
                    className="btn btn-primary"
                  >
                    Try {APPROACH_LEVELS[levelIdx + 1].name.toLowerCase()} <ArrowRight className="arrow h-4 w-4" />
                  </button>
                )}
                <button type="button" onClick={start} className={`btn ${passed ? 'btn-quiet' : 'btn-primary'}`}>
                  {result ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {result ? 'Fly it again' : 'Start the approach'}
                </button>
              </Cover>
            )}
          </div>
          <dl ref={readoutRef} className="mt-4 grid grid-cols-4 gap-x-3">
            {['Height', 'Sinking', 'Runway in', 'Lights say'].map((label) => (
              <div key={label}>
                <dt className="text-xs text-secondary sm:text-sm">{label}</dt>
                <dd className="text-[clamp(0.95rem,2.3vw,1.7rem)] leading-tight font-medium tracking-[-0.04em] whitespace-nowrap tabular-nums" />
              </div>
            ))}
          </dl>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-2 lg:order-2">
        {([[1, 'Nose up', ArrowUp], [-1, 'Nose down', ArrowDown]] as const).map(([dir, label, Icon]) => (
          <button key={label} type="button" {...hold(dir)} className="btn btn-quiet min-h-14! touch-none px-2! select-none">
            <Icon className="h-5 w-5" /> {label}
          </button>
        ))}
      </div>
      <div className="lg:order-1">
        <div className="grid grid-cols-4 gap-2 lg:grid-cols-2" role="group" aria-label="Conditions">
          {APPROACH_LEVELS.map((l, i) => (
            <button
              key={l.name}
              type="button"
              aria-pressed={i === levelIdx}
              disabled={flying}
              onClick={() => {
                setLevelIdx(i);
                setResult(null);
              }}
              className="chip flex-col justify-center rounded-2xl! py-1.5!"
            >
              {l.name}
              <span className="text-xs font-normal">{best[i] > 0 ? `best ${best[i]}` : 'not flown'}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-secondary">{level.hint}</p>
      </div>
      <div className="space-y-2 text-sm leading-relaxed text-secondary lg:order-3">
        <p>Hold the up and down arrow keys, or the buttons, to pitch. Two white lights and two red means you’re on the path.</p>
        <p>More red is too low, more white is too high. When it calls “retard”, ease the nose up and let it settle.</p>
      </div>
      {result && track.length > 1 && (
        <div className="lg:order-4">
          <Debrief track={track} />
        </div>
      )}
      <div className="mt-auto lg:order-5">
        <StarGoal game="short-final" />
      </div>
    </GameLayout>
  );
};
