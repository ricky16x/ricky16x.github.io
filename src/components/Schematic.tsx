import React, { createContext, useContext, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion, useRest, useSeen } from '../lib/hooks';
import { pacedPoints } from '../lib/motionPath';

// One chart per project: a ring is where a request enters, triangles are the stops, and a dot follows the route.
// The lines draw first, then the names appear.
//
// A chart is a stack: the lines, what moves behind the stops, the stops and names, then what moves in front.
// The moving parts are plain elements between two still drawings, so the drawings are never painted again.

type Layer = { part: 'lines' | 'stops'; behind: HTMLElement | null; front: HTMLElement | null };
const LayerContext = createContext<Layer>({ part: 'lines', behind: null, front: null });

const INK = 'var(--text-primary)';
const SOFT = 'var(--text-secondary)';
const PAPER = 'var(--bg-surface)';

/** What is there from the start, under everything else. */
const Early: React.FC<{ children: React.ReactNode }> = ({ children }) => (useContext(LayerContext).part === 'lines' ? children : null);

const Track: React.FC<{ d: string }> = ({ d }) => (
  <Early>
    <path d={d} pathLength={1} className="map-track" fill="none" stroke="var(--line)" strokeWidth="6" strokeLinejoin="round" />
  </Early>
);

const Dashes: React.FC<{ d: string }> = ({ d }) => (
  <path d={d} fill="none" stroke={SOFT} strokeWidth="2.5" strokeDasharray="3 8" strokeLinecap="round" />
);

/** Everything that waits for the lines to finish. */
const Late: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  useContext(LayerContext).part === 'stops' ? <g className="map-late">{children}</g> : null;

/** A place in the drawing, for an element laid over it. --u is one unit of the drawing. */
const place = (x: number, y: number) => `translate(calc(${+(x - 10).toFixed(2)} * var(--u)), calc(${+(y - 10).toFixed(2)} * var(--u)))`;

