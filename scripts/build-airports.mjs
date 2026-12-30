/* global fetch, console, URL, URLSearchParams */
// Builds src/data/airports.json and airports-more.json from OurAirports (https://ourairports.com/data/), which is in the public domain.
// Where that has no usable runways for an Indian airport, they come from OpenStreetMap (ODbL, so the game credits it).
// Run it with "npm run airports" to pick up changes. Nothing else needs the network or the raw files.
import { writeFileSync } from 'node:fs';

const SOURCE = 'https://davidmegginson.github.io/ourairports-data';
const OUT = new URL('../src/data/airports.json', import.meta.url);
const OUT_MORE = new URL('../src/data/airports-more.json', import.meta.url);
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

const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const INDIA = '[out:json][timeout:60];area["ISO3166-1"="IN"][admin_level=2]->.a;way["aeroway"="runway"](area.a);out tags geom;';

async function loadIndia() {
  for (const url of OVERPASS) {
    const response = await fetch(url, { method: 'POST', headers: { 'User-Agent': 'airport-build-script' }, body: new URLSearchParams({ data: INDIA }) }).catch(() => null);
    if (!response?.ok) continue;
    const { elements } = await response.json();
    if (elements.length > 300) return elements.filter((w) => !w.tags.disused && !w.tags.abandoned).map((w) => ({ ref: w.tags.ref ?? '', ends: [w.geometry[0], w.geometry.at(-1)] }));
  }
  throw new Error('OpenStreetMap did not answer. Try again in a few minutes.');
}

const [airports, runways, mapped] = await Promise.all([load('airports'), load('runways'), loadIndia()]);
const byAirport = Map.groupBy(runways.filter((r) => r.closed !== '1'), (r) => r.airport_ident);
const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
let incomplete = 0;
let fromMap = 0;

// Each mapped runway belongs to the nearest airport, so Juhu doesn't get Mumbai's
const indian = airports.filter((a) => a.iso_country === 'IN' && a.type.endsWith('_airport'));
const mappedAt = Map.groupBy(mapped, ({ ends: [p, q] }) => {
  const [lat, lon] = [(p.lat + q.lat) / 2, (p.lon + q.lon) / 2];
  const far = (a) => Math.hypot(rad(a.latitude_deg - lat), rad(a.longitude_deg - lon) * Math.cos(rad(lat))) * EARTH;
  const nearest = indian.reduce((a, b) => (far(b) < far(a) ? b : a));
  return far(nearest) < 2500 ? nearest.ident : null;
});

