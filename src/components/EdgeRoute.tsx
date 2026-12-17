import React, { useEffect, useId, useRef, useState } from 'react';
import { Terminal } from 'lucide-react';
import edges from '../data/edges.json';
import { useReducedMotion, useSeen } from '../lib/hooks';
import {
  Edge, EDGE_SOURCE, EdgeTrip, fibreRoundTripMs, findEdge, greatCircleKm, greatCirclePoints, IpInfo, measureEdge, median, ownConnection,
} from '../lib/network';
import { Source, VisitorPlace, visitorPlace } from '../lib/weather';
import { PLANE_PATH } from './Plane';

const MAP_SOURCE: Source = { label: 'Natural Earth', url: 'https://www.naturalearthdata.com/' };

const W = 600;
const H = 300;

/** Fastly's other edges, drawn as small dots. */
const EDGE_DOTS: [lon: number, lat: number][] = Object.values(edges).map(([, lat, lon]) => [lon as number, lat as number]);

/** Country outlines: flat lists of longitude, latitude pairs, in tenths of a degree. Loaded with the measurement, not with the page. */
type World = number[][];
const loadWorld = () => import('../data/world.json').then((m) => m.default as unknown as World);

interface Route {
  trip: EdgeTrip;
  edge: Edge | null;
  from: VisitorPlace | null;
  network: IpInfo | null;
  world: World | null;
}

const ms = (n: number) => (n < 1 ? `${n.toFixed(1)} ms` : `${Math.round(n)} ms`);
const km = (n: number) => `${Math.round(n).toLocaleString('en')} km`;

