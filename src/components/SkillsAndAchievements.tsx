import React, { useState } from 'react';
import { Award, ExternalLink, FileText, GraduationCap, Layers, Shield } from 'lucide-react';
import { TextScramble } from './TextScramble';
import {
  ACHIEVEMENTS,
  CORE_STRENGTHS,
  EDUCATION,
  PROFILE,
  SKILL_GROUPS,
} from '../data/portfolio';

export const SkillsAndAchievements: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showPdf, setShowPdf] = useState(false);

  const visibleGroups =
    activeCategory === 'All'
      ? SKILL_GROUPS
      : SKILL_GROUPS.filter((g) => g.category === activeCategory);

  return (
    <div className="animate-fade-up mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6">
      {/* Skills */}
      <section>
        <div
          className="flex flex-col justify-between gap-4 border-b pb-6 md:flex-row md:items-end"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">
              <TextScramble text="Skills, Ratings & Resume" triggerOnMount />
            </h1>
            <p className="mt-2 text-sm text-secondary sm:text-base">
              Core languages, backend frameworks, databases, competitive programming, and resume.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter skills by category">
            {['All', ...SKILL_GROUPS.map((g) => g.category)].map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                    active
                      ? 'accent-border accent-bg-soft text-primary font-semibold'
                      : 'surface-card text-secondary hover:text-primary'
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
            {visibleGroups.map((group, idx) => (
              <div
                key={group.category}
                className={`surface-card card-interactive animate-pop-in stagger-${(idx % 6) + 1} rounded-xl border p-5`}
              >
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider accent-text">
                  <Layers className="h-3.5 w-3.5" />
                  <span>{group.category}</span>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="elevated-box rounded border px-2.5 py-1 font-mono text-xs text-primary"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="surface-card rounded-xl border p-6 lg:col-span-4">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider accent-text">
              <Shield className="h-3.5 w-3.5" />
              <span>Core Strengths</span>
            </div>
            <h2 className="font-display mt-2 text-lg font-bold text-primary">
              What I optimize for.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-secondary">
              {PROFILE.aboutParagraphs[0]}
            </p>
            <ul className="mt-4 space-y-2">
              {CORE_STRENGTHS.map((strength) => (
                <li key={strength} className="flex items-start gap-2 text-sm text-primary">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                  <span>{strength}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Achievements & Education */}
      <section className="border-t pt-10" style={{ borderColor: 'var(--border-subtle)' }}>
        <h2 className="font-display text-2xl font-bold text-primary">
          Achievements &amp; Education
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ACHIEVEMENTS.map((item, idx) => (
            <div
              key={item.title}
              className={`surface-card card-interactive animate-pop-in stagger-${idx + 1} rounded-xl border p-5`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-secondary">{item.title}</span>
                <Award className="h-4 w-4 accent-text" />
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-primary">
                <TextScramble text={item.metric} />
              </div>
              <span className="elevated-box mt-1.5 inline-block rounded border px-2 py-0.5 font-mono text-xs accent-text">
                {item.badge}
              </span>
              <p className="mt-3 text-xs leading-relaxed text-secondary">{item.detail}</p>
            </div>
          ))}
        </div>

        {EDUCATION.map((edu) => (
          <div
            key={edu.school}
            className="surface-card mt-5 flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-4">
              <div className="elevated-box flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border">
                <GraduationCap className="h-5 w-5 accent-text" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-primary">{edu.school}</h3>
                <p className="text-sm text-secondary">{edu.degree}</p>
              </div>
            </div>
            <div className="font-mono text-xs text-secondary sm:text-right">
              <div className="text-primary">{edu.period}</div>
              <div>{edu.location}</div>
            </div>
          </div>
        ))}
      </section>

      {/* On-demand Resume Viewer */}
      <section className="border-t pt-10" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 accent-text" />
            <div>
              <h2 className="font-display text-2xl font-bold text-primary">Resume PDF</h2>
              <p className="font-mono text-xs text-secondary">
                Last updated {PROFILE.resumeUpdated}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={showPdf}
              onClick={() => setShowPdf((v) => !v)}
              className="surface-card rounded-lg border px-3.5 py-2 font-mono text-xs text-primary transition hover:border-current"
            >
              {showPdf ? 'Hide Inline Preview' : 'Preview PDF Inline'}
            </button>
            <a
              href={PROFILE.resumeUrl}
              target="_blank"
              rel="noreferrer"
              className="accent-bg btn-press btn-liquid inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono text-xs font-semibold transition hover:opacity-90"
            >
              <span>Open / Download PDF</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {showPdf && (
          <div className="surface-card mt-4 overflow-hidden rounded-xl border">
            <div
              className="elevated-box flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs text-secondary"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span>Inline viewer (on mobile browsers, use Open / Download PDF above)</span>
              <a
                href={PROFILE.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="accent-text font-mono hover:underline"
              >
                Open directly ↗
              </a>
            </div>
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
