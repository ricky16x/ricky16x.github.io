import React, { useState } from 'react';
import { PROJECTS } from '../data/portfolio';
import { RouteState, buildUrl } from '../lib/browser';
import { useReducedMotion } from '../lib/hooks';
import { PLANE_PATH } from './Plane';
import { RouteLink } from './RouteLink';

interface MapLine {
  path: string;
  /** One fix per architecture step, named the way real waypoints are. The first is the origin. `beside` puts the
      name to the right of the fix, shifted down by that much, where the route runs underneath. */
  stops: [x: number, y: number, name: string, beside?: number][];
  label: { x: number; y: number; anchor: 'start' | 'end' };
  seconds: number;
}

const MAP: Record<string, MapLine> = {
  tickr: {
    path: 'M60 110 H210 L330 230 V290',
    stops: [[60, 110, 'LOCKS'], [130, 110, 'ACTOR'], [200, 110, 'LEDGR'], [270, 170, 'KAFKA', -2]],
    label: { x: 48, y: 82, anchor: 'start' },
    seconds: 11,
  },
  deferra: {
    path: 'M640 70 H450 L380 140 V290',
    stops: [[640, 70, 'SCORE'], [570, 70, 'DEBIT'], [500, 70, 'OUTBX'], [380, 175, 'EVENT', 5]],
    label: { x: 652, y: 42, anchor: 'end' },
    seconds: 13,
  },
  'verdis-go': {
    path: 'M700 200 H520 L430 290',
    stops: [[700, 200, 'PARSE'], [640, 200, 'SHARD'], [580, 200, 'SNAPS'], [490, 230, 'BKLOG', 14]],
    label: { x: 712, y: 172, anchor: 'end' },
    seconds: 8,
  },
  cipherchat: {
    path: 'M60 250 H150 L190 290 H330',
    stops: [[60, 250, 'HNDSH'], [130, 250, 'HKDFF'], [200, 290, 'FRAME'], [265, 290, 'BROKR']],
    label: { x: 48, y: 222, anchor: 'start' },
    seconds: 10,
  },
  'four-by-six': {
    path: 'M700 345 H505 L450 290 H430',
    stops: [[700, 345, 'BYTES'], [632, 345, 'DECOD'], [564, 345, 'CROPP'], [482, 322, 'SQEEZ', -1]],
    label: { x: 712, y: 317, anchor: 'end' },
    seconds: 9,
  },
  'pesky-birds': {
    path: 'M60 480 H210 L355 335 V290',
    stops: [[60, 480, 'BIRDS'], [150, 480, 'BOXXD'], [290, 400, 'LEVEL', 14]],
    label: { x: 48, y: 452, anchor: 'start' },
    seconds: 12,
  },
  'samosa-game': {
    path: 'M700 480 H530 L405 355 V290',
    stops: [[700, 480, 'ALOOO'], [600, 480, 'CHTNY']],
    label: { x: 712, y: 452, anchor: 'end' },
    seconds: 9,
  },
};

// One flight leaves the Experience airport and crosses the map
const FLIGHTS = [
  { path: 'M380 470 C470 280 600 330 790 110', seconds: 11, begin: -5 },
];

// Display name → test against a project's stack
const TECH: [string, RegExp][] = [
  ['Go', /^Go$/],
  ['PostgreSQL', /^PostgreSQL$/],
  ['Kafka', /^Kafka$/],
  ['Redis', /^Redis$/],
  ['Docker', /^Docker$/],
  ['C++', /^C\+\+/],
  ['Java', /^Java$/],
  ['JavaScript', /^(JavaScript|Next\.js)$/],
];