/** A chart of the region the route crosses, north up. Longitudes are kept on the same side of the date line as the visitor. */
const Chart: React.FC<{ from: VisitorPlace; edge: Edge; world: World | null }> = ({ from, edge, world }) => {
  const id = useId().replace(/:/g, '');
  const still = useReducedMotion();
  const near = (lon: number) => lon + 360 * Math.round((from.lon - lon) / 360);
  const squeeze = Math.cos((((from.lat + edge.lat) / 2) * Math.PI) / 180);
  const project = (lon: number, lat: number): [number, number] => [near(lon) * squeeze, -lat];
  const [a, b] = [project(from.lon, from.lat), project(edge.lon, edge.lat)];
  const span = Math.max(Math.abs(a[0] - b[0]) * 1.7, Math.abs(a[1] - b[1]) * 1.7 * (W / H), 40);
  const [cx, cy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const scale = W / span;
  const toChart = ([x, y]: [number, number]): [number, number] => [(x - cx) * scale + W / 2, (y - cy) * scale + H / 2];
  const at = (lon: number, lat: number) => toChart(project(lon, lat));

  const route = greatCirclePoints(from, edge).map(([lon, lat]) => at(lon, lat));
  const d = route.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const [p, q] = [at(from.lon, from.lat), at(edge.lon, edge.lat)];
  const close = Math.hypot(p[0] - q[0], p[1] - q[1]) < 40;
  const step = span > 60 ? 10 : 5;
  const lines = (low: number, high: number) => Array.from({ length: Math.floor((high - low) / step) + 1 }, (_, i) => Math.ceil(low / step) * step + i * step);
  const [west, east] = [(cx - span / 2) / squeeze, (cx + span / 2) / squeeze];
  const [north, south] = [-(cy - span / 4), -(cy + span / 4)];

  // Each outline is moved whole to the visitor's side of the date line, and left out if it's off the chart
  const land = (world ?? []).flatMap((ring) => {
    let sum = 0;
    for (let i = 0; i < ring.length; i += 2) sum += ring[i];
    const shift = 360 * Math.round((from.lon - sum / (ring.length / 2) / 10) / 360);
    const points: string[] = [];
    let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < ring.length; i += 2) {
      const [x, y] = toChart([(ring[i] / 10 + shift) * squeeze, -ring[i + 1] / 10]);
      [minX, maxX, minY, maxY] = [Math.min(minX, x), Math.max(maxX, x), Math.min(minY, y), Math.max(maxY, y)];
      points.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return maxX < 0 || minX > W || maxY < 0 || minY > H ? [] : [`M${points.join('L')}Z`];
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`Chart of the route from ${from.name} to the ${edge.name} edge server`}>
      <g stroke="var(--grid)" strokeWidth="1">
        {lines(west, east).map((lon) => (
          <path key={`m${lon}`} d={`M${at(lon, 0)[0].toFixed(1)} 0V${H}`} />
        ))}
        {lines(south, north).map((lat) => (
          <path key={`p${lat}`} d={`M0 ${at(from.lon, lat)[1].toFixed(1)}H${W}`} />
        ))}
      </g>
      <path
        d={land.join('')}
        fill="color-mix(in oklab, var(--text-secondary) 16%, transparent)"
        stroke="color-mix(in oklab, var(--text-secondary) 45%, transparent)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <g fill="var(--line)" opacity="0.55">
        {EDGE_DOTS.map(([lon, lat], i) => {
          const [x, y] = at(lon, lat);
          return x > -5 && x < W + 5 && y > -5 && y < H + 5 ? <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="2.5" /> : null;
        })}
      </g>
      <path id={`${id}-route`} d={d} pathLength={1} fill="none" stroke="var(--line)" strokeWidth="4" strokeLinecap="round" className="map-track" />
      <path d={d} fill="none" stroke="var(--bg-base)" strokeWidth="1.2" strokeDasharray="4 6" className="map-late" />
      <circle cx={q[0]} cy={q[1]} r="9" fill="var(--line)" stroke="var(--bg-base)" strokeWidth="3" />
      <circle cx={p[0]} cy={p[1]} r="8" fill="var(--bg-surface)" stroke="var(--line)" strokeWidth="4" />
      {!close && (
        <g fill="var(--text-primary)" stroke="var(--bg-base)" strokeWidth="1.2" className="map-late">
          {still ? (
            <path d={PLANE_PATH} transform={`translate(${q[0] + (p[0] - q[0]) * 0.18} ${q[1] + (p[1] - q[1]) * 0.18}) rotate(${(Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI})`} />
          ) : (
            <path d={PLANE_PATH}>
              <animateMotion dur="3.5s" repeatCount="indefinite" rotate="auto" keyPoints="0;1" keyTimes="0;1" calcMode="linear">
                <mpath href={`#${id}-route`} />
              </animateMotion>
            </path>
          )}
        </g>
      )}
      <g fontSize="15" fontWeight="800" paintOrder="stroke" stroke="var(--bg-base)" strokeWidth="5" strokeLinejoin="round" fill="var(--text-primary)">
        {close ? (
          <text x={q[0]} y={q[1] - 20} textAnchor="middle">
            {from.name}, edge {edge.code}
          </text>
        ) : (
          <>
            <text x={p[0]} y={p[1] + (p[1] > q[1] ? 30 : -18)} textAnchor="middle">
              {from.name}
            </text>
            <text x={q[0]} y={q[1] + (p[1] > q[1] ? -18 : 32)} textAnchor="middle">
              {edge.code} {edge.name}
            </text>
          </>
        )}
      </g>
    </svg>
  );
};

const Credit: React.FC<{ source: Source }> = ({ source }) => (
  <a href={source.url} target="_blank" rel="noreferrer" className="underline hover:text-primary">
    {source.label}
  </a>
);

/** Where this page came from: the edge server that sent it, how far away that is, and how long a round trip takes. */
export const EdgeRoute: React.FC<{ onOpenTerminal: (cmd?: string) => void }> = ({ onOpenTerminal }) => {
  const box = useRef<HTMLDivElement>(null);
  const seen = useSeen(box);
  const [route, setRoute] = useState<Route | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!seen) return;
    let cancelled = false;
    (async () => {
      // A local server has no edge, so during development the trip is timed but the edge is made up
      const trip = (await measureEdge().catch(() => null)) ?? (import.meta.env.DEV ? { code: 'DEL', samples: [9, 7, 8, 8, 10], hit: true } : null);
      if (!trip) throw new Error('No edge answered');
      const edge = findEdge(trip.code);
      const [from, network, world] = await Promise.all([
        visitorPlace().then((p) => (p.source ? p : null)).catch(() => null),
        ownConnection().catch(() => null),
        loadWorld().catch(() => null),
      ]);
      if (!cancelled) setRoute({ trip, edge, from, network, world });
    })().catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [seen]);

  if (failed) return null;

  const { trip, edge, from, network, world } = route ?? {};
  const distance = edge && from ? greatCircleKm(from, edge) : null;
  const rtt = trip ? median(trip.samples) : 0;
  const fibre = distance === null ? null : fibreRoundTripMs(distance);

  return (
    <section ref={box} className="mt-16 min-h-96" aria-busy={!route}>
      <h2 className="text-3xl">How this page reached you</h2>
      <p className="mt-1 text-secondary">It didn’t come from GitHub itself, but from the copy kept on the nearest edge server.</p>
      {route && trip && (
        <div className="line-home tint animate-pop-in mt-5 grid gap-6 rounded-[2rem] p-5 sm:p-7 lg:grid-cols-[3fr_2fr] lg:items-center">
          <div className="overflow-hidden rounded-2xl border border-subtle">
            {edge && from ? (
              <Chart from={from} edge={edge} world={world ?? null} />
            ) : (
              <p className="flex aspect-2/1 items-center justify-center p-6 text-center font-bold text-balance text-secondary">
                {edge ? 'Your city couldn’t be told from your IP, so there’s no route to draw.' : `Edge ${trip.code} isn’t on Fastly’s list yet.`}
              </p>
            )}
          </div>
          <div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5">
              <dt className="text-sm font-bold text-secondary">From</dt>
              <dd className="font-bold">
                {from?.name ?? 'You'}
                {network?.org && (
                  <span className="block text-sm font-normal text-secondary">
                    {network.asn ? `AS${network.asn} ` : ''}
                    {network.org}
                  </span>
                )}
              </dd>
              <dt className="text-sm font-bold text-secondary">To</dt>
              <dd className="font-bold">
                Edge <span className="font-mono accent-text">{trip.code}</span>
                {edge && `, ${edge.name}`}
              </dd>
              {distance !== null && (
                <>
                  <dt className="text-sm font-bold text-secondary">Distance</dt>
                  <dd className="font-bold">{km(distance)}</dd>
                </>
              )}
              <dt className="text-sm font-bold text-secondary">Round trip</dt>
              <dd>
                <span className="text-3xl font-black tracking-tight">{ms(rtt)}</span>
                <span className="block text-sm text-secondary">
                  middle of {trip.samples.length}, from {ms(Math.min(...trip.samples))} to {ms(Math.max(...trip.samples))}
                </span>
              </dd>
            </dl>
            {fibre !== null && (
              <p className="mt-4 text-sm leading-relaxed">
                Light in a straight fibre could go there and back in {ms(fibre)}.
                {rtt < fibre
                  ? ' That’s faster than light, so the city guessed from your IP must be some way off.'
                  : rtt > fibre * 3
                    ? ' The rest is the path cables really take, routers on the way, and your own last mile.'
                    : ' Your connection is close to as fast as physics allows.'}
              </p>
            )}
            <p className="mt-3 text-sm text-secondary">
              Small dots are Fastly’s other edges. Edge locations from <Credit source={EDGE_SOURCE} />, map from <Credit source={MAP_SOURCE} />
              {network && (
                <>
                  , network from <Credit source={network.source} />
                </>
              )}
              . Timed now, in your browser.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {['ping', 'traceroute', 'ip'].map((cmd) => (
                <button key={cmd} type="button" onClick={() => onOpenTerminal(cmd)} className="chip font-mono">
                  <Terminal className="mr-2 h-3.5 w-3.5 accent-text" />
                  {cmd}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
