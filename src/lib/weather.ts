// Live weather from Open-Meteo, for the city guessed from the visitor's IP address. Nothing here needs a key.
// The browser is never asked for a precise location, and nothing is kept once the tab closes.

export const WEATHER_SOURCE = { label: 'Open-Meteo', url: 'https://open-meteo.com/' };

export interface Source {
  label: string;
  url: string;
}

export const CAPITAL_SOURCE: Source = { label: 'GeoNames', url: 'https://www.geonames.org/' };

export interface Place {
  name: string;
  lat: number;
  lon: number;
}

export interface Weather {
  temperature: number;
  code: number;
  isDay: boolean;
  /** Knots, and degrees from true north. */
  windSpeed: number;
  windFrom: number;
  gust: number;
  pressure: number;
  /** Extras for the home page. Missing where the model has none. */
  feelsLike?: number;
  /** Percent. */
  humidity?: number;
  /** Millimetres in the last quarter of an hour. */
  rain?: number;
  /** Metres. */
  visibility?: number;
}

export const NEW_DELHI: Place = { name: 'New Delhi', lat: 28.57, lon: 77.1 };

const FRESH_MS = 10 * 60_000;
const TIMEOUT_MS = 8000;

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' });
  if (!response.ok) throw new Error(`Weather service answered ${response.status}`);
  return response.json();
}

/** Reads one location from the reply. Throws if anything is missing, so half an answer is never shown. */
export function parseWeather(reply: unknown): Weather {
  const current = (reply as { current?: Record<string, unknown> } | null)?.current;
  const read = (key: string) => {
    const value = current?.[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Weather reply has no ${key}`);
    return value;
  };
  const extra = (key: string) => {
    const value = current?.[key];
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  };
  return {
    temperature: read('temperature_2m'),
    code: read('weather_code'),
    isDay: read('is_day') === 1,
    windSpeed: read('wind_speed_10m'),
    windFrom: read('wind_direction_10m'),
    gust: read('wind_gusts_10m'),
    pressure: read('pressure_msl'),
    feelsLike: extra('apparent_temperature'),
    humidity: extra('relative_humidity_2m'),
    rain: extra('precipitation'),
    visibility: extra('visibility'),
  };
}

// Kept for ten minutes, so moving around the site doesn't keep asking
const cache = new Map<string, { at: number; reply: Promise<Weather[]> }>();

export function fetchWeather(places: Place[]): Promise<Weather[]> {
  const query = new URLSearchParams({
    latitude: places.map((p) => p.lat).join(','),
    longitude: places.map((p) => p.lon).join(','),
    current: 'temperature_2m,weather_code,is_day,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,apparent_temperature,relative_humidity_2m,precipitation,visibility',
    wind_speed_unit: 'kn',
  }).toString();
  const saved = cache.get(query);
  if (saved && Date.now() - saved.at < FRESH_MS) return saved.reply;
  const reply = getJson(`https://api.open-meteo.com/v1/forecast?${query}`).then((data) => {
    const all = (Array.isArray(data) ? data : [data]).map(parseWeather);
    if (all.length !== places.length) throw new Error('Weather reply is missing a place');
    return all;
  });
  cache.set(query, { at: Date.now(), reply });
  reply.catch(() => cache.delete(query));
  return reply;
}

