import React, { useState } from 'react';
import { PROJECTS } from '../data/portfolio';
import { useReducedMotion } from '../lib/hooks';
import { PLANE_PATH } from './Plane';

const GREEN = '#5df08f';
const MAGENTA = '#ff7bf2';
const CYAN = '#6fdcff';

type Point = [x: number, y: number];
/** One fix for each project, first to last. */
const ROUTE: Point[] = [[300, 436], [206, 378], [296, 316], [404, 274], [318, 214], [196, 176], [292, 122]];

type Layer = 'CSTR' | 'WPT' | 'VOR.D' | 'NDB' | 'ARPT' | 'WX' | 'TRAF';
/** The buttons beside a real navigation display, and what each one adds here. */
const LAYERS: { id: Layer; shows: string }[] = [
  { id: 'CSTR', shows: 'Key figure' },
  { id: 'WPT', shows: 'Tools' },
  { id: 'VOR.D', shows: 'Languages' },
  { id: 'NDB', shows: 'Security' },
  { id: 'ARPT', shows: 'Places' },
  { id: 'WX', shows: 'Weather' },
  { id: 'TRAF', shows: 'Traffic' },
];

const BEACONS: { layer: Layer; name: string; at: Point }[] = [
  { layer: 'WPT', name: 'KAFKA', at: [442, 372] },
  { layer: 'WPT', name: 'REDIS', at: [112, 330] },
  { layer: 'WPT', name: 'DOCKR', at: [74, 420] },
  { layer: 'WPT', name: 'GRPC', at: [500, 330] },
  { layer: 'WPT', name: 'PSQL', at: [398, 470] },
  { layer: 'VOR.D', name: 'GO', at: [370, 404] },
  { layer: 'VOR.D', name: 'JAVA', at: [96, 214] },
  { layer: 'VOR.D', name: 'C++', at: [492, 224] },
  { layer: 'NDB', name: 'AES', at: [458, 172] },
  { layer: 'NDB', name: 'ZEEK', at: [104, 274] },
  { layer: 'ARPT', name: 'IIITD', at: [160, 482] },
  { layer: 'ARPT', name: 'DELHI', at: [474, 440] },
];

/** The symbols Airbus uses: a diamond, a cross, a triangle and a star. */
const SYMBOLS: Partial<Record<Layer, React.ReactNode>> = {
  WPT: <path d="M0-8L7 0 0 8-7 0Z" />,
  'VOR.D': <path d="M0-10V10M-10 0H10M6 0A6 6 0 1 1 6-.1" />,
  NDB: <path d="M0-9L9 7H-9Z" />,
  ARPT: <path d="M0-10V10M-10 0H10M-7-7L7 7M7-7L-7 7" />,
};

const TRAFFIC: { from: Point; to: Point; tag: string; seconds: number }[] = [
  { from: [40, 150], to: [560, 200], tag: '+12', seconds: 44 },
  { from: [540, 480], to: [340, 60], tag: '−08', seconds: 57 },
];

/** Labels are drawn over a dark edge, so lines and weather don't cut through them. */
const Label: React.FC<{ x: number; y: number; fill: string; size?: number; children: React.ReactNode }> = ({ x, y, fill, size = 17, children }) => (
  <text x={x} y={y} fontSize={size} fontWeight="700" fill={fill} stroke="#05070b" strokeWidth="5" paintOrder="stroke" className="font-mono">
    {children}
  </text>
);

