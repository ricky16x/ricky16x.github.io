import type { Rng, WakeCategory } from './aviation';

// Rules for Radar. The scope is 800 by 500, y pointing down. Components own the clock and the drawing.

export type Point = [x: number, y: number];

export interface Plane {
  id: number;
  callsign: string;
  wake: WakeCategory;
  x: number;
  y: number;
  /** Radians, 0 pointing right. */
  heading: number;
  speed: number;
  /** Points still to fly through. Empty means straight ahead. */
  path: Point[];
  /** The route reaches the gate, so it will land by itself. */
  established: boolean;
}

export interface RadarState {
  time: number;
  planes: Plane[];
  landed: number;
  spawned: number;
  nextAt: number;
  /** The two that met. The shift ends there. */
  conflict: [Plane, Plane] | null;
}

export const SCOPE = { w: 800, h: 500 };
export const THRESHOLD: Point = [400, 250];
/** Routes that end here are taken the rest of the way to the runway. */
export const GATE: Point = [290, 250];
export const GATE_RADIUS = 34;
export const CONFLICT = 20;
export const WARNING = 62;
const MARGIN = 26;
const SPEED: Record<WakeCategory, number> = { Light: 40, Medium: 33, Heavy: 26 };
const CALLSIGNS = ['Tickr', 'Deferra', 'Verdis', 'Cipher', 'Pesky', 'Samosa', 'Chai', 'Monsoon'];

export const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** Seconds between arrivals: gentle at first, busy after two minutes. */
export const arrivalGap = (time: number) => Math.max(3.4, 8.5 - time / 30);

/** How long a newcomer could fly straight before coming near anyone flying straight. */
function secondsClear(planes: Plane[], own: Pick<Plane, 'x' | 'y' | 'heading' | 'speed'>): number {
  const at = (p: typeof own, t: number) => ({ x: p.x + Math.cos(p.heading) * p.speed * t, y: p.y + Math.sin(p.heading) * p.speed * t });
  for (let t = 0; t < 16; t += 0.5) {
    if (planes.some((p) => distance(at(p, t), at(own, t)) < WARNING)) return t;
  }
  return 16;
}

function spawn(state: RadarState, rng: Rng): Plane {
  // The roomiest of a few random edge positions, so nobody appears on top of anyone
  const spots = Array.from({ length: 6 }, (): { x: number; y: number; room: number } => {
    const along = rng();
    const [x, y] = [
      [MARGIN, 40 + along * (SCOPE.h - 80)],
      [SCOPE.w - MARGIN, 40 + along * (SCOPE.h - 80)],
      [60 + along * (SCOPE.w - 120), MARGIN],
      [60 + along * (SCOPE.w - 120), SCOPE.h - MARGIN],
    ][Math.floor(rng() * 4)];
    return { x, y, room: Math.min(999, ...state.planes.map((p) => distance(p, { x, y }))) };
  }).sort((a, b) => b.room - a.room);
  const { x, y } = spots[0];
  // Of a few ways in, take the one that stays clear of everyone for longest
  const heading = Array.from({ length: 5 }, () => Math.atan2(110 + rng() * 280 - y, 180 + rng() * 440 - x))
    .map((way) => ({ way, safe: secondsClear(state.planes, { x, y, heading: way, speed: SPEED.Medium }) }))
    .sort((a, b) => b.safe - a.safe)[0].way;
  const roll = rng();
  const wake: WakeCategory = roll < 0.3 ? 'Heavy' : roll < 0.7 ? 'Medium' : 'Light';
  return {
    id: state.spawned + 1,
    callsign: `${CALLSIGNS[Math.floor(rng() * CALLSIGNS.length)]} ${10 + Math.floor(rng() * 90)}`,
    wake,
    x,
    y,
    heading,
    speed: SPEED[wake],
    path: [],
    established: false,
  };
}

export function startRadar(rng: Rng): RadarState {
  const state: RadarState = { time: 0, planes: [], landed: 0, spawned: 0, nextAt: 5, conflict: null };
  return { ...state, planes: [spawn(state, rng)], spawned: 1 };
}

