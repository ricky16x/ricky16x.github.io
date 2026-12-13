import React from 'react';
import { MapPin } from 'lucide-react';
import { EDUCATION, ExperienceItem, EXPERIENCES, LineColor } from '../data/portfolio';
import { Schematic } from './Schematic';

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

/** Bars that are also a table, so every value is there to read. */
const Comparison: React.FC<{ data: NonNullable<ExperienceItem['comparison']> }> = ({ data }) => (
  <div className="mt-9 grid gap-x-10 gap-y-5 border-t border-subtle pt-8 lg:grid-cols-12">
    <div className="lg:col-span-5">
      <h3 className="text-2xl">{data.title}</h3>
      <p className="mt-2 leading-relaxed text-secondary">{data.note}</p>
    </div>
    <table className="w-full lg:col-span-7">
      <thead>
        <tr className="text-left text-sm text-secondary">
          <th scope="col" className="pb-1 font-normal">Signal</th>
          <th scope="col" className="w-full pb-1 pl-4 font-normal">F1 score</th>
          <th scope="col" className="pb-1 pl-4 text-right font-normal">Accuracy</th>
        </tr>
      </thead>
      <tbody>
        {data.rows.map((row, i) => (
          <tr key={row.name} className={row.best ? 'font-extrabold' : ''}>
            <th scope="row" className={`py-2 text-left whitespace-nowrap ${row.best ? 'font-extrabold' : 'font-semibold'}`}>{row.name}</th>
            <td className="py-2 pl-4">
              <span className="flex items-center gap-2.5">
                <span className="flex-1">
                  <span
                    aria-hidden="true"
                    className={`animate-grow-x block h-3 rounded-r bg-line ${row.best ? '' : 'opacity-50'}`}
                    style={{ width: `${row.f1 * 100}%`, animationDelay: `${i * 90}ms` }}
                  />
                </span>
                <span className="tabular-nums">{row.f1.toFixed(2)}</span>
              </span>
            </td>
            <td className="py-2 pl-4 text-right tabular-nums">{row.accuracy}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const ExperienceSection: React.FC = () => (
  <section>
    <div className="line-green project-band">
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-8 sm:px-6">
        <h1 className="text-5xl font-black! sm:text-7xl">Experience</h1>
        <p className="mt-3 max-w-2xl text-lg text-secondary">
          Shipping Java and Spring Boot APIs in industry, and researching Android malware on real devices at IIIT Delhi.
        </p>
        <div className="mt-8">
      <h2 className="sr-only">Timeline</h2>
      <div className="relative">
        <div aria-hidden="true" className="absolute inset-0 grid grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="border-l border-dashed border-strong pl-2 text-sm font-bold text-secondary">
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
      </div>
    </div>

    <div className="mx-auto mt-8 max-w-6xl space-y-6 px-4 sm:px-6">
      {EXPERIENCES.map((exp) => (
        <article key={exp.id} id={exp.id} className={`line-${exp.line} tint scroll-mt-28 rounded-[2rem] p-5 sm:p-8 lg:p-11`}>
          <div className="grid items-center gap-x-10 gap-y-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-lg font-bold accent-text">{exp.period}</p>
              <h2 className="mt-1 text-4xl leading-none font-black! sm:text-5xl">{exp.role}</h2>
              <p className="mt-4 text-lg font-bold">{exp.org}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-secondary">
                <MapPin className="h-4 w-4" /> {exp.location}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {exp.stack.map((tech) => (
                  <span key={tech} className="chip">{tech}</span>
                ))}
              </div>
            </div>
            <div className="lg:col-span-7">
              <Schematic projectId={exp.id} />
            </div>
          </div>
          <dl className="data-strip mt-8 grid grid-cols-2 lg:grid-cols-4">
            {exp.metrics.map((m) => (
              <div key={m.label} className="flex flex-col">
                <dt className="order-2 mt-0.5 text-sm font-bold">{m.label}</dt>
                <dd className="text-3xl font-extrabold">{m.value}</dd>
                {m.detail && <dd className="order-3 text-sm text-secondary">{m.detail}</dd>}
              </div>
            ))}
          </dl>
          <ul className="mt-7 grid gap-x-9 gap-y-5 lg:auto-cols-fr lg:grid-flow-col">
            {exp.highlights.map((item) => (
              <li key={item} className="leading-relaxed">
                <span aria-hidden="true" className="rail mb-3 block h-1 w-8" />
                {item}
              </li>
            ))}
          </ul>
          {exp.comparison && <Comparison data={exp.comparison} />}
        </article>
      ))}
    </div>
  </section>
);
