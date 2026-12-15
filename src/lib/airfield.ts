import type { Rng } from './aviation';
import { windComponents } from './aviation';
import { describeSky, Place, Weather } from './weather';

// Wind Check's airports. Layouts are real: OurAirports lists where both ends of every runway are.

export const AIRPORT_SOURCE = { label: 'OurAirports', url: 'https://ourairports.com/data/' };

export interface Runway {
  /** Painted at each end: the low number first. */
  names: [string, string];
  /** Where each end is, in metres east and north of the airport's position. */
  ends: [[number, number], [number, number]];
}

export interface Airport extends Place {
  icao: string;
  city: string;
  country: string;
  large: boolean;
  runways: Runway[];
}

/** One way to land: every runway end that points the same way. */
export interface Approach {
  names: string[];
  /** True heading flown, 1 to 360. */
  heading: number;
  /** Where the first of them touches down, and where that runway stops. */
  from: [number, number];
  to: [number, number];
}

export interface WindRound {
  airport: Airport;
  approaches: Approach[];
  /** Approaches with as much headwind as the best one, to the knot. */
  good: number[];
  direction: number;
  speed: number;
  gust: number | null;
  report: string;
  decoded: [code: string, meaning: string][];
}

type Row = [icao: string, name: string, city: string, country: string, lat: number, lon: number, large: number, runways: [string, string, number, number, number, number][]];

export function readAirport([icao, name, city, country, lat, lon, large, runways]: Row): Airport {
  return {
    icao,
    name,
    city,
    country,
    lat,
    lon,
    large: large === 1,
    runways: runways.map(([low, high, x1, y1, x2, y2]) => ({ names: [low, high], ends: [[x1, y1], [x2, y2]] })),
  };
}

let loading: Promise<Airport[]> | null = null;

/** Loaded the first time Wind Check opens. A failed download can be tried again. */
export function loadAirports(): Promise<Airport[]> {
  loading ??= import('../data/airports.json')
    .then((m) => (m.default as unknown as Row[]).map(readAirport))
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}

const turn = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** The ways to land at an airport. Parallel runways count as one, since the wind treats them the same. */
export function approachesOf(airport: Airport): Approach[] {
  const groups: Approach[] = [];
  for (const { names, ends } of airport.runways) {
    for (const i of [0, 1] as const) {
      const [from, to] = [ends[i], ends[1 - i]];
      const degrees = (Math.atan2(to[0] - from[0], to[1] - from[1]) * 180) / Math.PI;
      const heading = (Math.round(degrees) + 360) % 360 || 360;
      const same = groups.find((g) => turn(g.heading, heading) <= 4);
      if (same) same.names.push(names[i]);
      else groups.push({ names: [names[i]], heading, from, to });
    }
  }
  return groups.sort((a, b) => a.heading - b.heading);
}

export const approachName = (a: Approach) => [...a.names].sort().join(' / ');

const country = (code: string) => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
};

export const airportPlace = (a: Airport) => [a.city, country(a.country)].filter(Boolean).join(', ');

/** Distance over the ground in kilometres. */
export function kilometres(a: Pick<Place, 'lat' | 'lon'>, b: Pick<Place, 'lat' | 'lon'>): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Airports to try for a place, best first: a large one if it is close, then simply by distance. */
export function nearestAirports(airports: Airport[], place: Place, count: number): Airport[] {
  const near = airports.map((airport) => ({ airport, km: kilometres(airport, place) })).sort((a, b) => a.km - b.km);
  const main = near.find(({ airport, km }) => airport.large && km < 60);
  return (main ? [main, ...near.filter((n) => n !== main)] : near).slice(0, count).map(({ airport }) => airport);
}

/**
 * Reads the wind against a real layout. Null when it is calm, or when every direction would do,
 * because then there is no wrong answer.
 */