/** A navigation display: my position at the bottom, the route ahead in green, and everything around it. */
export const FlightMap: React.FC<{ active: number; onActive: (index: number) => void }> = ({ active, onActive }) => {
  const reduced = useReducedMotion();
  const [on, setOn] = useState<Record<Layer, boolean>>({ CSTR: true, WPT: true, 'VOR.D': true, NDB: true, ARPT: true, WX: true, TRAF: true });

  return (
    <div className="flex flex-col gap-6">
      <div className="deck-screen overflow-hidden">
        <svg viewBox="0 0 600 540" className="block w-full" role="img" aria-label="Map of the seven projects as a route, with the languages, tools and places around it">
          {on.WX && (
            <g clipPath="url(#nd-arc)" opacity=".5">
              {[[470, 130, 1], [66, 366, 0.72]].map(([x, y, s]) => (
                <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
                  <path d="M-70 10C-76-30-34-44-10-40 14-66 62-44 60-14 86 8 52 44 22 36-6 56-58 48-70 10Z" fill="#1f9e4c" />
                  <path d="M-42 8C-44-16-16-26 2-20 26-34 44-12 36 6 30 28-28 34-42 8Z" fill="#d9c21c" />
                  <path d="M-16 4C-14-10 10-14 18-2 22 12-10 18-16 4Z" fill="#e0402f" />
                </g>
              ))}
            </g>
          )}
          <defs>
            <clipPath id="nd-arc">
              <path d="M300 500L-46 300A400 400 0 0 1 646 300Z" />
              <rect y="300" width="600" height="240" />
            </clipPath>
          </defs>

          <g fill="none" stroke="#fff" strokeWidth="2">
            <path d="M17 217A400 400 0 0 1 583 217" />
            <path d="M127 400A200 200 0 0 1 473 400" strokeDasharray="8 10" opacity=".55" />
            <path d="M213 450A100 100 0 0 1 387 450" strokeDasharray="8 10" opacity=".35" />
            {Array.from({ length: 19 }, (_, i) => i * 5 - 45).map((deg) => (
              <path key={deg} d={`M300 100v${deg % 10 === 0 ? -13 : -7}`} transform={`rotate(${deg} 300 500)`} />
            ))}
          </g>
          {[-40, -20, 0, 20, 40].map((deg) => (
            <text key={deg} x="300" y="80" textAnchor="middle" fontSize="16" fill="#fff" transform={`rotate(${deg} 300 500)`} className="font-mono">
              {String((270 + deg) / 10).padStart(2, '0')}
            </text>
          ))}
          <path d="M300 104l-8-16h16Z" fill="#ffd640" />
          <text x="134" y="394" textAnchor="end" fontSize="14" fill={CYAN} className="font-mono">
            20
          </text>

          <Label x={14} y={28} fill="#fff" size={15}>
            GS <tspan fill={GREEN}>280</tspan> TAS <tspan fill={GREEN}>286</tspan>
          </Label>
          <text x="586" y="28" textAnchor="end" fontSize="15" fontWeight="700" fill="#fff" className="font-mono">
            {PROJECTS[active].name.toUpperCase()}
          </text>
          <text x="586" y="48" textAnchor="end" fontSize="14" fill={GREEN} className="font-mono">
            {active + 1} of {PROJECTS.length}
          </text>

          {BEACONS.filter((b) => on[b.layer]).map(({ layer, name, at: [x, y] }) => (
            <g key={name} transform={`translate(${x} ${y})`}>
              <g fill="none" stroke={MAGENTA} strokeWidth="2.2">
                {SYMBOLS[layer]}
              </g>
              <Label x={14} y={5} fill={MAGENTA} size={14}>
                {name}
              </Label>
            </g>
          ))}

          <polyline points={`300,500 ${ROUTE.map((f) => f.join()).join(' ')}`} fill="none" stroke={GREEN} strokeWidth="3.5" />
          {PROJECTS.map((p, i) => {
            const [x, y] = ROUTE[i];
            const lit = i === active;
            return (
              <g key={p.id} transform={`translate(${x} ${y})`} onPointerEnter={() => onActive(i)}>
                <rect x="-20" y="-20" width="150" height="44" fill="transparent" />
                {on.CSTR && <circle r="16" fill="none" stroke={MAGENTA} strokeWidth="2" />}
                <path d="M0-10L10 0 0 10-10 0Z" fill={lit ? '#fff' : '#05070b'} stroke={lit ? '#fff' : GREEN} strokeWidth="3" />
                <Label x={22} y={4} fill={lit ? '#fff' : GREEN}>
                  {p.name.toUpperCase()}
                </Label>
                {on.CSTR && (
                  <Label x={22} y={20} fill={MAGENTA} size={13}>
                    {p.metrics[0].value}
                  </Label>
                )}
              </g>
            );
          })}

          {on.TRAF &&
            TRAFFIC.map(({ from, to, tag, seconds }) => (
              <g key={tag} transform={reduced ? `translate(${(from[0] + to[0]) / 2} ${(from[1] + to[1]) / 2})` : undefined}>
                <path d="M0-9L8 0 0 9-8 0Z" fill="none" stroke={CYAN} strokeWidth="2.2" />
                <text x="-14" y="-13" fontSize="13" fill={CYAN} className="font-mono">
                  {tag}
                </text>
                {!reduced && <animateMotion dur={`${seconds}s`} begin={`-${seconds / 3}s`} repeatCount="indefinite" path={`M${from.join(' ')}L${to.join(' ')}`} />}
              </g>
            ))}

          <path d={PLANE_PATH} transform="translate(300 500) rotate(-90) scale(1.8)" fill="#ffd640" />
        </svg>
      </div>
      <div role="group" aria-label="Show on the map" className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {LAYERS.map(({ id, shows }) => (
          <button key={id} type="button" aria-pressed={on[id]} onClick={() => setOn((all) => ({ ...all, [id]: !all[id] }))} className="korry min-w-0! px-1!">
            <span className="korry-light" />
            <span>
              {id}
              <span className="mt-0.5 block text-xs font-normal text-white/80">{shows}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
