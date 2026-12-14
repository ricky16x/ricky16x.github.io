import type { Rng } from './aviation';

// Rules for Baggage. Bags ride a belt that splits twice, and the player sets which way each junction sends them.

export type Point = [x: number, y: number];

export const FIELD = { w: 720, h: 440 };
export const LIVES = 3;
/** A plane leaves once it has this many bags. */
export const PLANE_FULL = 5;
/** From here on, a departure makes two gates swap destinations. */
export const GATE_CHANGES_FROM = 15;
/** Seconds for one plane to leave and the next to pull in. Bags are still taken meanwhile. */
export const TURNAROUND = 2;

/** Stretches of belt. The first leads to junction 0, the next two to junctions 1 and 2, the last four to the gates. */
export const BELTS: Point[][] = [
  [[-30, 220], [150, 220]],
  [[150, 220], [215, 120], [330, 120]],
  [[150, 220], [215, 320], [330, 320]],
  [[330, 120], [375, 65], [540, 65]],
  [[330, 120], [375, 168], [540, 168]],
  [[330, 320], [375, 272], [540, 272]],
  [[330, 320], [375, 375], [540, 375]],
];
export const JUNCTIONS: Point[] = [[150, 220], [330, 120], [330, 320]];
export const GATES = 4;

const between = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(bx - ax, by - ay);
const LENGTHS = BELTS.map((belt) => belt.slice(1).reduce((sum, p, i) => sum + between(belt[i], p), 0));

/** Where a bag is drawn, part way along a belt. */
export function pointOn(belt: number, along: number): Point {
  let left = along;
  const points = BELTS[belt];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const length = between(a, b);
    if (left <= length) return [a[0] + ((b[0] - a[0]) * left) / length, a[1] + ((b[1] - a[1]) * left) / length];
    left -= length;
  }
  return points[points.length - 1];
}

export interface Bag {
  id: number;
  /** Destination, 0 to 3. Shown as a colour and a shape. */
  to: number;
  belt: number;
  along: number;
  /** Set at the last junction if it was sent the right way. A gate change after that isn't the player's fault. */
  safe?: boolean;
}

export interface BaggageState {
  time: number;
  /** How far the belt has moved altogether. */
  rolled: number;
  bags: Bag[];
  /** Whether each junction sends bags up. */
  up: [boolean, boolean, boolean];
  /** Destination served at each gate, top to bottom. */
  gates: number[];
  loads: number[];
  /** When each gate's last plane left. */
  leftAt: number[];
  delivered: number;
  lost: number;
  lastLost: { gate: number; at: number } | null;
  /** The two gates that swapped, and when. */
  change: { gates: [number, number]; at: number } | null;
  spawned: number;
  nextAt: number;
}

/** Pixels a second, and seconds between bags. Both level off, so the last stretch is hard but fair. */
export const beltSpeed = (delivered: number) => Math.min(165, 98 + delivered * 1.4);
export const bagGap = (delivered: number) => Math.max(1.05, 2.5 - delivered * 0.032);

export const startBaggage = (): BaggageState => ({
  time: 0, rolled: 0, bags: [], up: [true, true, true], gates: [0, 1, 2, 3], loads: [0, 0, 0, 0], leftAt: [-9, -9, -9, -9],
  delivered: 0, lost: 0, lastLost: null, change: null, spawned: 0, nextAt: 0.4,
});

export const isOver = (s: BaggageState) => s.lost >= LIVES;

export const flip = (s: BaggageState, junction: number): BaggageState => ({
  ...s,
  up: s.up.map((up, i) => (i === junction ? !up : up)) as BaggageState['up'],
});

/** The belt after this one, given how the junctions are set, or null at a gate. */
function nextBelt(belt: number, up: BaggageState['up']): number | null {
  if (belt === 0) return up[0] ? 1 : 2;
  if (belt === 1) return up[1] ? 3 : 4;
  if (belt === 2) return up[2] ? 5 : 6;
  return null;
}

export function stepBaggage(state: BaggageState, dt: number, rng: Rng): BaggageState {
  if (isOver(state)) return state;
  const s: BaggageState = { ...state, time: state.time + dt, rolled: state.rolled + beltSpeed(state.delivered) * dt, bags: [], gates: [...state.gates], loads: [...state.loads], leftAt: [...state.leftAt] };
  const speed = beltSpeed(state.delivered);
  for (const bag of state.bags) {
    const along = bag.along + speed * dt;
    const length = LENGTHS[bag.belt];
    if (along < length) {
      s.bags.push({ ...bag, along });
      continue;
    }
    const next = nextBelt(bag.belt, s.up);
    if (next !== null) {
      s.bags.push({ ...bag, belt: next, along: along - length, safe: next >= 3 && s.gates[next - 3] === bag.to });
      continue;
    }
    const gate = bag.belt - 3;
    if (!bag.safe && s.gates[gate] !== bag.to) {
      s.lost += 1;
      s.lastLost = { gate, at: s.time };
      continue;
    }
    s.delivered += 1;
    s.loads[gate] += 1;
    if (s.loads[gate] < PLANE_FULL) continue;
    s.loads[gate] = 0;
    s.leftAt[gate] = s.time;
    if (s.delivered < GATE_CHANGES_FROM) continue;
    // Only neighbours swap, so a bag is never left on the wrong half of the belt
    const other = gate ^ 1;
    [s.gates[gate], s.gates[other]] = [s.gates[other], s.gates[gate]];
    // Bags already loaded leave with the plane they are on
    s.loads[other] = 0;
    s.leftAt[other] = s.time;
    s.change = { gates: [gate, other], at: s.time };
  }
  if (s.time >= s.nextAt) {
    s.spawned += 1;
    s.bags.push({ id: s.spawned, to: Math.floor(rng() * GATES), belt: 0, along: 0 });
    s.nextAt = s.time + bagGap(s.delivered);
  }
  return s;
}