/** An airport's runways from the map, with the pieces of a split runway joined up. */
function mappedStrips(ident, east, north) {
  const found = [];
  const pieces = (mappedAt.get(ident) ?? []).map(({ ref, ends }) => ({ ref, ends: ends.map((p) => [east(p.lon), north(p.lat)]) }));
  const size = ([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  // A closed outline starts and ends at the same point
  for (const piece of pieces.filter((p) => size(p.ends) > 50).sort((a, b) => size(b.ends) - size(a.ends))) {
    const line = found.find(({ ends: [p, q] }) => {
      const [ux, uy] = [(q[0] - p[0]) / size([p, q]), (q[1] - p[1]) / size([p, q])];
      return piece.ends.every(([x, y]) => Math.abs((x - p[0]) * uy - (y - p[1]) * ux) < 40);
    });
    if (!line) found.push(piece);
    else {
      const all = [...line.ends, ...piece.ends];
      line.ends = all.flatMap((p) => all.map((q) => [p, q])).reduce((a, b) => (size(b) > size(a) ? b : a));
      line.ref ||= piece.ref;
    }
  }
  return found.filter((r) => size(r.ends) >= 500).map(({ ref, ends }) => {
    const compass = ([p, q]) => ((Math.atan2(q[0] - p[0], q[1] - p[1]) * 180) / Math.PI + 360) % 360;
    // Low number first. Without painted numbers on the map, the heading gives them.
    const marked = ref.replace(/ /g, '').split('/').sort();
    const good = marked.length === 2 && marked.every((n) => /^\d{2}[LRC]?$/.test(n)) && parseInt(marked[1], 10) - parseInt(marked[0], 10) === 18;
    const fits = good && [ends, [...ends].reverse()].some((e) => turn(compass(e), parseInt(marked[0], 10) * 10) <= 20);
    const number = Math.round(compass(ends) / 10) % 18 || 18;
    const names = fits ? marked : [number, number + 18].map((n) => String(n).padStart(2, '0'));
    const forward = turn(compass(ends), parseInt(names[0], 10) * 10) < 90 ? ends : [...ends].reverse();
    return [...names, ...forward.flat().map(Math.round)];
  });
}

const out = airports.flatMap((a) => {
  const india = a.iso_country === 'IN';
  // 1 for large, 0 for ordinary, -1 for an airstrip nobody sells tickets to
  const size = a.type === 'large_airport' ? 1 : a.type === 'medium_airport' || a.scheduled_service === 'yes' ? 0 : -1;
  const passengers = a.type === 'small_airport' && (india || a.scheduled_service === 'yes');
  if (a.type !== 'large_airport' && a.type !== 'medium_airport' && !passengers) return [];
  const icao = a.icao_code || a.ident;
  if (!india && !/^[A-Z][A-Z0-9]{3}$/.test(icao)) return [];
  const lat = Number(a.latitude_deg);
  const lon = Number(a.longitude_deg);
  // Metres east and north of the airport's own position. Flat is accurate enough across one field.
  const east = (x) => rad(Number(x) - lon) * Math.cos(rad(lat)) * EARTH;
  const north = (y) => rad(Number(y) - lat) * EARTH;

  // A layout with a runway missing would give wrong answers, so one bad full-size runway rules out the airport.
  // With a single runway only its direction matters, so there a stale or missing position can be forgiven.
  const open = byAirport.get(a.ident) ?? [];
  const fullSize = (r) => !(Number(r.length_ft) < 3000);
  const only = open.filter(fullSize).length === 1 || open.length === 1;
  const unlocated = [];
  let guessed = false;
  let strips = open.flatMap((r) => {
    const unusable = () => {
      if (fullSize(r)) unlocated.push(r);
      return [];
    };
    if (![r.le_ident, r.he_ident].every((n) => /^\d{2}[LRC]?$/.test(n))) return unusable();
    const listed = Number(r.length_ft) * 0.3048;
    const given = r.le_heading_degT === '' ? null : Number(r.le_heading_degT);
    const painted = parseInt(r.le_ident, 10) * 10;

    const ends = [r.le_latitude_deg, r.le_longitude_deg, r.he_latitude_deg, r.he_longitude_deg];
    if (ends.every((v) => v !== '')) {
      const [x1, y1, x2, y2] = [east(ends[1]), north(ends[0]), east(ends[3]), north(ends[2])];
      const length = Math.hypot(x2 - x1, y2 - y1);
      const heading = (Math.atan2(x2 - x1, y2 - y1) * 180) / Math.PI;
      const agrees = given === null || turn(heading, given) <= 8;
      // Runways get extended, so with the heading confirmed the listed length may have moved on from the positions
      const slack = given === null ? 0.2 : only ? Infinity : 0.35;
      const wrongLength = listed > 0 && Math.abs(length - listed) / listed > slack;
      const farAway = Math.hypot((x1 + x2) / 2, (y1 + y2) / 2) > 12000;
      if (length >= 700 && agrees && !wrongLength && !farAway) return [[r.le_ident, r.he_ident, ...[x1, y1, x2, y2].map(Math.round)]];
    }

    // No usable positions: centre it on the airport. The painted number is magnetic, and only close to true north
    // in some places. India is one, within about two degrees.
    const heading = given ?? (india ? painted : null);
    if (!only || heading === null || turn(heading, painted) > 40 || !(listed >= 700)) return unusable();
    guessed = true;
    const [x, y] = [(Math.sin(rad(heading)) * listed) / 2, (Math.cos(rad(heading)) * listed) / 2];
    return [[r.le_ident, r.he_ident, ...[-x, -y, x, y].map(Math.round)]];
  });
  // The wind treats parallel runways the same, so one that is only missing its position does no harm
  let whole = unlocated.every((r) => strips.some(([low]) => parseInt(low, 10) === parseInt(r.le_ident, 10)));
  if (india && (strips.length === 0 || !whole || guessed)) {
    const better = mappedStrips(a.ident, east, north);
    if (better.length > 0) {
      strips = better;
      whole = true;
      fromMap += 1;
    }
  }
  if (strips.length === 0 || !whole) {
    incomplete += 1;
    return [];
  }
  return [[icao, a.name.replace(/ (International )?Airport$/, (_, i) => (i ? ' International' : '')), a.municipality, a.iso_country, Number(lat.toFixed(3)), Number(lon.toFixed(3)), size, strips]];
});

out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
// Practice only needs the large ones and India, so the rest load when someone asks for live wind
const save = (file, rows) => writeFileSync(file, `[\n${rows.map((row) => JSON.stringify(row)).join(',\n')}\n]\n`);
const first = (row) => row[6] === 1 || row[3] === 'IN';
save(OUT, out.filter(first));
save(OUT_MORE, out.filter((row) => !first(row)));
console.log(`${out.length} airports, ${out.reduce((n, a) => n + a[7].length, 0)} runways. ${fromMap} laid out from OpenStreetMap. Left out ${incomplete} airports with missing or contradictory runways.`);