/** Follows a path at a steady speed, for ever. It is a transform, which the browser can run without painting. */
const Moving: React.FC<{ path: string; seconds: number; begin?: number; front?: boolean; className: string; children?: React.ReactNode }> = ({
  path,
  seconds,
  begin = 0,
  front,
  className,
  children,
}) => {
  const layer = useContext(LayerContext);
  const name = `route-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const frames = useMemo(
    () => pacedPoints(path).map(({ at, point }) => `${+(at * 100).toFixed(3)}% { transform: ${place(...point)}; }`).join(' '),
    [path]
  );
  const host = front ? layer.front : layer.behind;
  if (!host) return null;
  return createPortal(
    <span className={className} style={{ animation: `${name} ${seconds}s linear ${begin}s infinite` }}>
      <style>{`@keyframes ${name} { ${frames} }`}</style>
      {children}
    </span>,
    host
  );
};

const Traveller: React.FC<{ path: string; seconds: number; begin?: number; front?: boolean }> = (props) =>
  useReducedMotion() ? null : <Moving {...props} className="map-dot" />;

const Label: React.FC<{ x: number; y: number; text: string; note?: string; anchor?: 'start' | 'middle' | 'end' }> = ({
  x,
  y,
  text,
  note,
  anchor = 'middle',
}) => (
  <g textAnchor={anchor} stroke={PAPER} strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">
    <text x={x} y={y} fill={INK} fontSize="17" fontWeight="800" letterSpacing="-0.2">
      {text}
    </text>
    {note && (
      // Too small to read on a phone, where the steps below say the same
      <text x={x} y={y + 18} className="hidden sm:block" fill={SOFT} fontSize="13.5" fontWeight="500">
        {note}
      </text>
    )}
  </g>
);

const Origin: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <circle cx={x} cy={y} r="10" fill={PAPER} stroke="var(--line)" strokeWidth="5.5" />
);

const Fix: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <path d="M0-10L9 6.5H-9Z" transform={`translate(${x} ${y})`} fill={PAPER} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
);

const Tickr: React.FC = () => {
  const home = 'M400 110H432L446 124V216L432 230H40';
  return (
    <>
      <Track d={`M40 110H400${home.slice(8)}`} />
      <Track d="M190 110L240 60H350L400 110" />
      <Track d="M190 110L240 160H350L400 110" />
      <Late>
        <Traveller path={`M40 110H190L240 60H350L400 110${home.slice(8)}`} seconds={9} />
        <Traveller path={`M40 110H400${home.slice(8)}`} seconds={9} begin={-3} />
        <Traveller path={`M40 110H190L240 160H350L400 110${home.slice(8)}`} seconds={9} begin={-6} />
        <Origin x={40} y={110} />
        <Fix x={124} y={110} />
        {[60, 110, 160].map((y) => (
          <Fix key={y} x={295} y={y} />
        ))}
        <Fix x={372} y={230} />
        <Fix x={222} y={230} />
        <Origin x={40} y={230} />
        <Label x={28} y={84} text="Order" anchor="start" />
        <Label x={124} y={142} text="Reserve funds" note="sorted row locks" />
        <Label x={295} y={34} text="One worker per instrument" />
        <Label x={372} y={262} text="Command log" note="replayed after a crash" />
        <Label x={222} y={262} text="Kafka" note="via an outbox" />
        <Label x={28} y={262} text="Ledger" note="double entry" anchor="start" />
      </Late>
    </>
  );
};

const Deferra: React.FC = () => {
  const route = 'M40 70H350L390 110V190L354 226H40';
  return (
    <>
      <Track d={route} />
      <Late>
        <Dashes d="M362 70H438" />
        <Traveller path={route} seconds={9} />
        <Traveller path={route} seconds={9} begin={-4.5} />
        <Origin x={40} y={70} />
        <Fix x={158} y={70} />
        <Fix x={296} y={70} />
        <circle cx="446" cy="70" r="7" fill={PAPER} stroke={SOFT} strokeWidth="3" />
        <Fix x={310} y={226} />
        <Fix x={178} y={226} />
        <Origin x={40} y={226} />
        {/* The two sides of every posting are always the same size */}
        <g>
          <rect x="246" y="150" width="60" height="12" rx="3" fill="var(--line)" />
          <rect x="314" y="150" width="60" height="12" rx="3" fill="none" stroke="var(--line)" strokeWidth="2.5" />
          <path d="M310 168V206" stroke={SOFT} strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />
          <text x="236" y="161" textAnchor="end" fill={SOFT} fontSize="15" fontWeight="500">
            debits = credits
          </text>
        </g>
        <Label x={28} y={44} text="Shop" anchor="start" />
        <Label x={158} y={102} text="Checkout" note="signed, no replays" />
        <Label x={296} y={102} text="Scorecard" note="15 rules" />
        <Label x={456} y={44} text="Declined" anchor="end" />
        <Label x={310} y={258} text="Ledger" note="can’t pay out twice" />
        <Label x={178} y={258} text="Outbox" note="same transaction" />
        <Label x={28} y={258} text="Kafka" note="loan events" anchor="start" />
      </Late>
    </>
  );
};

/** The sixteen shards, lighting up as they are used. */
const Shards: React.FC = () => {
  const { front } = useContext(LayerContext);
  return (
    front &&
    createPortal(
      Array.from({ length: 16 }, (_, i) => (
        <span key={i} className="map-shard" style={{ transform: place(212 + (i % 4) * 32, 89 + Math.floor(i / 4) * 32) }}>
          <span className="shard" style={{ animationDelay: `${-((i * 7) % 16) * 0.45}s` }} />
        </span>
      )),
      front
    )
  );
};

const Verdis: React.FC = () => {
  const ins = ['M40 60H48L138 150H206', 'M40 150H206', 'M40 240H48L138 150H206'];
  const outs = ['M340 150H348L376 122V88L404 60H440', 'M340 150H440', 'M340 150H348L376 178V212L404 240H440'];
  return (
    <>
      {[...ins, ...outs].map((d) => (
        <Track key={d} d={d} />
      ))}
      <Late>
        {ins.map((d, i) => (
          <Traveller key={d} path={d} seconds={3.6} begin={-i * 1.2} />
        ))}
        {outs.map((d, i) => (
          <Traveller key={d} path={d} seconds={3.6} begin={-i * 1.2 - 0.6} />
        ))}
        <rect x="204" y="81" width="138" height="138" rx="12" fill={PAPER} stroke={INK} strokeWidth="2.6" />
        <Shards />
        {[60, 150, 240].map((y) => (
          <React.Fragment key={y}>
            <Origin x={40} y={y} />
            <Fix x={440} y={y} />
          </React.Fragment>
        ))}
        <Fix x={138} y={150} />
        <Label x={28} y={34} text="Clients" anchor="start" />
        <Label x={152} y={126} text="RESP" />
        <Label x={273} y={248} text="16 shards" note="a lock for each" />
        <Label x={456} y={34} text="Append-only log" anchor="end" />
        <Label x={456} y={130} text="Snapshot" anchor="end" />
        <Label x={456} y={272} text="Replica" anchor="end" />
      </Late>
    </>
  );
};

const CipherChat: React.FC = () => {
  const ins = 'M40 110H262';
  const outs = ['M382 110H392L416 86V60H440', 'M382 110H440', 'M382 110H392L416 134V160H440'];
  return (
    <>
      <Track d={ins} />
      {outs.map((d) => (
        <Track key={d} d={d} />
      ))}
      <Late>
        <Traveller path={ins} seconds={3} />
        {outs.map((d) => (
          <Traveller key={d} path={d} seconds={3} begin={-1.5} />
        ))}
        {/* The server, with a key for each room */}
        <rect x="260" y="50" width="122" height="120" rx="12" fill={PAPER} stroke={INK} strokeWidth="2.6" />
        {[62, 98, 134].map((y, i) => (
          <g key={y}>
            <rect x="271" y={y} width="100" height="26" rx="6" fill="var(--line)" opacity={i === 1 ? 0.75 : 0.28} />
            <g transform={`translate(284 ${y + 13})`} fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round">
              <circle r="4.5" />
              <path d="M4.5 0H17M13 0V4.5" />
            </g>
          </g>
        ))}
        <Origin x={40} y={110} />
        <Fix x={112} y={110} />
        <Fix x={200} y={110} />
        {[60, 110, 160].map((y) => (
          <Origin key={y} x={440} y={y} />
        ))}
        {/* One message on the wire */}
        <path d="M200 124V216" stroke={SOFT} strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />
        <g stroke="var(--line)" strokeWidth="2.5">
          <rect x="30" y="220" width="64" height="30" rx="5" fill="none" />
          <rect x="100" y="220" width="78" height="30" rx="5" fill="none" />
          <rect x="184" y="220" width="266" height="30" rx="5" fill="var(--line)" fillOpacity="0.28" />
        </g>
        <g textAnchor="middle" fill={INK} fontSize="15" fontWeight="700">
          <text x="62" y="240">kind</text>
          <text x="139" y="240">length</text>
          <text x="317" y="240">encrypted message</text>
        </g>
        <Label x={28} y={84} text="You" anchor="start" />
        <Label x={112} y={84} text="X25519" />
        <Label x={196} y={84} text="HKDF" />
        <Label x={321} y={34} text="A key per room" />
        <Label x={456} y={34} text="Room" anchor="end" />
      </Late>
    </>
  );
};

const FourBySix: React.FC = () => {
  const top = 'M40 92H350';
  const worker = 'M156 92L206 152H262L312 92';
  const out = 'M406 134V212L392 226H40';
  return (
    <>
      <Track d={top} />
      <Track d={worker} />
      <Track d={out} />
      <Late>
        <Traveller path={`${top}H406V212L392 226H40`} seconds={9} />
        <Traveller path="M40 92H156L206 152H262L312 92H406V212L392 226H40" seconds={9} begin={-4.5} />
        {/* A wide photo, and the 4:6 piece that is kept */}
        <rect x="350" y="50" width="112" height="84" rx="4" fill={PAPER} stroke={SOFT} strokeWidth="2.2" strokeDasharray="5 5" />
        <rect x="378" y="50" width="56" height="84" rx="3" fill="var(--line)" fillOpacity="0.3" stroke={INK} strokeWidth="2.6" />
        <circle cx="419" cy="68" r="6" fill="var(--l-yellow)" />
        <path d="M380 132V112L396 92L410 109L418 101L432 116V132Z" fill="var(--line)" />
        <Origin x={40} y={92} />
        <Fix x={108} y={92} />
        <Fix x={234} y={92} />
        <Fix x={234} y={152} />
        <Fix x={292} y={226} />
        <Origin x={40} y={226} />
        <Label x={28} y={66} text="Photo" anchor="start" />
        <Label x={108} y={124} text="First bytes" />
        <Label x={234} y={66} text="Browser decoder" />
        <Label x={234} y={184} text="HEIC worker" />
        <Label x={406} y={36} text="4:6" />
        <Label x={292} y={258} text="Compress" note="pixels go last" />
        <Label x={28} y={258} text="Under 2 MB" note="never uploaded" anchor="start" />
      </Late>
    </>
  );
};

const PeskyBirds: React.FC = () => {
  const flight = 'M78 168C150 40 270 20 356 176';
  const block = (x: number, y: number, w: number, h: number, kind: 'wood' | 'ice' | 'rock') => (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx="3"
      fill={kind === 'ice' ? 'var(--l-blue)' : kind === 'rock' ? 'var(--border-strong)' : 'var(--line)'}
      fillOpacity={kind === 'ice' ? 0.45 : 0.85}
      stroke={INK}
      strokeWidth="2"
    />
  );
  return (
    <>
      <Track d={flight} />
      <Early>
        <path d="M24 246H456" stroke="var(--border-strong)" strokeWidth="3" strokeLinecap="round" />
      </Early>
      <Late>
        <path d="M78 246V204M78 206L62 168M78 206L94 168" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        {block(348, 190, 14, 56, 'wood')}
        {block(418, 190, 14, 56, 'wood')}
        {block(340, 176, 100, 14, 'rock')}
        {block(360, 136, 14, 40, 'ice')}
        {block(406, 136, 14, 40, 'ice')}
        {block(352, 122, 76, 14, 'wood')}
        {[[390, 231, 14], [390, 162, 12]].map(([x, y, size]) => (
          <g key={y} transform={`translate(${x} ${y})`}>
            <circle r={size} fill="var(--l-green)" stroke={INK} strokeWidth="2.2" />
            <ellipse cy="3" rx={size * 0.42} ry={size * 0.3} fill={PAPER} fillOpacity="0.75" />
            <path d={`M${-size * 0.45} ${-size * 0.35}h.1M${size * 0.45} ${-size * 0.35}h.1`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          </g>
        ))}
        <circle cx="78" cy="168" r="11" fill="var(--l-red)" stroke={INK} strokeWidth="2.6" />
        <Traveller path={flight} seconds={2.6} front />
        <Label x={78} y={272} text="Slingshot" />
        <Label x={196} y={44} text="Predicted path" />
        <Label x={390} y={104} text="Wood, ice and rock" />
        <Label x={390} y={272} text="Pigs" />
      </Late>
    </>
  );
};

const SamosaRun: React.FC = () => {
  const route = 'M40 92H404L440 128V176L404 212H40';
  return (
    <>
      <Track d={route} />
      <Late>
        {/* India Gate */}
        <path d="M24 192V142H56V192M33 192V164A7 7 0 0 1 47 164V192M20 142H60M28 134H52" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <Origin x={40} y={92} />
        {[[196, 92], [346, 92], [386, 212], [224, 212]].map(([x, y]) => (
          <Fix key={x} x={x} y={y} />
        ))}
        <Origin x={40} y={212} />
        <Label x={28} y={124} text="Uttam Nagar" anchor="start" />
        <Label x={196} y={124} text="Janakpuri" />
        <Label x={346} y={124} text="Rajouri Garden" />
        <Label x={386} y={244} text="Karol Bagh" />
        <Label x={224} y={244} text="Connaught Place" />
        <Label x={28} y={244} text="India Gate" anchor="start" />
        <Samosa path={route} />
      </Late>
    </>
  );
};

/** The delivery itself, steaming along the route. */
const Samosa: React.FC<{ path: string }> = ({ path }) => {
  const reduced = useReducedMotion();
  const samosa = (
    <>
      <path d="M0-15L15 9Q0 14-15 9Z" fill="var(--l-orange)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M-5-21q-3-4 0-8M5-21q-3-4 0-8" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
    </>
  );
  if (reduced) return <g transform="translate(270 92)">{samosa}</g>;
  return (
    <Moving path={path} seconds={10} front className="map-samosa">
      <svg viewBox="-20 -32 40 48">{samosa}</svg>
    </Moving>
  );
};

const SCHEMATICS: Record<string, { Drawing: React.FC; label: string }> = {
  tickr: {
    Drawing: Tickr,
    label:
      'An order reserves funds under sorted row locks, goes to the one worker for its instrument, is written to the command log, then travels through Kafka to the double-entry ledger.',
  },
  deferra: {
    Drawing: Deferra,
    label:
      'A signed shop request is scored by 15 rules and may be declined. An approved loan posts equal debits and credits to the ledger, then reaches Kafka through an outbox.',
  },
  'verdis-go': {
    Drawing: Verdis,
    label:
      'Clients send RESP commands to a store split into 16 shards, each with its own lock. Writes also go to an append-only log, snapshots and replicas.',
  },
  cipherchat: {
    Drawing: CipherChat,
    label:
      'A client agrees a key with the server using X25519 and HKDF. The server holds a separate key for each room and relays encrypted messages to everyone in it. Each message has a kind, a length and an encrypted part.',
  },
  'four-by-six': {
    Drawing: FourBySix,
    label:
      'A photo is identified by its first bytes and opened by the browser’s decoder, or by a worker if it is a HEIC the browser can’t read. It is cropped to 4:6, compressed to under 2 MB and downloaded.',
  },
  'pesky-birds': {
    Drawing: PeskyBirds,
    label: 'A bird leaves the slingshot along a predicted path towards pigs sheltering in a structure of wood, ice and rock.',
  },
  'samosa-game': {
    Drawing: SamosaRun,
    label: 'The delivery route: Uttam Nagar, Janakpuri, Rajouri Garden, Karol Bagh, Connaught Place and India Gate.',
  },
};

export const Schematic: React.FC<{ projectId: string }> = ({ projectId }) => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  useRest(ref);
  const [behind, setBehind] = useState<HTMLElement | null>(null);
  const [front, setFront] = useState<HTMLElement | null>(null);
  const { Drawing, label } = SCHEMATICS[projectId];
  const drawing = (part: Layer['part'], className: string) => (
    <svg viewBox="10 10 460 274" aria-hidden="true" className={`block w-full ${className}`}>
      <LayerContext value={{ part, behind, front }}>
        <Drawing />
      </LayerContext>
    </svg>
  );
  return (
    <div ref={ref} role="img" aria-label={label} className={`map relative select-none ${seen ? '' : 'chart-wait'}`}>
      {drawing('lines', '')}
      <div ref={setBehind} className="map-late absolute inset-0" />
      {drawing('stops', 'absolute inset-0')}
      <div ref={setFront} className="map-late absolute inset-0" />
    </div>
  );
};
