import React, { useRef } from 'react';
import { useSeen } from '../lib/hooks';

/** Marks shared by the drawings. Red is what went wrong, the page's own colour is what the fix does. */
const Note: React.FC<{ x: number; y: number; children: React.ReactNode; anchor?: 'start' | 'middle' | 'end'; strong?: boolean }> = ({
  x,
  y,
  children,
  anchor = 'start',
  strong,
}) => (
  <text x={x} y={y} textAnchor={anchor} fontSize="14" fontWeight={strong ? 700 : 400} fill={strong ? 'var(--text-primary)' : 'var(--text-secondary)'}>
    {children}
  </text>
);

const Cross: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <path d={`M${x - 7} ${y - 7}l14 14m0-14l-14 14`} stroke="var(--danger-text)" strokeWidth="4" strokeLinecap="round" />
);

/** glibc versions as a scale. The bar is what the app needs, the post is what the system has. */
const Glibc: React.FC<{ fixed: boolean }> = ({ fixed }) => {
  const at = (minor: number) => 30 + (minor - 36) * 47;
  const needs = fixed ? 38 : 43;
  return (
    <>
      <rect x={at(36)} y="52" width={at(39) - at(36)} height="20" rx="4" fill="var(--border-subtle)" />
      <rect x={at(36)} y="52" width={at(needs) - at(36)} height="20" rx="4" className="fig-grow" fill={fixed ? 'var(--line)' : 'var(--danger-text)'} />
      <path d={`M${at(39)} 36V88`} stroke="var(--text-primary)" strokeWidth="3" />
      <Note x={at(39)} y={26} anchor="middle" strong>
        Mint 22 has 2.39
      </Note>
      <Note x={at(needs)} y={92} anchor={fixed ? 'end' : 'middle'}>
        app needs 2.{needs}
      </Note>
      <path d={`M${at(36)} 106H${at(44)}`} stroke="var(--border-strong)" strokeWidth="1.5" />
      {[36, 38, 40, 42, 44].map((v) => (
        <Note key={v} x={at(v)} y={126} anchor="middle">
          2.{v}
        </Note>
      ))}
    </>
  );
};

/** The receiver as a line in time, with the log PostgreSQL has to keep underneath. */
const Receiver: React.FC<{ fixed: boolean }> = ({ fixed }) => (
  <>
    <Note x={12} y={18}>
      Receiver
    </Note>
    <path d="M12 38H150" stroke="var(--line)" strokeWidth="9" strokeLinecap="round" />
    <Cross x={164} y={38} />
    <Note x={164} y={18} anchor="middle" strong>
      killed
    </Note>
    {fixed ? (
      <>
        <path d="M256 38H424" stroke="var(--line)" strokeWidth="9" strokeLinecap="round" pathLength={1} className="fig-draw" />
        <Note x={256} y={18}>
          started again by the timer
        </Note>
      </>
    ) : (
      <path d="M182 38H424" stroke="var(--border-strong)" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
    )}
    <Note x={12} y={72}>
      Log waiting on disk
    </Note>
    <path d="M12 112H424" stroke="var(--border-strong)" strokeWidth="1.5" />
    {fixed ? (
      <path d="M164 111L256 98L274 111Z" fill="var(--line)" className="fig-late" />
    ) : (
      <>
        <path d="M164 111L330 84L424 66V111Z" fill="var(--danger-text)" className="fig-late" />
        <circle cx="330" cy="84" r="4" fill="var(--text-primary)" />
        <Note x={322} y={76} anchor="end" strong>
          48 MB after 130 s
        </Note>
      </>
    )}
  </>
);

