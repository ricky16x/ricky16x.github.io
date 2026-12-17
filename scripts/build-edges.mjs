/* global fetch, console, URL */
// Builds src/data/edges.json: where each of Fastly's edge servers is. GitHub Pages is served through Fastly,
// and every reply names the edge that sent it, so the home page can draw the route a page took.
// The list is read from Fastly's own documentation. Run it with "npm run edges" to pick up new locations.
import { writeFileSync } from 'node:fs';

const SOURCE = 'https://www.fastly.com/documentation/guides/concepts/pop/';
const OUT = new URL('../src/data/edges.json', import.meta.url);

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`${SOURCE}: ${response.status}`);
const page = (await response.text()).replaceAll('<!-- -->', '').replaceAll('&#x27;', '’').replaceAll('&amp;', '&');

// Each row of the table: city, code, then "latitude, longitude" in a map link
const ROW = /<tr><td>([^<]+)<\/td><td><strong>([A-Z0-9]{3,4})<\/strong><\/td><td><a[^>]*>(-?[\d.]+), (-?[\d.]+)<\/a>/g;
const edges = {};
for (const [, city, code, lat, lon] of page.matchAll(ROW)) {
  edges[code] = [city.trim(), Math.round(Number(lat) * 100) / 100, Math.round(Number(lon) * 100) / 100];
}
const count = Object.keys(edges).length;
if (count < 50) throw new Error(`Only ${count} edges found. Has the page changed?`);

const sorted = Object.fromEntries(Object.entries(edges).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(OUT, `${JSON.stringify(sorted).replaceAll('],"', '],\n"')}\n`);
console.log(`${count} edges written to src/data/edges.json`);
