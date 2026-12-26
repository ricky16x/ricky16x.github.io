export type Point = [x: number, y: number];

/** The corners of a path made of absolute M, H, V, L and C commands. Curves become short straight pieces. */
export function pathPoints(d: string): Point[] {
  const points: Point[] = [];
  let at: Point = [0, 0];
  for (const [, command, rest] of d.matchAll(/([MHVLC])([^MHVLC]*)/g)) {
    const n = rest.trim().split(/[\s,]+/).map(Number);
    const size = command === 'C' ? 6 : command === 'H' || command === 'V' ? 1 : 2;
    for (let i = 0; i < n.length; i += size) {
      const [x0, y0] = at;
      if (command === 'C') {
        const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6);
        for (let step = 1; step <= 32; step++) {
          const t = step / 32;
          const u = 1 - t;
          const mix = (a: number, b: number, c: number, e: number) => u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * e;
          points.push([mix(x0, x1, x2, x3), mix(y0, y1, y2, y3)]);
        }
        at = [x3, y3];
      } else {
        at = command === 'H' ? [n[i], y0] : command === 'V' ? [x0, n[i]] : [n[i], n[i + 1]];
        points.push(at);
      }
    }
  }
  return points;
}

/** Each point with how far along the whole path it is, from 0 to 1, so something can follow it at a steady speed. */
export function pacedPoints(d: string): { at: number; point: Point }[] {
  const points = pathPoints(d);
  let length = 0;
  const travelled = points.map(([x, y], i) => (length += i ? Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0));
  return points.map((point, i) => ({ at: length ? travelled[i] / length : 0, point }));
}