/** The city in a lookup reply, or null when it only knows the country or nothing at all. */
export function parseLocation(reply: unknown): Place | null {
  const { city, latitude, longitude } = (reply ?? {}) as Record<string, unknown>;
  const [lat, lon] = [latitude, longitude].map((x) => (typeof x === 'number' || (typeof x === 'string' && x.trim()) ? Number(x) : NaN));
  if (typeof city !== 'string' || !city.trim() || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return null;
  return { name: city.trim(), lat, lon };
}

export interface VisitorPlace extends Place {
  /** Who worked it out, or null when nobody could and this is New Delhi instead. */
  source: Source | null;
  /** Set when only the country was known, so this is a city standing in for it. */
  standsFor?: { country: string; as: 'capital' | 'largest city' };
}

type CapitalRow = [name: string, lat: number, lon: number, largestInstead?: 1];

/** The capital of a country, by its two-letter code. The list is only loaded if it is needed. */
export async function capitalOf(code: unknown): Promise<(Place & { standsFor: NonNullable<VisitorPlace['standsFor']> }) | null> {
  if (typeof code !== 'string') return null;
  const rows = (await import('../data/capitals.json')).default as unknown as Record<string, CapitalRow>;
  const key = code.toUpperCase();
  if (!Object.hasOwn(rows, key)) return null;
  const [name, lat, lon, largest] = rows[key];
  const country = new Intl.DisplayNames(['en'], { type: 'region' }).of(key) ?? key;
  return { name, lat, lon, standsFor: { country, as: largest ? 'largest city' : 'capital' } };
}

/** Asked in turn until one knows the city. GeoJS often has only the country for VPNs, so there is a second. */
const LOOKUPS: (Source & { api: string })[] = [
  { label: 'GeoJS', url: 'https://www.geojs.io/', api: 'https://get.geojs.io/v1/ip/geo.json' },
  { label: 'ipwho.is', url: 'https://ipwho.is/', api: 'https://ipwho.is/' },
];

async function locate(): Promise<VisitorPlace> {
  let countryOnly: VisitorPlace | null = null;
  for (const { api, label, url } of LOOKUPS) {
    const reply = await getJson(api).catch(() => null);
    const place = parseLocation(reply);
    if (place) return { ...place, source: { label, url } };
    if (countryOnly) continue;
    const capital = await capitalOf((reply as { country_code?: unknown } | null)?.country_code).catch(() => null);
    if (capital) countryOnly = { ...capital, source: { label, url } };
  }
  if (countryOnly) return countryOnly;
  return { ...NEW_DELHI, source: null };
}

// Short enough to notice a VPN being switched, long enough that the home page and Wind Check agree
const PLACE_FRESH_MS = 60_000;
let located: { at: number; place: Promise<VisitorPlace> } | null = null;

/** Roughly where the visitor is, going by their IP address. */
export function visitorPlace(): Promise<VisitorPlace> {
  if (!located || Date.now() - located.at > PLACE_FRESH_MS) located = { at: Date.now(), place: locate() };
  return located.place;
}

/** The best match for a typed name, or null if there is no such place. */
export async function findPlace(name: string): Promise<Place | null> {
  const query = new URLSearchParams({ name, count: '1' });
  const data = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?${query}`)) as {
    results?: { name: string; country?: string; latitude: number; longitude: number }[];
  };
  const hit = data.results?.[0];
  return hit ? { name: [hit.name, hit.country].filter(Boolean).join(', '), lat: hit.latitude, lon: hit.longitude } : null;
}

/** WMO weather codes, sorted into the pictures there are for them. */
export function skyKind(code: number) {
  if (code === 0) return 'clear';
  if (code <= 2) return 'few clouds';
  if (code === 45 || code === 48) return 'fog';
  if (code < 51) return 'overcast';
  if (code <= 57) return 'drizzle';
  if (code <= 67 || (code >= 80 && code <= 82)) return 'rain';
  if (code <= 77 || code === 85 || code === 86) return 'snow';
  return 'thunder';
}

/** WMO weather codes, in words that fit mid-sentence. */
export function describeSky(code: number, isDay = true): string {
  if (code === 0) return isDay ? 'clear sky' : 'clear night';
  if (code <= 2) return 'a few clouds';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code <= 57) return 'drizzle';
  if (code <= 67) return 'rain';
  if (code <= 77) return 'snow';
  if (code <= 82) return 'showers';
  if (code <= 86) return 'snow showers';
  return 'thunderstorms';
}

export function compassPoint(degrees: number): string {
  const points = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return points[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];
}

export function describeWind(w: Weather): string {
  const knots = Math.round(w.windSpeed);
  return knots < 1 ? 'calm wind' : `wind from the ${compassPoint(w.windFrom)} at ${knots} ${knots === 1 ? 'knot' : 'knots'}`;
}
