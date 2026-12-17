// The visitor's connection, as far as a web page can see it: who their IP address belongs to, which edge server
// answered, and how long the round trip takes. Nothing here needs a key, and nothing is stored.

import edges from '../data/edges.json';
import type { Place, Source } from './weather';

const TIMEOUT_MS = 8000;

/** What a lookup service knows about one IP address. Any field it doesn't know is missing. */
export interface IpInfo {
  ip: string;
  city?: string;
  region?: string;
  country?: string;
  countryCode?: string;
  lat?: number;
  lon?: number;
  /** Autonomous system number: the network that announces this address to the rest of the internet. */
  asn?: number;
  org?: string;
  timezone?: string;
  source: Source;
}

const GEOJS: Source = { label: 'GeoJS', url: 'https://www.geojs.io/' };
const IPWHO: Source = { label: 'ipwho.is', url: 'https://ipwho.is/' };

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const number = (v: unknown) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

/** Reads a GeoJS reply. Null when it has no address in it. */
export function parseGeoJs(reply: unknown): IpInfo | null {
  const r = (reply ?? {}) as Record<string, unknown>;
  const ip = text(r.ip);
  if (!ip) return null;
  return {
    ip,
    city: text(r.city),
    region: text(r.region),
    country: text(r.country),
    countryCode: text(r.country_code),
    lat: number(r.latitude),
    lon: number(r.longitude),
    asn: number(r.asn),
    org: text(r.organization_name) ?? text(r.organization)?.replace(/^AS\d+\s+/, ''),
    timezone: text(r.timezone),
    source: GEOJS,
  };
}

/** Reads an ipwho.is reply. Null when it says the lookup failed. */
export function parseIpWho(reply: unknown): IpInfo | null {
  const r = (reply ?? {}) as Record<string, unknown>;
  const ip = text(r.ip);
  if (!ip || r.success === false) return null;
  const connection = (r.connection ?? {}) as Record<string, unknown>;
  const timezone = (r.timezone ?? {}) as Record<string, unknown>;
  return {
    ip,
    city: text(r.city),
    region: text(r.region),
    country: text(r.country),
    countryCode: text(r.country_code),
    lat: number(r.latitude),
    lon: number(r.longitude),
    asn: number(connection.asn),
    org: text(connection.isp) ?? text(connection.org),
    timezone: text(timezone.id),
    source: IPWHO,
  };
}

const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

/** A plausible IPv4 or IPv6 address. Only these are ever put in a lookup's address. */
export function isIpAddress(value: string): boolean {
  if (IPV4.test(value)) return true;
  if (value.length > 45 || !value.includes(':')) return false;
  // An IPv6 address may end in IPv4, as in ::ffff:192.0.2.1. That's two groups' worth.
  const cut = value.lastIndexOf(':') + 1;
  const tail = value.slice(cut);
  if (tail.includes('.') && !IPV4.test(tail)) return false;
  const halves = (tail.includes('.') ? `${value.slice(0, cut)}0:0` : value).split('::');
  if (halves.length > 2) return false;
  const groups = halves.flatMap((h) => (h ? h.split(':') : []));
  if (!groups.every((g) => /^[0-9a-f]{1,4}$/i.test(g))) return false;
  return halves.length === 2 ? groups.length < 8 : groups.length === 8;
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' });
  if (!response.ok) throw new Error(`${new URL(url).host} answered ${response.status}`);
  return response.json();
}

/** Who an address belongs to: the visitor's own when none is given. GeoJS first, then ipwho.is. */
export async function lookupIp(ip?: string): Promise<IpInfo> {
  if (ip !== undefined && !isIpAddress(ip)) throw new Error(`"${ip}" isn’t an IP address`);
  const path = ip ? encodeURIComponent(ip) : '';
  const tries: [string, (r: unknown) => IpInfo | null][] = [
    [ip ? `https://get.geojs.io/v1/ip/geo/${path}.json` : 'https://get.geojs.io/v1/ip/geo.json', parseGeoJs],
    [`https://ipwho.is/${path}`, parseIpWho],
  ];
  for (const [url, parse] of tries) {
    const info = parse(await getJson(url).catch(() => null));
    if (info) return info;
  }
  throw new Error('No lookup service answered');
}

// Kept for a minute, like the weather's guess at the city, so the home page and the terminal agree
const OWN_FRESH_MS = 60_000;
let own: { at: number; info: Promise<IpInfo> } | null = null;

/** The visitor's own address and network. */
export function ownConnection(): Promise<IpInfo> {
  if (!own || Date.now() - own.at > OWN_FRESH_MS) {
    const info = lookupIp();
    own = { at: Date.now(), info };
    info.catch(() => (own = null));
  }
  return own.info;
}

