import { describe, expect, it } from 'vitest';
import { GAMES } from '../data/aviation';
import { BaggageState, BELTS, flip, GATES, isOver, JUNCTIONS, PLANE_FULL, pointOn, startBaggage, stepBaggage } from './baggage';
import { seededRng } from './aviation';
import { closePairs, extendRoute, GATE, Plane, RadarState, SCOPE, setRoute, startRadar, stepRadar, THRESHOLD, turnPlane } from './radar';
import { rankFor, STAR_GOALS, starsFor, STARS_TOTAL } from './stars';

describe('Baggage', () => {
  /** Sets each junction for whichever bag will reach it next. `late` is how long a player takes to react. */
  const play = (seed: number, late: number, limit = 300) => {
    const rng = seededRng(seed);
    let s = startBaggage();
    let thinkAt = 0;
    while (!isOver(s) && s.time < limit) {
      s = stepBaggage(s, 1 / 60, rng);
      if (s.time < thinkAt) continue;
      for (const junction of [0, 1, 2]) {
        const next = s.bags.filter((b) => b.belt === junction).sort((a, b) => b.along - a.along)[0];
        if (!next) continue;
        const gate = s.gates.indexOf(next.to);
        const up = junction === 0 ? gate < 2 : gate % 2 === 0;
        if (s.up[junction] !== up) {
          s = flip(s, junction);
          // One pair of hands: every turn takes a moment
          thinkAt = s.time + late;
          break;
        }
      }
    }
    return s;
  };

  it('joins every belt to the next one', () => {
    for (const [from, to] of [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]) expect(pointOn(from, 1e6)).toEqual(BELTS[to][0]);
    expect([0, 1, 2].map((i) => pointOn(i, 1e6))).toEqual(JUNCTIONS);
  });

  it('can be kept going by a player with quick, but human, hands', () => {
    for (let seed = 1; seed <= 12; seed++) expect(play(seed, 0.3).delivered, `seed ${seed}`).toBeGreaterThan(50);
  });

  it('is gentle at the start, even for slow hands, and ends if nobody helps', () => {
    for (let seed = 1; seed <= 12; seed++) {
      expect(play(seed, 0.9).delivered, `seed ${seed}`).toBeGreaterThanOrEqual(10);
      expect(isOver(play(seed, 1e9))).toBe(true);
    }
  });

  it('sends full planes off, and always keeps one gate for each city', () => {
    let s: BaggageState = { ...startBaggage(), delivered: 30, loads: [PLANE_FULL - 1, 2, 2, 2], nextAt: 1e9, bags: [{ id: 1, to: 0, belt: 3, along: 60 }, { id: 2, to: 0, belt: 3, along: 0, safe: true }] };
    for (let i = 0; i < 240; i++) s = stepBaggage(s, 1 / 60, seededRng(3));
    // The second bag was sent correctly before the gates swapped, so it still counts
    expect([s.delivered, s.lost]).toEqual([32, 0]);
    expect(s.loads[0]).toBe(1);
    expect(s.change?.gates[0]).toBe(0);
    expect([...s.gates].sort()).toEqual(Array.from({ length: GATES }, (_, i) => i));
    expect(s.gates).toEqual([1, 0, 2, 3]);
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

  it('never turns back over a route drawn slowly', () => {
    const rng = seededRng(1);
    let s = quiet([plane(1, 100, 400)]);
    let from: [number, number] = [100, 400];
    let begun = false;
    for (let i = 1; i <= 240; i++) {
      // The pointer creeps ahead at little more than the aircraft's own speed
      const to: [number, number] = [100 + i * 1.4, 400];
      const next = extendRoute(s, 1, from, to, !begun);
      if (next) [s, from, begun] = [next, to, true];
      const before = s.planes[0].x;
      s = stepRadar(s, 1 / 30, rng);
      expect(s.planes[0].x).toBeGreaterThan(before);
    }
    expect(begun).toBe(true);
  });

  it('ignores a pointer that is held still or only twitches', () => {
    let s = quiet([plane(1, 100, 400)]);
    for (let i = 0; i < 120; i++) {
      expect(extendRoute(s, 1, [100, 400], [100 + (i % 5), 400 - (i % 4)], true)).toBeNull();
      s = stepRadar(s, 1 / 30, seededRng(1));
    }
    expect(s.planes[0].heading).toBe(0);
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
