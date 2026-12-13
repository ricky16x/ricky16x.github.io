import React from 'react';

/** Airliner seen from above, nose pointing right, centred on 0,0. */
export const PLANE_PATH =
  'M15 0C15-1.7 12-2.4 8.5-2.4H4L-3-13H-6.4L-3.2-2.3-8.6-2-11.4-6.2H-13.6L-12 0-13.6 6.2H-11.4L-8.6 2-3.2 2.3-6.4 13H-3L4 2.4H8.5C12 2.4 15 1.7 15 0Z';

export const PlaneIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="-16 -16 32 32" className={className} aria-hidden="true">
    <path d={PLANE_PATH} fill="currentColor" />
  </svg>
);

/**
 * Airbus A350-1000 from the side, nose right. Roughly 480 units long, fuselage centred on
 * y = 0, wheels touching the ground at y = 50. Shared by the About page and Short Final.
 */
export const A350 = {
  body: 'M-240-8C-215-14-190-20-160-20H195C215-20 228-14 236-5 241 1 240 8 230 12 215 18 200 20 185 20H-110C-160 18-205 2-240-8Z',
  fin: 'M-217-13L-240-80H-213C-206-80-203-78-199-73L-158-20Z',
  stabiliser: 'M-176-3C-196-8-222-13-246-15-236-9-212-1-188 3Z',
  wing: 'M58 13C12 8-48 3-78-4-90-8-96-16-99-28-91-17-84-11-72-6-48 4-18 15 8 17Z',
  engine: 'M66 18C69 24 69 33 65 38 48 41 26 38 8 31 14 23 24 18 36 17Z',
  mask: 'M208-15C220-13 229-8 234-3H209C204-6 203-13 208-15Z',
  windows: Array.from({ length: 52 }, (_, i) => -148 + i * 6.5).filter((x) => ![-96, 8, 112].some((door) => Math.abs(x - door) < 6)),
  /** The -1000 has three wheels in a row on each main leg. The shorter -900 has two. */
  wheels: [[-42, 43.5, 6.5], [-27, 43.5, 6.5], [-12, 43.5, 6.5], [184, 45, 5]] as const,
};

export const A350Drawing: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="-256 -92 506 146" className={className} role="img" aria-label="Side view of an Airbus A350-1000">
    <path d="M-27 18V43M-42 43.5H-12M184 18V45" stroke="var(--border-strong)" strokeWidth="4" />
    {A350.wheels.map(([x, y, r]) => (
      <circle key={x} cx={x} cy={y} r={r} fill="#26305f" stroke="var(--border-strong)" strokeWidth="2" />
    ))}
    <path d={A350.fin} fill="var(--line)" />
    <path d={A350.body} fill="#fff" stroke="var(--border-strong)" strokeWidth="1.5" />
    <path d={A350.stabiliser} fill="#b9c2e6" />
    {A350.windows.map((x) => (
      <rect key={x} x={x} y="-8" width="3" height="4.5" rx="1.2" fill="#26305f" />
    ))}
    {[-96, 8, 112, 176].map((x) => (
      <rect key={x} x={x - 3} y="-11" width="6" height="15" rx="1.5" fill="none" stroke="#8d97c4" strokeWidth="1" />
    ))}
    <path d={A350.mask} fill="#131b3a" />
    <path d={A350.engine} fill="#dfe4f8" stroke="#8d97c4" strokeWidth="1.2" />
    <path d={A350.wing} fill="#9aa5d3" />
  </svg>
);
