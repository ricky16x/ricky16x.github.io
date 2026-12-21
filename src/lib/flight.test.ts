import { describe, expect, it } from 'vitest';
import { LEG, nextFix, routeBank } from './flight';

describe('flight', () => {
  it('counts down to a project and moves on to the next one', () => {
    expect(nextFix(0)).toEqual({ index: 0, distance: LEG });
    expect(nextFix(LEG - 1)).toEqual({ index: 0, distance: 1 });
    expect(nextFix(LEG)).toEqual({ index: 1, distance: LEG });
  });

  it('never banks far enough to put the horizon through the text', () => {
    for (let z = 0; z < 60_000; z += 37) expect(Math.abs(routeBank(z))).toBeLessThanOrEqual(3);
  });
});
