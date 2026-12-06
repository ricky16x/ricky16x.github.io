import React, { useState } from 'react';
import { PROJECTS } from '../data/portfolio';
import { RouteState, buildHashUrl } from '../lib/browser';
import { useReducedMotion } from '../lib/hooks';
import { RouteLink } from './RouteLink';

interface MapLine {
  path: string;
  /** One stop per architecture step. The first is the terminus. */
  stops: [number, number][];
  label: { x: number; y: number; anchor: 'start' | 'end' };
  seconds: number;
}

const MAP: Record<string, MapLine> = {
  tickr: {
    path: 'M60 110 H210 L330 230 V290',
    stops: [[60, 110], [130, 110], [200, 110], [270, 170]],
    label: { x: 48, y: 82, anchor: 'start' },
    seconds: 11,
  },
  deferra: {
    path: 'M640 70 H450 L380 140 V290',
    stops: [[640, 70], [570, 70], [500, 70], [380, 200]],
    label: { x: 652, y: 42, anchor: 'end' },
    seconds: 13,
  },
  'verdis-go': {
    path: 'M700 200 H520 L430 290',
    stops: [[700, 200], [640, 200], [580, 200], [490, 230]],
    label: { x: 712, y: 172, anchor: 'end' },
    seconds: 8,
  },
  cipherchat: {
    path: 'M60 250 H150 L190 290 H330',
    stops: [[60, 250], [120, 250], [220, 290], [270, 290]],
    label: { x: 48, y: 222, anchor: 'start' },
    seconds: 10,
  },
  'pesky-birds': {
    path: 'M60 480 H210 L355 335 V290',
    stops: [[60, 480], [150, 480], [290, 400]],
    label: { x: 48, y: 452, anchor: 'start' },
    seconds: 12,
  },
  'samosa-game': {
    path: 'M700 480 H530 L405 355 V290',
    stops: [[700, 480], [600, 480]],
    label: { x: 712, y: 452, anchor: 'end' },
    seconds: 9,
  },
};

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
        aria-label="Map of projects. Each line is a project."
        className="block w-full select-none"
      >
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
              href={buildHashUrl({ page: 'projects', projectId: project.id })}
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
                strokeWidth={hovered === project.id ? 17 : 12}
                strokeLinejoin="round"
              />
              <g className="map-late">
                {line.stops.map(([x, y], idx) => (
                  <circle
                    key={idx}
                    cx={x}
                    cy={y}
                    r={idx === 0 ? 14 : 7.5}
                    fill="var(--bg-surface)"
                    stroke={idx === 0 ? 'var(--line)' : 'var(--text-primary)'}
                    strokeWidth={idx === 0 ? 8 : 3.5}
                  />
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
                  <g>
                    <rect x="-20" y="-8.5" width="40" height="17" rx="8.5" fill="var(--text-primary)" stroke="var(--bg-surface)" strokeWidth="3" />
                    {[-10, 0, 10].map((x) => (
                      <rect key={x} x={x - 3} y="-3" width="6" height="6" rx="1.5" fill="var(--line)" />
                    ))}
                    <animateMotion
                      dur={`${line.seconds}s`}
                      begin={`-${i * 1.7}s`}
                      repeatCount="indefinite"
                      rotate="auto"
                      path={line.path}
                      keyPoints="0;1;1;0;0"
                      keyTimes="0;0.44;0.5;0.94;1"
                      calcMode="spline"
                      keySplines="0.45 0 0.3 1;0 0 1 1;0.45 0 0.3 1;0 0 1 1"
                    />
                  </g>
                )}
              </g>
            </a>
          );
        })}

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
              {active ? active.tagline : tech ? `${matches.length} of ${PROJECTS.length} projects use ${tech}` : 'Six projects, one line each'}
            </p>
            <p className="text-sm text-secondary">
              {active
                ? active.metrics.slice(0, 2).map((m) => `${m.label}: ${m.value}`).join(', ')
                : tech
                  ? matches.map((p) => p.name).join(', ')
                  : 'Pick a line to open the project, or filter the map by technology.'}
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
