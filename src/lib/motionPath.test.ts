import { describe, expect, it } from 'vitest';
import { pacedPoints, pathPoints } from './motionPath';

describe('motion paths', () => {
  it('follows straight commands, with or without repeated letters', () => {
    expect(pathPoints('M40 110H190L240 60V80')).toEqual([[40, 110], [190, 110], [240, 60], [240, 80]]);
    expect(pathPoints('M0 0L3 4 6 8')).toEqual([[0, 0], [3, 4], [6, 8]]);
  });

  it('ends a curve where the curve ends', () => {
    const points = pathPoints('M78 168C150 40 270 20 356 176');
    expect(points).toHaveLength(33);
    expect(points[32]).toEqual([356, 176]);
  });

  it('paces by distance, not by corner', () => {
    expect(pacedPoints('M0 0H30V10').map((p) => p.at)).toEqual([0, 0.75, 1]);
  });
});
