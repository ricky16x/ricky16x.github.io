import React from 'react';
import { MapPin } from 'lucide-react';
import { EDUCATION, EXPERIENCES, LineColor } from '../data/portfolio';

const FIRST_YEAR = 2023;
const LAST_YEAR = 2027;
const TOTAL_MONTHS = (LAST_YEAR - FIRST_YEAR + 1) * 12;

/** Month offset from January of the first year, as a percentage of the axis. */
const position = (yyyyMm: string, endOfMonth = false) => {
  const [y, m] = yyyyMm.split('-').map(Number);
  return (((y - FIRST_YEAR) * 12 + (m - 1) + (endOfMonth ? 1 : 0)) / TOTAL_MONTHS) * 100;
};

const [college] = EDUCATION;
const TRACKS: { label: string; period: string; left: number; right: number; line: LineColor; target?: string }[] = [
  {
    label: 'B.Tech, IIIT Delhi',
    period: college.period,
    // Only the years are known, so this track spans them in full.
    left: 0,
    right: 100,
    line: 'orange',
  },
  ...[...EXPERIENCES]
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((e) => ({
      label: e.org.split(',')[0],
      period: e.period,
      left: position(e.start),
      right: position(e.end, true),
      line: e.line,
      target: e.id,
    })),
];

export const ExperienceSection: React.FC = () => (
  <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
    <h1 className="text-5xl font-black! sm:text-6xl">Experience</h1>
    <p className="mt-3 max-w-2xl text-lg text-secondary">
      Shipping Java and Spring Boot APIs in industry, and researching Android malware on real devices at IIIT Delhi.
    </p>

    <div className="surface-card mt-8 rounded-3xl border-2 p-5 sm:p-7">
      <h2 className="sr-only">Timeline</h2>
      <div className="relative">
        <div aria-hidden="true" className="absolute inset-0 grid grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="border-l-2 border-dashed border-subtle pl-2 text-sm font-bold text-secondary">
              {FIRST_YEAR + i}
            </div>
          ))}
        </div>
        <div className="relative space-y-5 pt-9 pb-1">
          {TRACKS.map((t, i) => (
            <div key={t.label} className={`line-${t.line}`}>
              <div className="flex" style={{ paddingLeft: `min(${t.left}%, calc(100% - 13rem))` }}>
                {t.target ? (
                  <button
                    type="button"
                    onClick={() => document.getElementById(t.target!)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                    className="bg-surface pr-2 pl-1 text-left font-bold hover:text-accent"
                  >
                    {t.label} <span className="block text-sm font-normal text-secondary">{t.period}</span>
                  </button>
                ) : (
                  <p className="bg-surface pr-2 pl-1 font-bold">
                    {t.label} <span className="block text-sm font-normal text-secondary">{t.period}</span>
                  </p>
                )}
              </div>
              <div
                aria-hidden="true"
                className="rail animate-grow-x relative mt-1 flex h-2.5 items-center justify-between"
                style={{ marginLeft: `${t.left}%`, width: `${t.right - t.left}%`, animationDelay: `${150 + i * 180}ms` }}
              >
                <span className="stop h-5! w-5!" />
                <span className="stop h-5! w-5!" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>

    <div className="mt-12 space-y-14">
      {EXPERIENCES.map((exp) => (
        <article key={exp.id} id={exp.id} className={`line-${exp.line} relative scroll-mt-28 pl-9 sm:pl-14`}>
          <span aria-hidden="true" className="rail absolute top-3 bottom-0 left-2 w-2.5 sm:left-4" />
          <span aria-hidden="true" className="stop absolute top-1 left-0 h-7! w-7! border-[7px]! sm:left-2" />
          <p className="font-bold accent-text">{exp.period}</p>
          <h2 className="mt-0.5 text-3xl">{exp.role}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-bold">{exp.org}</span>
            <span className="inline-flex items-center gap-1 text-secondary">
              <MapPin className="h-4 w-4" /> {exp.location}
            </span>
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {exp.metrics.map((m) => (
              <div key={m.label} className="flex flex-col rounded-2xl accent-bg-soft p-4">
                <dt className="order-2 mt-1 text-sm font-bold">{m.label}</dt>
                <dd className="text-2xl font-extrabold accent-text">{m.value}</dd>
                {m.detail && <dd className="order-3 text-sm text-secondary">{m.detail}</dd>}
              </div>
            ))}
          </dl>
          <ul className="mt-6 max-w-4xl space-y-4">
            {exp.highlights.map((item) => (
              <li key={item} className="relative leading-relaxed">
                <span aria-hidden="true" className="stop absolute top-1 -left-[1.75rem] h-4! w-4! border-3! border-primary! sm:-left-[2.5rem]" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            {exp.stack.map((tech) => (
              <span key={tech} className="chip">{tech}</span>
            ))}
          </div>
        </article>
      ))}
    </div>
  </section>
);
