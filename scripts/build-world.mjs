/* global fetch, console, URL */
// Builds src/data/world.json, the country outlines under the home page's route chart, from Natural Earth's
// 1:110m countries (https://www.naturalearthdata.com/, public domain). Run it with "npm run world".
// Each outline is a flat list of longitude, latitude pairs in tenths of a degree: plenty for a chart, and small.
import { writeFileSync } from 'node:fs';

const SOURCE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson';
const OUT = new URL('../src/data/world.json', import.meta.url);

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`${SOURCE}: ${response.status}`);
const { features } = await response.json();

const outlines = features.flatMap(({ geometry }) => {
  const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates];
  // Only the outer ring of each: lakes inside a country don't matter at this size
  return polygons.flatMap(([ring]) => {
    const points = [];
    for (const [lon, lat] of ring) {
      const [x, y] = [Math.round(lon * 10), Math.round(lat * 10)];
      if (points.at(-2) !== x || points.at(-1) !== y) points.push(x, y);
    }
    return points.length >= 8 ? [points] : [];
  });
});
if (outlines.length < 100) throw new Error(`Only ${outlines.length} outlines. Has the file changed?`);

writeFileSync(OUT, `[\n${outlines.map((o) => JSON.stringify(o)).join(',\n')}\n]\n`);
console.log(`${outlines.length} outlines written to src/data/world.json`);