export function makeRound(airport: Airport, weather: Weather, now: Date): WindRound | null {
  const speed = Math.round(weather.windSpeed);
  const direction = (Math.round((((weather.windFrom % 360) + 360) % 360) / 10) * 10) % 360 || 360;
  const approaches = approachesOf(airport);
  const winds = approaches.map((a) => windComponents(a.heading, direction, speed).headwind);
  const best = Math.max(...winds);
  if (speed < 2 || best - Math.min(...winds) < 2) return null;

  const two = (n: number) => String(n).padStart(2, '0');
  const signed = (n: number) => (n < 0 ? `M${two(-n)}` : two(n));
  const gust = weather.gust >= speed + 10 ? Math.round(weather.gust) : null;
  const time = `${two(now.getUTCDate())}${two(now.getUTCHours())}${two(now.getUTCMinutes())}Z`;
  const wind = `${String(direction).padStart(3, '0')}${two(speed)}${gust ? `G${gust}` : ''}KT`;
  const temperature = Math.round(weather.temperature);
  const pressure = Math.round(weather.pressure);
  return {
    airport,
    approaches,
    good: winds.flatMap((w, i) => (w === best ? [i] : [])),
    direction,
    speed,
    gust,
    report: `${airport.icao} ${time} ${wind} ${signed(temperature)} Q${pressure}`,
    decoded: [
      [airport.icao, `${airport.name}, ${airportPlace(airport)}`],
      [time, `Day ${now.getUTCDate()}, ${two(now.getUTCHours())}:${two(now.getUTCMinutes())} UTC`],
      [wind, `Wind from ${String(direction).padStart(3, '0')}° at ${speed} knots${gust ? `, gusting ${gust}` : ''}`],
      [signed(temperature), `${temperature} °C, ${describeSky(weather.code, weather.isDay)}`],
      [`Q${pressure}`, `Pressure ${pressure} hPa`],
    ],
  };
}

/** Big airports whose runways cross or fan out, so the wind really has to be read. */
export const isInteresting = (a: Airport) => {
  const ways = approachesOf(a);
  return a.large && ways.length >= 4 && ways.length <= 8 && ways.some((x) => turn(x.heading, ways[0].heading) > 25 && turn(x.heading, ways[0].heading) < 155);
};

/** A few different airports, picked at random. */
export function pickAirports(airports: Airport[], count: number, rng: Rng): Airport[] {
  const pool = airports.filter(isInteresting);
  return Array.from({ length: Math.min(count, pool.length) }, () => pool.splice(Math.floor(rng() * pool.length), 1)[0]);
}

/** A real airport in weather made up for practice, with one direction clearly best. */
export function makePracticeRound(airports: Airport[], now: Date, rng: Rng): WindRound {
  for (;;) {
    const [airport] = pickAirports(airports, 1, rng);
    const windSpeed = 8 + Math.floor(rng() * 18);
    const round = makeRound(
      airport,
      {
        temperature: 4 + Math.floor(rng() * 28),
        code: [0, 2, 3, 61][Math.floor(rng() * 4)],
        isDay: true,
        windSpeed,
        windFrom: 10 * (1 + Math.floor(rng() * 36)),
        gust: rng() < 0.35 ? windSpeed + 10 + Math.floor(rng() * 6) : windSpeed,
        pressure: 1002 + Math.floor(rng() * 20),
      },
      now
    );
    if (round && round.good.length === 1) return round;
  }
}

/** Metres to chart units: the whole field, centred, inside the given radius. */
export function fitField(airport: Airport, radius: number): (p: [number, number]) => [number, number] {
  const points = airport.runways.flatMap((r) => r.ends);
  const middle = [0, 1].map((k) => (Math.min(...points.map((p) => p[k])) + Math.max(...points.map((p) => p[k]))) / 2);
  const reach = Math.max(...points.map((p) => Math.hypot(p[0] - middle[0], p[1] - middle[1])));
  return ([x, y]) => [((x - middle[0]) / reach) * radius, (-(y - middle[1]) / reach) * radius];
}