/** From the table in the issue: the real size, and what the metric said. */
const SIZES = [
  { real: 3, said: -1 },
  { real: 5, said: 1 },
  { real: 10, said: -2 },
];
const Sizes: React.FC<{ fixed: boolean }> = ({ fixed }) => (
  <>
    <path d="M150 6V126" stroke="var(--border-strong)" strokeWidth="1.5" />
    {SIZES.map(({ real, said }, i) => {
      const value = fixed ? real : said;
      const y = 10 + i * 41;
      const width = Math.abs(value) * 19;
      return (
        <g key={real}>
          <Note x={8} y={y + 20}>
            {real} GB
          </Note>
          {/* The outline is the size it should have shown */}
          <rect x="151" y={y} width={real * 19} height="28" rx="4" fill="none" stroke="var(--border-strong)" strokeDasharray="4 4" />
          <rect x={value < 0 ? 149 - width : 151} y={y} width={width} height="28" rx="4" fill={fixed ? 'var(--line)' : 'var(--danger-text)'} className={value < 0 ? 'fig-late' : 'fig-grow'} />
          <Note x={151 + real * 19 + 8} y={y + 20} strong>
            {fixed ? `${value} GB` : `said ${value < 0 ? '−' : ''}${Math.abs(value)} GB`}
          </Note>
        </g>
      );
    })}
  </>
);

/** Two sessions saving to one history file. */
const History: React.FC<{ fixed: boolean }> = ({ fixed }) => (
  <>
    {['Session A', 'Session B'].map((name, i) => (
      <g key={name}>
        <rect x="8" y={12 + i * 62} width="118" height="44" rx="8" fill="var(--bg-surface)" stroke="var(--border-strong)" strokeWidth="1.5" />
        <Note x={67} y={39 + i * 62} anchor="middle" strong>
          {name}
        </Note>
        <path
          d={i ? 'M130 96C190 96 190 76 244 76' : 'M130 34C190 34 190 54 244 54'}
          fill="none"
          stroke={!fixed && i === 0 ? 'var(--danger-text)' : 'var(--line)'}
          strokeWidth="4"
          strokeDasharray={!fixed && i === 0 ? '3 8' : undefined}
          strokeLinecap="round"
        />
      </g>
    ))}
    <rect x="250" y="8" width="174" height="114" rx="8" fill="var(--bg-surface)" stroke="var(--border-strong)" strokeWidth="1.5" />
    <Note x={264} y={30}>
      Saved history
    </Note>
    {['Run from A', 'Run from B'].map((name, i) => {
      const lost = !fixed && i === 0;
      return (
        <g key={name}>
          <rect x="262" y={42 + i * 38} width="150" height="30" rx="5" fill={lost ? 'none' : 'var(--accent)'} stroke={lost ? 'var(--danger-text)' : 'none'} strokeWidth="2" strokeDasharray="5 5" />
          <text x="274" y={62 + i * 38} fontSize="14" fontWeight="700" fill={lost ? 'var(--danger-text)' : 'var(--accent-contrast)'}>
            {lost ? 'A’s run is lost' : name}
          </text>
        </g>
      );
    })}
  </>
);

const FIGURES = {
  glibc: { Draw: Glibc, before: 'The app needs glibc 2.43, but Mint 22 has 2.39.', after: 'The app needs glibc 2.38, which Mint 22 has.' },
  receiver: {
    Draw: Receiver,
    before: 'The receiver is killed and never returns. 48 MB of log is waiting after 130 seconds.',
    after: 'The receiver is killed, and the timer starts a new one.',
  },
  sizes: {
    Draw: Sizes,
    before: 'Sizes of 3, 5 and 10 GB were reported as minus 1, 1 and minus 2 GB.',
    after: 'Sizes of 3, 5 and 10 GB are reported as they are.',
  },
  history: { Draw: History, before: 'Session B’s save erases the run from session A.', after: 'Runs from both sessions are kept.' },
};
export type FigureId = keyof typeof FIGURES;

/** One side of a fix, drawn: the fault, or the same thing once fixed. */
export const FixFigure: React.FC<{ id: FigureId; fixed?: boolean }> = ({ id, fixed = false }) => {
  const box = useRef<SVGSVGElement>(null);
  const seen = useSeen(box);
  const { Draw, before, after } = FIGURES[id];
  return (
    <svg ref={box} viewBox="0 0 436 134" role="img" aria-label={fixed ? after : before} className={`block w-full max-w-lg ${seen ? '' : 'chart-wait'}`}>
      <Draw fixed={fixed} />
    </svg>
  );
};
