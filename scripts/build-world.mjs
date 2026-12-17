/* global fetch, console, URL */
// Builds src/data/world.json, the country outlines under the home page's route chart, from Natural Earth
// (https://www.naturalearthdata.com/, public domain). It uses Natural Earth's India point-of-view edition, which draws
// India's boundaries as the Government of India recognises them: all of Jammu & Kashmir and Ladakh, including Aksai Chin.
// That edition only comes at 1:10m, so it is simplified here to chart size. Run it with "npm run world".
// Each outline is a flat list of longitude, latitude pairs in tenths of a degree.
import { writeFileSync } from 'node:fs';

const SOURCE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries_ind.geojson';
const OUT = new URL('../src/data/world.json', import.meta.url);
/** Degrees a simplified outline may stray from the real one. */
const TOLERANCE = 0.15;
/** Islands smaller than this, in degrees both ways, are left out. */
const SMALLEST = 0.8;

/** Douglas–Peucker: keeps only the points that bend the line by more than the tolerance. */
function simplify(points, tolerance) {
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [[x1, y1], [x2, y2]] = [points[a], points[b]];
    const length = Math.hypot(x2 - x1, y2 - y1);
    let [far, at] = [0, -1];
    for (let i = a + 1; i < b; i++) {
      const [x, y] = points[i];
      const d = length ? Math.abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / length : Math.hypot(x - x1, y - y1);
      if (d > far) [far, at] = [d, i];
    }
    if (far > tolerance) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`${SOURCE}: ${response.status}`);
const { features } = await response.json();

const india = features.find((f) => f.properties.ADM0_A3 === 'IND');
const indiaNorth = Math.max(...india.geometry.coordinates.flatMap(([ring]) => ring.map(([, lat]) => lat)));
// India's own view reaches past 37°N; the de facto line stops near 35.5°N
if (!(indiaNorth > 36.5)) throw new Error(`India only reaches ${indiaNorth}°N. Is this the India point-of-view file?`);

const outlines = features.flatMap(({ geometry }) => {
  const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates];
  // Only the outer ring of each: lakes inside a country don't matter at this size
  return polygons.flatMap(([ring]) => {
    const lons = ring.map(([lon]) => lon);
    const lats = ring.map(([, lat]) => lat);
    if (Math.max(...lons) - Math.min(...lons) < SMALLEST && Math.max(...lats) - Math.min(...lats) < SMALLEST) return [];
    const points = [];
    for (const [lon, lat] of simplify(ring, TOLERANCE)) {
      const [x, y] = [Math.round(lon * 10), Math.round(lat * 10)];
      if (points.at(-2) !== x || points.at(-1) !== y) points.push(x, y);
    }
    return points.length >= 8 ? [points] : [];
  });
});
if (outlines.length < 100) throw new Error(`Only ${outlines.length} outlines. Has the file changed?`);

writeFileSync(OUT, `[\n${outlines.map((o) => JSON.stringify(o)).join(',\n')}\n]\n`);
console.log(`${outlines.length} outlines written to src/data/world.json`);