/** "Mumbai, Maharashtra, India", leaving out whatever isn't known and anything said twice. */
export const describePlace = (info: Pick<IpInfo, 'city' | 'region' | 'country'>) =>
  [...new Set([info.city, info.region, info.country].filter(Boolean))].join(', ');

// Edge servers

export const EDGE_SOURCE: Source = { label: 'Fastly', url: 'https://www.fastly.com/documentation/guides/concepts/pop/' };

export interface Edge extends Place {
  code: string;
}

type EdgeRow = [city: string, lat: number, lon: number];

/** The edge's code in an X-Served-By header, such as DEL in "cache-del-vibw2260027-DEL". With shielding the header lists two, and the last one is nearest the visitor. */
export function edgeCode(servedBy: string | null): string | null {
  const last = servedBy?.split(',').at(-1)?.trim() ?? '';
  return /-([A-Z0-9]{3,4})$/i.exec(last)?.[1].toUpperCase() ?? null;
}

/** Milliseconds the edge itself spent on a reply, from X-Timer's "VE" part. Zero if it doesn't say. */
export function edgeMillis(timer: string | null): number {
  const ve = /(?:^|,)VE(\d+)/.exec(timer ?? '')?.[1];
  return ve ? Number(ve) : 0;
}

const EDGES = edges as unknown as Record<string, EdgeRow>;

/** Where an edge is. Null for a code Fastly's list doesn't have yet. */
export function findEdge(code: string): Edge | null {
  if (!Object.hasOwn(EDGES, code)) return null;
  const [name, lat, lon] = EDGES[code];
  return { code, name, lat, lon };
}

export interface EdgeTrip {
  code: string;
  /** Round trips in milliseconds, with the edge's own work taken out. */
  samples: number[];
  /** True when the edge had the file. False means it fetched it from GitHub first. */
  hit: boolean;
}

/** A small file that every page already has. The edge keeps it, so asking for it measures the trip there and back. */
const PROBE = '/assets/favicon.svg';

/** Asks the edge for a file a few times in a row. Null when no edge answered, as on a local server. */
export async function measureEdge(rounds = 5): Promise<EdgeTrip | null> {
  const url = new URL(PROBE, window.location.origin).href;
  const samples: number[] = [];
  let code: string | null = null;
  let hit = true;
  for (let i = 0; i < rounds; i++) {
    const started = performance.now();
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
    await response.arrayBuffer();
    const ended = performance.now();
    code = edgeCode(response.headers.get('x-served-by')) ?? code;
    if (!code) return null;
    if (/MISS/i.test(response.headers.get('x-cache') ?? '')) hit = false;
    // The browser's own timing leaves out queueing and reading the body, so it's closer to the network's
    const timing = performance.getEntriesByName(url).filter((e) => e.startTime >= started - 1).at(-1) as PerformanceResourceTiming | undefined;
    const wire = timing && timing.responseStart > 0 && timing.requestStart > 0 ? timing.responseStart - timing.requestStart : ended - started;
    samples.push(Math.max(0, wire - edgeMillis(response.headers.get('x-timer'))));
  }
  return code ? { code, samples, hit } : null;
}

// Distances

const rad = (d: number) => (d * Math.PI) / 180;

/** Distance over the ground in kilometres. */
export function greatCircleKm(a: Pick<Place, 'lat' | 'lon'>, b: Pick<Place, 'lat' | 'lon'>): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Light in glass goes about two thirds as fast as in a vacuum: 200 km every millisecond. */
export const FIBRE_KM_PER_MS = 200;

/** The quickest a round trip could ever be, through a fibre laid in a straight line there and back. */
export const fibreRoundTripMs = (km: number) => (2 * km) / FIBRE_KM_PER_MS;

/** Points along the shortest path over the globe, for drawing it. */
export function greatCirclePoints(a: Pick<Place, 'lat' | 'lon'>, b: Pick<Place, 'lat' | 'lon'>, steps = 48): [lon: number, lat: number][] {
  const toVector = (p: Pick<Place, 'lat' | 'lon'>) => [Math.cos(rad(p.lat)) * Math.cos(rad(p.lon)), Math.cos(rad(p.lat)) * Math.sin(rad(p.lon)), Math.sin(rad(p.lat))];
  const [va, vb] = [toVector(a), toVector(b)];
  const angle = Math.acos(Math.min(1, Math.max(-1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])));
  if (angle < 1e-9) return [[a.lon, a.lat], [b.lon, b.lat]];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const [wa, wb] = [Math.sin((1 - t) * angle) / Math.sin(angle), Math.sin(t * angle) / Math.sin(angle)];
    const [x, y, z] = va.map((v, k) => wa * v + wb * vb[k]);
    return [(Math.atan2(y, x) * 180) / Math.PI, (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI];
  });
}

export const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
