import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { safeGetStorage, safeSetStorage } from '../../lib/browser';
import { usePlaying, useReducedMotion } from '../../lib/hooks';
import {
  closePairs, extendRoute, GATE, GATE_RADIUS, Plane, Point, RadarState, SCOPE, setRoute, startRadar, stepRadar, THRESHOLD, turnPlane,
} from '../../lib/radar';
import { sounds } from '../../lib/sound';
import { awardStars, starsFor } from '../../lib/stars';
import { PLANE_PATH } from '../Plane';
import { aircraftOf } from '../../lib/aviation';
import { fade, mix, Palette, usePalette } from '../../lib/scene';
import { Cover, GameLayout, Stat, StarGoal } from './Layout';

const { w: W, h: H } = SCOPE;
const BEST_KEY = 'ricky16x-radar-best';
const TONE = { Light: 'blue', Medium: 'green', Heavy: 'red' } as const;
const SIZE = { Light: 0.85, Medium: 1.1, Heavy: 1.45 };
const SWEEP_SECONDS = 5;
/** How near a press has to be to pick an aircraft up. Generous, for thumbs. */
const REACH = 46;
const shape = new Path2D(PLANE_PATH);

function draw(ctx: CanvasRenderingContext2D, colours: Palette, s: RadarState, picked: number | null, trails: Map<number, Point[]>, still: boolean, noses = new Map<number, number>()) {
  const scale = ctx.canvas.width / W;
  // Aircraft and labels grow on small screens, where the whole scope shrinks
  const zoom = ctx.canvas.clientWidth < 520 ? 1.5 : 1;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const { base, ink, line, red, yellow } = colours;
  ctx.fillStyle = mix(line, base, 0.04);
  ctx.fillRect(0, 0, W, H);

  // Range rings around the field
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = fade(ink, 0.1);
  for (const r of [90, 180, 270, 360, 450]) {
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, r, 0, 7);
    ctx.stroke();
  }
  if (!still) {
    const a = (s.time / SWEEP_SECONDS) * Math.PI * 2;
    const beam = ctx.createConicGradient(a, W / 2, H / 2);
    beam.addColorStop(0, fade(line, 0));
    beam.addColorStop(0.8, fade(line, 0));
    beam.addColorStop(1, fade(line, 0.2));
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, W, H);
  }

  // The gate and the runway behind it
  ctx.setLineDash([2, 8]);
  ctx.strokeStyle = yellow;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(GATE[0] + GATE_RADIUS, GATE[1]);
  ctx.lineTo(THRESHOLD[0], THRESHOLD[1]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = fade(yellow, 0.14);
  ctx.beginPath();
  ctx.arc(GATE[0], GATE[1], GATE_RADIUS, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = mix(ink, base, 0.2);
  ctx.fillRect(THRESHOLD[0], THRESHOLD[1] - 9, 130, 18);
  ctx.fillStyle = mix(ink, base, 0.8);
  for (let x = 14; x < 124; x += 20) ctx.fillRect(THRESHOLD[0] + x, THRESHOLD[1] - 0.8, 11, 1.6);
  ctx.font = `500 ${14 * zoom}px "Archivo Variable", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = ink;
  ctx.fillText('Gate', GATE[0], GATE[1] + GATE_RADIUS + 19 * zoom);

  for (const p of s.planes) {
    if (p.path.length === 0) continue;
    ctx.strokeStyle = colours[TONE[p.wake]];
    ctx.globalAlpha = p.established ? 0.85 : 0.5;
    ctx.lineWidth = 2.5;
    ctx.setLineDash(p.established ? [] : [5, 7]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    for (const [x, y] of p.path) ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  for (const [a, b] of closePairs(s.planes)) {
    ctx.strokeStyle = red;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    for (const p of [a, b]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 25, 0, 7);
      ctx.stroke();
    }
  }

  for (const p of s.planes) {
    ctx.fillStyle = colours[TONE[p.wake]];
    (trails.get(p.id) ?? []).forEach(([x, y], i, all) => {
      ctx.globalAlpha = ((i + 1) / all.length) * 0.45;
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    });
    ctx.globalAlpha = 1;
    if (p.id === picked) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 27, 0, 7);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(noses.get(p.id) ?? p.heading);
    ctx.scale(SIZE[p.wake] * zoom, SIZE[p.wake] * zoom);
    ctx.fill(shape);
    ctx.restore();
    // Labels sit inside the scope whichever edge the aircraft is near
    const left = p.x > W - 150 * zoom;
    ctx.textAlign = left ? 'right' : 'left';
    ctx.font = `500 ${14 * zoom}px "Archivo Variable", sans-serif`;
    ctx.fillStyle = ink;
    const [labelX, labelY] = [p.x + (left ? -1 : 1) * (6 + 18 * zoom), p.y - 13 < 14 ? p.y + 26 : p.y - 13];
    ctx.fillText(p.callsign, labelX, labelY);
    if (p.id === picked) {
      ctx.fillStyle = mix(ink, base, 0.65);
      ctx.fillText(aircraftOf(p.callsign), labelX, labelY + 17 * zoom);
    }
  }

  if (s.conflict) {
    const [a, b] = s.conflict;
    ctx.strokeStyle = red;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc((a.x + b.x) / 2, (a.y + b.y) / 2, 44, 0, 7);
    ctx.stroke();
  }
}

const nearest = (planes: Plane[], [x, y]: Point) =>
  planes
    .map((p) => ({ p, gap: Math.hypot(p.x - x, p.y - y) }))
    .filter(({ gap }) => gap < REACH)
    .sort((a, b) => a.gap - b.gap)[0]?.p;

export const Radar: React.FC = () => {
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const [landed, setLanded] = useState(0);
  const [result, setResult] = useState<{ landed: number; pair: string } | null>(null);
  const [best, setBest] = useState(() => Number(safeGetStorage(BEST_KEY)) || 0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<RadarState | null>(null);
  const pickedRef = useRef<number | null>(null);
  /** The last pointer position that counted, and whether the route has begun. */
  const strokeRef = useRef<{ at: Point; begun: boolean } | null>(null);
  const paletteRef = useRef<Palette | null>(null);
  const repaintRef = useRef<(() => void) | null>(null);
  usePlaying(playing);
  usePalette(canvasRef, paletteRef, repaintRef);

  // Picture behind the start button
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || playing || result) return;
    const plane = (id: number, callsign: string, wake: Plane['wake'], x: number, y: number, heading: number): Plane => ({
      id, callsign, wake, x, y, heading, speed: 0, path: [], established: false,
    });
    let demo: RadarState = {
      time: 3, landed: 0, spawned: 3, nextAt: 99, conflict: null,
      planes: [plane(1, 'Emirates 61', 'Heavy', 110, 130, 0.3), plane(2, 'Loganair 16', 'Light', 610, 110, 2.5), plane(3, 'IndiGo 89', 'Medium', 600, 400, 3.4)],
    };
    demo = setRoute(demo, 1, [[150, 145], [200, 180], [245, 225], GATE]);
    demo = setRoute(demo, 3, [[520, 390], [400, 400], [290, 370], [215, 320], [225, 270], GATE]);
    const paint = () => {
      const width = Math.round(Math.min(1600, canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
      if (width && canvas.width !== width) {
        canvas.width = width;
        canvas.height = Math.round((width * H) / W);
      }
      if (paletteRef.current) draw(ctx, paletteRef.current, demo, null, new Map(), false);
    };
    paint();
    repaintRef.current = paint;
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [playing, result]);

  useEffect(() => {
    if (!playing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    let state = startRadar(Math.random);
    stateRef.current = state;
    pickedRef.current = null;
    const trails = new Map<number, Point[]>();
    // Noses swing round to a new heading instead of snapping to it
    const noses = new Map<number, number>();
    let trailAt = 0;
    let warned = 0;
    let frame = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const before = stateRef.current!;
      state = stepRadar(before, dt, Math.random);
      stateRef.current = state;
      if (state.landed > before.landed) {
        setLanded(state.landed);
        sounds.landing(1);
      }
      if (state.spawned > before.spawned) sounds.click();
      if (closePairs(state.planes).length > 0 && now - warned > 900) {
        warned = now;
        sounds.alert();
      }
      if (state.time - trailAt > 0.5) {
        trailAt = state.time;
        for (const p of state.planes) trails.set(p.id, [...(trails.get(p.id) ?? []), [p.x, p.y] as Point].slice(-9));
      }
      for (const p of state.planes) {
        const nose = noses.get(p.id) ?? p.heading;
        const turn = Math.atan2(Math.sin(p.heading - nose), Math.cos(p.heading - nose));
        noses.set(p.id, nose + turn * Math.min(1, dt * 9));
      }
      repaintRef.current = () => {
        if (paletteRef.current) draw(ctx, paletteRef.current, state, pickedRef.current, trails, reduced, noses);
      };
      repaintRef.current();
      if (state.conflict) {
        const total = state.landed;
        setResult({ landed: total, pair: state.conflict.map((p) => p.callsign).join(' and ') });
        setPlaying(false);
        setBest((b) => Math.max(b, total));
        awardStars('radar', starsFor(total, [5, 12, 25]));
        sounds.wrong();
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, [role="dialog"]')) return;
      const s = stateRef.current!;
      const id = pickedRef.current;
      if (e.key === 'n' || e.key === 'N') {
        const at = s.planes.findIndex((p) => p.id === id);
        pickedRef.current = s.planes[(at + 1) % s.planes.length]?.id ?? null;
      } else if (id !== null && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        stateRef.current = turnPlane(s, id, (e.key === 'ArrowLeft' ? -1 : 1) * (Math.PI / 12));
      } else if (id !== null && (e.key === 'g' || e.key === 'G')) {
        stateRef.current = setRoute(s, id, [GATE]);
        sounds.click();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
    };
  }, [playing, reduced]);

  useEffect(() => {
    safeSetStorage(BEST_KEY, String(best));
  }, [best]);

  const at = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H];
  };
  const release = () => {
    strokeRef.current = null;
  };

  return (
    <GameLayout
      stage={
        <div className="scene relative">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            role="img"
            aria-label="Radar scope. A yellow gate on the left leads to a runway in the middle, with aircraft flying in from every side"
            className={`block w-full select-none ${playing ? 'cursor-crosshair touch-none' : ''}`}
            onPointerDown={(e) => {
              if (!playing || !stateRef.current) return;
              const point = at(e);
              const plane = nearest(stateRef.current.planes, point);
              pickedRef.current = plane?.id ?? null;
              if (!plane) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              strokeRef.current = { at: point, begun: false };
            }}
            onPointerMove={(e) => {
              const stroke = strokeRef.current;
              const id = pickedRef.current;
              if (!playing || !stroke || id === null || !stateRef.current) return;
              if (!stateRef.current.planes.some((p) => p.id === id)) return release();
              const point = at(e);
              const next = extendRoute(stateRef.current, id, stroke.at, point, !stroke.begun);
              if (!next) return;
              strokeRef.current = { at: point, begun: true };
              stateRef.current = next;
              if (stateRef.current.planes.find((p) => p.id === id)?.established) {
                sounds.correct();
                release();
              }
            }}
            onPointerUp={release}
            onPointerCancel={release}
          />
          {!playing && (
            <Cover
              title={result ? (result.landed === 1 ? '1 aircraft landed' : `${result.landed} aircraft landed`) : undefined}
              note={result && `Then ${result.pair} wanted the same piece of sky. The collision alarm sent them apart, and you off shift.`}
            >
              <button
                type="button"
                onClick={() => {
                  setLanded(0);
                  setResult(null);
                  setPlaying(true);
                }}
                className="btn btn-primary"
              >
                {result ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {result ? 'Another shift' : 'Take the scope'}
              </button>
            </Cover>
          )}
        </div>
      }
    >
      <div className="flex gap-8">
        <Stat label="landed" value={landed} />
        <Stat label="best" value={best} />
      </div>
      <div className="space-y-2 text-sm leading-relaxed text-secondary">
        <p>
          <strong className="font-medium text-primary">Drag from an aircraft to the yellow gate.</strong> It follows the line you draw and lands by itself. Redraw any time.
        </p>
        <p>Two writers in one place is a race condition. Here it has wings, so keep them apart.</p>
        <p>Blue is light and quick, red is heavy and slow. They will catch each other up.</p>
        <p className="hidden lg:block">On a keyboard: N picks the next aircraft, the left and right arrows turn it, and G sends it to the gate.</p>
      </div>
      <StarGoal game="radar" />
    </GameLayout>
  );
};
