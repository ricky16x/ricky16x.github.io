import { describe, expect, it } from 'vitest';
import { GAMES } from '../data/aviation';
import { FLIGHT_SECONDS, FLIGHTS, Gains, PASS_PERCENT, percentHeld, startPilot, stepPilot } from './autopilot';
import { seededRng } from './aviation';
import { closePairs, GATE, Plane, RadarState, SCOPE, setRoute, startRadar, stepRadar, THRESHOLD, turnPlane } from './radar';
import { rankFor, STAR_GOALS, starsFor, STARS_TOTAL } from './stars';

describe('Autopilot', () => {
  const held = (gains: Gains, flight: number) => {
    let s = startPilot();
    while (s.time < FLIGHT_SECONDS) s = stepPilot(s, gains, FLIGHTS[flight], 1 / 120);
    return percentHeld(s);
  };

  it('can be passed on every flight', () => {
    expect(held({ p: 7, i: 0, d: 5 }, 0)).toBeGreaterThanOrEqual(PASS_PERCENT);
    expect(held({ p: 10, i: 9, d: 7 }, 1)).toBeGreaterThanOrEqual(PASS_PERCENT);
    expect(held({ p: 10, i: 9, d: 9 }, 2)).toBeGreaterThanOrEqual(PASS_PERCENT);
  });

  it('fails on the dials it starts with', () => {
    for (const i of FLIGHTS.keys()) expect(held({ p: 3, i: 0, d: 0 }, i)).toBeLessThan(PASS_PERCENT);
  });

  it('needs the memory dial once the load is off balance', () => {
    for (let p = 0; p <= 10; p += 2) for (let d = 0; d <= 10; d += 2) expect(held({ p, i: 0, d }, 1)).toBeLessThan(PASS_PERCENT);
  });
});

describe('Radar', () => {
  const plane = (id: number, x: number, y: number, heading = 0): Plane => ({
    id, x, y, heading, callsign: `T${id}`, wake: 'Medium', speed: 33, path: [], established: false,
  });
  const quiet = (planes: Plane[]): RadarState => ({ time: 0, planes, landed: 0, spawned: planes.length, nextAt: 1e9, conflict: null });
  const run = (s: RadarState, seconds: number) => {
    const rng = seededRng(1);
    for (let i = 0; i < seconds * 30; i++) s = stepRadar(s, 1 / 30, rng);
    return s;
  };

  it('lands an aircraft whose route reaches the gate, and only then', () => {
    const start = quiet([plane(1, 100, 100)]);
    const routed = setRoute(start, 1, [[200, 200], [GATE[0] + 5, GATE[1] - 5], [700, 10]]);
    expect(routed.planes[0]).toMatchObject({ established: true, path: [[200, 200], GATE, THRESHOLD] });
    expect(run(routed, 20)).toMatchObject({ landed: 1, planes: [] });
    expect(run(setRoute(start, 1, [[200, 200]]), 20).landed).toBe(0);
  });

  it('ends the shift when two aircraft meet', () => {
    const s = quiet([plane(1, 300, 400), plane(2, 420, 400, Math.PI)]);
    expect(closePairs(s.planes)).toHaveLength(0);
    expect(run(s, 5).conflict?.map((p) => p.id)).toEqual([1, 2]);
  });

  it('turns aircraft back at the edge and off a route when told', () => {
    const s = run(quiet([plane(1, 700, 400)]), 60);
    expect(s.planes[0].x).toBeGreaterThan(0);
    expect(s.planes[0].x).toBeLessThan(SCOPE.w);
    const routed = setRoute(quiet([plane(1, 100, 100)]), 1, [GATE]);
    expect(turnPlane(routed, 1, 1).planes[0]).toMatchObject({ path: [], established: false, heading: 1 });
  });

  it('never ends a shift before there is time to act', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = seededRng(seed);
      let s = startRadar(rng);
      while (!s.conflict && s.time < 14) s = stepRadar(s, 1 / 30, rng);
      expect(s.conflict, `seed ${seed}`).toBeNull();
    }
  });
});

describe('stars', () => {
  it('has three goals for every game, and a rank from first star to last', () => {
    expect(GAMES.every((g) => STAR_GOALS[g.id].length === 3)).toBe(true);
    expect([0, 7, 8, 30].map((n) => starsFor(n, [8, 16, 30]))).toEqual([0, 0, 1, 3]);
    expect(rankFor(0)).toBe('Student pilot');
    expect(rankFor(STARS_TOTAL - 1)).not.toBe('Captain');
    expect(rankFor(STARS_TOTAL)).toBe('Captain');
  });
});
