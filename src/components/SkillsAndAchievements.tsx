import React, { useState } from 'react';
import { Award, GraduationCap, Layers, Shield } from 'lucide-react';
import {
  ACHIEVEMENTS,
  CORE_STRENGTHS,
  EDUCATION,
  PROFILE,
  SKILL_GROUPS,
} from '../data/portfolio';

export const SkillsAndAchievements: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const visibleGroups =
    activeCategory === 'All'
      ? SKILL_GROUPS
      : SKILL_GROUPS.filter((g) => g.category === activeCategory);

  return (
    <>
      {/* Skills & About Matrix */}
      <section id="skills" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 md:flex-row md:items-end">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-widest accent-text">
              // Technical Arsenal
            </div>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Systems-first engineering stack.
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', ...SKILL_GROUPS.map((g) => g.category)].map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                    active
                      ? 'accent-border accent-bg-soft text-white'
                      : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Skill Groups */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {visibleGroups.map((group) => (
              <div
                key={group.category}
                className="rounded-2xl border border-slate-800/90 bg-[#0b0f17] p-5"
              >
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider accent-text">
                  <Layers className="h-3.5 w-3.5" />
                  <span>{group.category}</span>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1 font-mono text-xs text-slate-200 transition hover:border-slate-600"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Core Strengths & About */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0b0f17] p-6 lg:col-span-4">
            <div>
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider accent-text">
                <Shield className="h-3.5 w-3.5" />
                <span>Core Strengths</span>
              </div>
              <h3 className="font-display mt-2 text-xl font-bold text-white">
                What I optimize for.
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                {PROFILE.aboutParagraphs[0]}
              </p>
              <ul className="mt-4 space-y-2.5">
                {CORE_STRENGTHS.map((strength) => (
                  <li key={strength} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                    <span>{strength}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Achievements & Education */}
      <section
        id="achievements"
        className="border-t border-slate-800/70 bg-[#090d14] py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="border-b border-slate-800/80 pb-6">
            <div className="font-mono text-xs font-semibold uppercase tracking-widest accent-text">
              // Recognition &amp; Education
            </div>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Competitive programming, research &amp; academics.
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ACHIEVEMENTS.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-800/90 bg-[#0b0f17] p-5 transition hover:border-slate-700"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-slate-400">{item.title}</span>
                  <Award className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                </div>
                <div className="mt-2 font-display text-2xl font-bold text-white">
                  {item.metric}
                </div>
                <span className="mt-1.5 inline-block rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 font-mono text-[11px] accent-text">
                  {item.badge}
                </span>
                <p className="mt-3 text-xs leading-relaxed text-slate-400">{item.detail}</p>
              </div>
            ))}
          </div>

          {/* Education Banner */}
          {EDUCATION.map((edu) => (
            <div
              key={edu.school}
              className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0b0f17] p-6 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-950">
                  <GraduationCap className="h-5 w-5" style={{ color: 'var(--accent)' }} />
                </div>
                <div>
                  <div className="font-mono text-xs uppercase tracking-wider text-slate-400">
                    Education
                  </div>
                  <h3 className="font-display mt-0.5 text-lg font-bold text-white">{edu.school}</h3>
                  <p className="text-sm text-slate-300">{edu.degree}</p>
                </div>
              </div>

              <div className="text-left font-mono text-xs text-slate-400 sm:text-right">
                <div className="text-slate-200">{edu.period}</div>
                <div className="mt-0.5">{edu.location}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
};