function fly(plane: Plane, dt: number): Plane {
  let { x, y, heading } = plane;
  const path = [...plane.path];
  let left = plane.speed * dt;
  while (path.length > 0 && left > 0) {
    const [tx, ty] = path[0];
    const gap = Math.hypot(tx - x, ty - y);
    if (gap > 0.01) heading = Math.atan2(ty - y, tx - x);
    if (gap > left) break;
    [x, y] = path.shift()!;
    left -= gap;
  }
  x += Math.cos(heading) * left;
  y += Math.sin(heading) * left;
  // With nowhere to go, aircraft turn back at the edge of the scope
  if (path.length === 0 && !plane.established) {
    if ((x < MARGIN && Math.cos(heading) < 0) || (x > SCOPE.w - MARGIN && Math.cos(heading) > 0)) heading = Math.PI - heading;
    if ((y < MARGIN && Math.sin(heading) < 0) || (y > SCOPE.h - MARGIN && Math.sin(heading) > 0)) heading = -heading;
  }
  return { ...plane, x, y, heading, path };
}

export function stepRadar(state: RadarState, dt: number, rng: Rng): RadarState {
  if (state.conflict) return state;
  const time = state.time + dt;
  const moved = state.planes.map((p) => fly(p, dt));
  const planes = moved.filter((p) => !(p.established && p.path.length === 0));
  const next: RadarState = { ...state, time, planes, landed: state.landed + moved.length - planes.length };
  for (const [i, a] of planes.entries()) {
    const b = planes.slice(i + 1).find((p) => distance(a, p) < CONFLICT);
    if (b) return { ...next, conflict: [a, b] };
  }
  if (time < state.nextAt) return next;
  return { ...next, planes: [...planes, spawn(next, rng)], spawned: next.spawned + 1, nextAt: time + arrivalGap(time) };
}

/** Gives one aircraft a drawn route. Reaching the gate finishes it off down to the runway. */
export function setRoute(state: RadarState, id: number, points: Point[]): RadarState {
  const atGate = points.findIndex(([x, y]) => Math.hypot(x - GATE[0], y - GATE[1]) < GATE_RADIUS);
  const path = atGate < 0 ? points : [...points.slice(0, atGate), GATE, THRESHOLD];
  return { ...state, planes: state.planes.map((p) => (p.id === id ? { ...p, path, established: atGate >= 0 } : p)) };
}

/** How far the pointer moves before it counts, so a still hand never steers. */
const STROKE_STEP = 12;
/** Points nearer than this would spin the aircraft round on the spot. */
const ELBOW_ROOM = 26;

/**
 * Adds one pointer position to the route being drawn. Returns null when it should be ignored.
 * `from` is the last position that counted, or where the press began. Only what is left to fly is kept,
 * so a slow drag never sends an aircraft back over ground it has covered.
 */
export function extendRoute(state: RadarState, id: number, from: Point, to: Point, first: boolean): RadarState | null {
  const plane = state.planes.find((p) => p.id === id);
  if (!plane || Math.hypot(to[0] - from[0], to[1] - from[1]) < STROKE_STEP) return null;
  const left = first ? [] : plane.path;
  if (left.length === 0 && Math.hypot(to[0] - plane.x, to[1] - plane.y) < ELBOW_ROOM) return null;
  return setRoute(state, id, [...left, to]);
}

/** Turns one aircraft off its route and onto a new heading. */
export function turnPlane(state: RadarState, id: number, radians: number): RadarState {
  return {
    ...state,
    planes: state.planes.map((p) => (p.id === id ? { ...p, heading: p.heading + radians, path: [], established: false } : p)),
  };
}

/** Pairs close enough to worry about. */
export function closePairs(planes: Plane[]): [Plane, Plane][] {
  return planes.flatMap((a, i) => planes.slice(i + 1).filter((b) => distance(a, b) < WARNING).map((b): [Plane, Plane] => [a, b]));
}
