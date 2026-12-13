// Rules for Autopilot: a PID controller holding an altitude. Heights are in hundreds of feet from the start.

export interface Gains {
  /** Each 0 to 10, as the dials show them. */
  p: number;
  i: number;
  d: number;
}

export interface Flight {
  name: string;
  hint: string;
  /** Assigned height from each time on. */
  plan: [at: number, height: number][];
  /** A steady push, from fuel or cargo moving the balance. */
  trim: number;
  gust: number;
}

export interface PilotState {
  time: number;
  height: number;
  /** Climb rate. */
  rate: number;
  /** Where the elevator is. It takes a moment to follow the command. */
  elevator: number;
  memory: number;
  inBand: number;
}

export const FLIGHT_SECONDS = 36;
/** How far off still counts as holding the height. */
export const BAND = 0.5;
export const PASS_PERCENT = 75;

export const FLIGHTS: Flight[] = [
  { name: 'Smooth air', hint: 'Two climbs and a descent. Reach each height without swinging past it.', plan: [[0, 0], [3, 4], [14, -2], [25, 3]], trim: 0, gust: 0 },
  { name: 'Nose heavy', hint: 'The cargo sits too far forward and drags you down, always by the same amount.', plan: [[0, 0], [4, 3], [20, -1]], trim: -1.9, gust: 0 },
  { name: 'Monsoon', hint: 'Nose heavy again, now with gusts. Every dial matters.', plan: [[0, 0], [5, 3], [20, -2]], trim: -1.7, gust: 1.1 },
];

export const startPilot = (): PilotState => ({ time: 0, height: 0, rate: 0, elevator: 0, memory: 0, inBand: 0 });

export const assigned = (flight: Flight, time: number) => flight.plan.reduce((height, [at, next]) => (time >= at ? next : height), 0);

const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x));

export function stepPilot(s: PilotState, gains: Gains, flight: Flight, dt: number): PilotState {
  const time = s.time + dt;
  const error = assigned(flight, time) - s.height;
  // Memory only builds near the target, or a long climb would wind it up
  const memory = gains.i === 0 ? 0 : Math.abs(error) < 2 ? clamp(s.memory + error * dt, 12) : s.memory;
  const command = clamp(gains.p * 0.26 * error + gains.i * 0.13 * memory - gains.d * 0.36 * s.rate, 5);
  const elevator = s.elevator + (command - s.elevator) * Math.min(1, dt / 0.3);
  const wind = flight.gust * (0.6 * Math.sin(time * 1.1) + 0.4 * Math.sin(time * 2.7 + 1));
  const rate = s.rate + (elevator + flight.trim + wind - 0.12 * s.rate) * dt;
  return {
    time,
    height: s.height + rate * dt,
    rate,
    elevator,
    memory,
    inBand: s.inBand + (Math.abs(error) <= BAND ? dt : 0),
  };
}

export const percentHeld = (s: PilotState) => (s.time > 0 ? Math.round((s.inBand / s.time) * 100) : 0);

/** What went wrong, read from how the flight moved. */
export function advise(gains: Gains, flight: Flight, held: number): string {
  if (held >= PASS_PERCENT) return 'Held. That’s the same loop that keeps a thermostat, a queue consumer or an autoscaler steady.';
  if (gains.p === 0) return 'Nothing pushes back yet. Give P some.';
  if (gains.d < gains.p / 2) return 'It keeps swinging past the height. More D brakes it as it gets close.';
  if (flight.trim !== 0 && gains.i === 0) return 'It settles in the wrong place and stays there. I is the only dial that notices.';
  if (gains.p < 4) return 'It’s slow to respond. Give P more.';
  if (gains.i > gains.p) return 'Too much memory makes it wallow. Ease I back.';
  return 'Close. Nudge one dial at a time and watch what changes.';
}
