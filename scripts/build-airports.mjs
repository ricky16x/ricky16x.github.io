/* global fetch, console, URL */
// Builds src/data/airports.json from OurAirports (https://ourairports.com/data/), which is in the public domain.
// Run it with "npm run airports" to pick up changes. Nothing else needs the network or the raw files.
import { writeFileSync } from 'node:fs';

const SOURCE = 'https://davidmegginson.github.io/ourairports-data';
const OUT = new URL('../src/data/airports.json', import.meta.url);
const EARTH = 6371000;
const rad = (d) => (d * Math.PI) / 180;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') {
      row.push(cell.replace(/\r$/, ''));
      cell = '';
      if (c === '\n') {
        rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((name, i) => [name, r[i] ?? ''])));
}

const load = async (name) => {
  const response = await fetch(`${SOURCE}/${name}.csv`);
  if (!response.ok) throw new Error(`${name}.csv: ${response.status}`);
  return parseCsv(await response.text());
};

const [airports, runways] = await Promise.all([load('airports'), load('runways')]);
const byAirport = Map.groupBy(runways.filter((r) => r.closed !== '1'), (r) => r.airport_ident);
const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
let incomplete = 0;

const out = airports.flatMap((a) => {
  if (a.type !== 'large_airport' && a.type !== 'medium_airport') return [];
  const icao = a.icao_code || a.ident;
  if (!/^[A-Z][A-Z0-9]{3}$/.test(icao)) return [];
  const lat = Number(a.latitude_deg);
  const lon = Number(a.longitude_deg);
  // Metres east and north of the airport's own position. Flat is accurate enough across one field.
  const east = (x) => rad(Number(x) - lon) * Math.cos(rad(lat)) * EARTH;
  const north = (y) => rad(Number(y) - lat) * EARTH;

  // A layout with a runway missing would give wrong answers, so one bad full-size runway rules out the airport
  let whole = true;
  const strips = (byAirport.get(a.ident) ?? []).flatMap((r) => {
    const unusable = () => {
      if (!(Number(r.length_ft) < 3000)) whole = false;
      return [];
    };
    const ends = [r.le_latitude_deg, r.le_longitude_deg, r.he_latitude_deg, r.he_longitude_deg];
    if (ends.some((v) => v === '')) return unusable();
    if (![r.le_ident, r.he_ident].every((n) => /^\d{2}[LRC]?$/.test(n))) return unusable();
    const [x1, y1, x2, y2] = [east(ends[1]), north(ends[0]), east(ends[3]), north(ends[2])];
    const length = Math.hypot(x2 - x1, y2 - y1);
    const heading = (Math.atan2(x2 - x1, y2 - y1) * 180) / Math.PI;
    const listed = Number(r.length_ft) * 0.3048;
    // Positions have to agree with the listed length and heading, or one of them is a typing mistake
    const wrongLength = listed > 0 && Math.abs(length - listed) / listed > 0.2;
    const wrongHeading = r.le_heading_degT !== '' && turn(heading, Number(r.le_heading_degT)) > 8;
    const farAway = Math.hypot((x1 + x2) / 2, (y1 + y2) / 2) > 12000;
    if (length < 700 || wrongLength || wrongHeading || farAway) return unusable();
    return [[r.le_ident, r.he_ident, ...[x1, y1, x2, y2].map(Math.round)]];
  });
  if (strips.length === 0 || !whole) {
    incomplete += 1;
    return [];
  }
  return [[icao, a.name.replace(/ (International )?Airport$/, (_, i) => (i ? ' International' : '')), a.municipality, a.iso_country, Number(lat.toFixed(3)), Number(lon.toFixed(3)), a.type === 'large_airport' ? 1 : 0, strips]];
});

out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
writeFileSync(OUT, `[\n${out.map((row) => JSON.stringify(row)).join(',\n')}\n]\n`);
console.log(`${out.length} airports, ${out.reduce((n, a) => n + a[7].length, 0)} runways. Left out ${incomplete} airports with missing or contradictory runways.`);
