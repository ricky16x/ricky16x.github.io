import React, { useState } from 'react';
import { Award, ExternalLink, FileText, GraduationCap, Layers, Shield } from 'lucide-react';
import {
  ACHIEVEMENTS,
  CORE_STRENGTHS,
  EDUCATION,
  PROFILE,
  SKILL_GROUPS,
} from '../data/portfolio';

export const SkillsAndAchievements: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showPdf, setShowPdf] = useState(true);

  const visibleGroups =
    activeCategory === 'All'
      ? SKILL_GROUPS
      : SKILL_GROUPS.filter((g) => g.category === activeCategory);

  return (
    <div className="animate-fade-up mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6">
      {/* Skills */}
      <section>
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-800 pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Skills, Ratings &amp; Resume
            </h1>
            <p className="mt-2 text-sm text-zinc-400 sm:text-base">
              Core languages, backend frameworks, databases, competitive programming, and embedded
              resume.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', ...SKILL_GROUPS.map((g) => g.category)].map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                    active
                      ? 'accent-border accent-bg-soft text-white'
                      : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {visibleGroups.map((group) => (
              <div
                key={group.category}
                className="card-flashy rounded-xl border border-zinc-800 bg-zinc-900/40 p-5"
              >
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider accent-text">
                  <Layers className="h-3.5 w-3.5" />
                  <span>{group.category}</span>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1 font-mono text-xs text-zinc-200"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/35 p-6 lg:col-span-4">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider accent-text">
              <Shield className="h-3.5 w-3.5" />
              <span>Core Strengths</span>
            </div>
            <h2 className="font-display mt-2 text-lg font-bold text-white">
              What I optimize for.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              {PROFILE.aboutParagraphs[0]}
            </p>
            <ul className="mt-4 space-y-2">
              {CORE_STRENGTHS.map((strength) => (
                <li key={strength} className="flex items-start gap-2 text-sm text-zinc-300">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                  <span>{strength}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Achievements & Education */}
      <section className="border-t border-zinc-800 pt-10">
        <h2 className="font-display text-2xl font-bold text-white">
          Achievements &amp; Education
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ACHIEVEMENTS.map((item) => (
            <div
              key={item.title}
              className="card-flashy rounded-xl border border-zinc-800 bg-zinc-900/40 p-5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-zinc-400">{item.title}</span>
                <Award className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-white">
                {item.metric}
              </div>
              <span className="mt-1.5 inline-block rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-[11px] accent-text">
                {item.badge}
              </span>
              <p className="mt-3 text-xs leading-relaxed text-zinc-400">{item.detail}</p>
            </div>
          ))}
        </div>

        {EDUCATION.map((edu) => (
          <div
            key={edu.school}
            className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/35 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950">
                <GraduationCap className="h-5 w-5" style={{ color: 'var(--accent)' }} />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-white">{edu.school}</h3>
                <p className="text-sm text-zinc-300">{edu.degree}</p>
              </div>
            </div>
            <div className="font-mono text-xs text-zinc-400 sm:text-right">
              <div className="text-zinc-200">{edu.period}</div>
              <div>{edu.location}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Embedded Resume Viewer */}
      <section className="border-t border-zinc-800 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5" style={{ color: 'var(--accent)' }} />
            <h2 className="font-display text-2xl font-bold text-white">Resume Preview</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPdf((v) => !v)}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-zinc-300 hover:border-zinc-700 hover:text-white"
            >
              {showPdf ? 'Hide Preview' : 'Show Preview'}
            </button>
            <a
              href={PROFILE.resumeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold text-zinc-950"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <span>Open PDF</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {showPdf && (
          <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
            <iframe
              src={PROFILE.resumeUrl}
              title="Rounak Dey Resume PDF"
              className="h-[46rem] w-full"
            />
          </div>
        )}
      </section>
    </div>
  );
};