export const LineMap: React.FC<{ onNavigate: (route: RouteState) => void }> = ({ onNavigate }) => {
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState<string | null>(null);
  const [tech, setTech] = useState<string | null>(null);

  const techTest = TECH.find(([name]) => name === tech)?.[1];
  const matches = techTest ? PROJECTS.filter((p) => p.stack.some((s) => techTest.test(s))) : PROJECTS;
  const active = PROJECTS.find((p) => p.id === hovered);
  const isLit = (id: string) => (active ? active.id === id : matches.some((p) => p.id === id));

  return (
    <div className="surface-card overflow-hidden rounded-3xl border-2">
      <svg
        viewBox="10 6 740 520"
        role="group"
        aria-label="Flight chart of projects. Each route is a project."
        className="block w-full select-none"
      >
        {/* Range rings and a compass rose around the hub */}
        <g aria-hidden="true" fill="none" stroke="var(--border-subtle)" strokeWidth="2">
          <circle cx="380" cy="290" r="190" strokeDasharray="2 10" strokeLinecap="round" />
          <circle cx="380" cy="290" r="300" strokeDasharray="2 10" strokeLinecap="round" />
          <circle cx="380" cy="290" r="106" stroke="var(--border-strong)" strokeWidth="1.5" />
          {Array.from({ length: 72 }, (_, i) => (
            <path
              key={i}
              d={`M380 184v${i % 18 === 0 ? 16 : i % 2 === 0 ? 10 : 6}`}
              transform={`rotate(${i * 5} 380 290)`}
              stroke="var(--border-strong)"
              strokeWidth={i % 18 === 0 ? 3 : 1.5}
            />
          ))}
        </g>
        <path
          d="M500 -20 C470 120 650 210 590 340 S700 470 640 560"
          fill="none"
          stroke="var(--river)"
          strokeWidth="46"
        />

        {PROJECTS.map((project, i) => {
          const line = MAP[project.id];
          if (!line) return null;
          return (
            <a
              key={project.id}
              href={buildUrl({ page: 'projects', projectId: project.id })}
              aria-label={`${project.name}: ${project.tagline}`}
              className={`map-group line-${project.line} cursor-pointer outline-none`}
              style={{ opacity: isLit(project.id) ? 1 : 0.16 }}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(project.id)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(project.id)}
              onBlur={() => setHovered(null)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate({ page: 'projects', projectId: project.id });
              }}
            >
              <path d={line.path} fill="none" stroke="transparent" strokeWidth="46" />
              <path
                d={line.path}
                pathLength={1}
                className="map-track"
                style={{ animationDelay: `${i * 90}ms`, transition: 'stroke-width .2s' }}
                fill="none"
                stroke="var(--line)"
                strokeWidth={hovered === project.id ? 13 : 8}
                strokeLinejoin="round"
              />
              <g className="map-late">
                {line.stops.map(([x, y, fix, beside], idx) => (
                  <g key={fix} transform={`translate(${x} ${y})`}>
                    {idx === 0 ? (
                      <circle r="13" fill="var(--bg-surface)" stroke="var(--line)" strokeWidth="7" />
                    ) : (
                      <path d="M0-11L10 7H-10Z" fill="var(--bg-surface)" stroke="var(--text-primary)" strokeWidth="3" strokeLinejoin="round" />
                    )}
                    <text
                      x={beside === undefined ? 0 : 17}
                      y={beside ?? (idx === 0 ? 33 : 27)}
                      textAnchor={beside === undefined ? 'middle' : 'start'}
                      className="hidden font-mono sm:block"
                      fill="var(--text-secondary)"
                      stroke="var(--bg-surface)"
                      strokeWidth="5"
                      paintOrder="stroke"
                      fontSize="14"
                      fontWeight="600"
                    >
                      {fix}
                    </text>
                  </g>
                ))}
                <text
                  x={line.label.x}
                  y={line.label.y}
                  textAnchor={line.label.anchor}
                  fill="var(--text-primary)"
                  stroke="var(--bg-surface)"
                  strokeWidth="6"
                  paintOrder="stroke"
                  fontSize="27"
                  fontWeight="800"
                  letterSpacing="-0.5"
                >
                  {project.name}
                </text>
                {!reduced && (
                  <circle r="5.5" fill="var(--text-primary)" stroke="var(--bg-surface)" strokeWidth="2">
                    <animateMotion dur={`${line.seconds}s`} begin={`-${i * 1.7}s`} repeatCount="indefinite" path={line.path} />
                  </circle>
                )}
              </g>
            </a>
          );
        })}

        <a
          href={buildUrl({ page: 'experience' })}
          aria-label="Experience: internship and research"
          className="line-home map-group cursor-pointer"
          style={{ opacity: !active && !tech ? 1 : 0.3 }}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            onNavigate({ page: 'experience' });
          }}
        >
          {FLIGHTS.map((f) => (
            <g key={f.path} className="map-late pointer-events-none">
              <path d={f.path} fill="none" stroke="var(--text-secondary)" strokeWidth="2.5" strokeDasharray="3 9" strokeLinecap="round" />
              {!reduced && (
                <path d={PLANE_PATH} fill="var(--text-primary)" stroke="var(--bg-surface)" strokeWidth="1.5">
                  <animateMotion dur={`${f.seconds}s`} begin={`${f.begin}s`} repeatCount="indefinite" rotate="auto" path={f.path} />
                  <animateTransform attributeName="transform" type="scale" values="0.5;1.5;1.5" keyTimes="0;0.25;1" dur={`${f.seconds}s`} begin={`${f.begin}s`} repeatCount="indefinite" />
                </path>
              )}
            </g>
          ))}
          <circle cx="380" cy="470" r="13" fill="var(--bg-surface)" stroke="var(--line)" strokeWidth="7" />
          <text x="380" y="512" textAnchor="middle" fill="var(--text-primary)" stroke="var(--bg-surface)" strokeWidth="6" paintOrder="stroke" fontSize="22" fontWeight="800">
            Experience
          </text>
        </a>

        <g className="pointer-events-none">
          <rect x="302" y="262" width="156" height="56" rx="28" fill="var(--bg-surface)" stroke="var(--text-primary)" strokeWidth="7" />
          <text x="380" y="299" textAnchor="middle" fill="var(--text-primary)" fontSize="26" fontWeight="800" letterSpacing="-0.5">
            Rounak
          </text>
        </g>
      </svg>

      <div className="border-t-2 border-subtle p-4 sm:p-5">
        <div className={`flex min-h-18 items-center gap-3 ${active ? `line-${active.line}` : ''}`}>
          <span aria-hidden="true" className="rail h-14 w-2 shrink-0 transition-colors" />
          <div className="min-w-0">
            <p className="font-extrabold">
              {active ? active.tagline : tech ? `${matches.length} of ${PROJECTS.length} projects use ${tech}` : 'Seven projects, all inbound'}
            </p>
            <p className="text-sm text-secondary">
              {active
                ? active.metrics.slice(0, 2).map((m) => `${m.label}: ${m.value}`).join(', ')
                : tech
                  ? matches.map((p) => p.name).join(', ')
                  : 'Pick a route to open the project.'}
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter the map by technology">
          {TECH.map(([name]) => (
            <button
              key={name}
              type="button"
              aria-pressed={tech === name}
              onClick={() => setTech((t) => (t === name ? null : name))}
              className="chip"
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <RouteLink to={{ page: 'projects' }} onNavigate={onNavigate} className="sr-only focus:not-sr-only">
        View projects as a list
      </RouteLink>
    </div>
  );
};
