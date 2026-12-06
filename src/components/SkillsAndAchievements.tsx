import React, { useState } from 'react';
import { ExternalLink, Eye, EyeOff, GraduationCap } from 'lucide-react';
import { ACHIEVEMENTS, CORE_STRENGTHS, EDUCATION, LineColor, PROFILE, SKILL_GROUPS } from '../data/portfolio';

const LINES: LineColor[] = ['red', 'blue', 'green', 'violet', 'orange', 'yellow'];

export const SkillsAndAchievements: React.FC = () => {
  const [showPdf, setShowPdf] = useState(false);

  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-10 sm:px-6">
      <section>
        <h1 className="text-5xl font-black! sm:text-6xl">Skills &amp; resume</h1>
        <p className="mt-3 max-w-2xl text-lg text-secondary">{PROFILE.aboutParagraphs[0]}</p>

        <div className="surface-card mt-8 space-y-7 rounded-3xl border-2 p-5 sm:p-8">
          {SKILL_GROUPS.map((group, i) => (
            <div key={group.category} className={`line-${LINES[i % LINES.length]} grid gap-3 md:grid-cols-[13rem_1fr] md:items-start`}>
              <h2 className="rounded-xl accent-bg px-3.5 py-2 text-base! font-bold! tracking-normal!">{group.category}</h2>
              <ul className="flex flex-wrap gap-y-4">
                {group.items.map((item, idx) => (
                  <li
                    key={item}
                    className="animate-pop-in group relative pt-7 pr-7"
                    style={{ animationDelay: `${i * 70 + idx * 50}ms` }}
                  >
                    <span aria-hidden="true" className="absolute top-2 right-0 left-0 h-1.5 bg-line" />
                    <span aria-hidden="true" className="stop absolute top-[0.15rem] left-0 transition-transform group-hover:scale-135" />
                    <span className="font-bold">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-x-10 gap-y-5 lg:grid-cols-[1fr_2fr]">
        <h2 className="text-3xl">What I focus on</h2>
        <ul className="space-y-3 text-lg">
          {CORE_STRENGTHS.map((strength, i) => (
            <li key={strength} className={`line-${LINES[i % LINES.length]} flex items-start gap-3 leading-snug`}>
              <span aria-hidden="true" className="stop mt-0.5" />
              {strength}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-3xl">Achievements &amp; education</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ACHIEVEMENTS.map((item, i) => (
            <div
              key={item.title}
              className={`line-${LINES[i]} ticket animate-pop-in surface-card transition-transform hover:-translate-y-1 hover:-rotate-1`}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <div className="flex h-[5.6rem] flex-col justify-center accent-bg px-5">
                <p className="text-sm font-bold">{item.title}</p>
                <p className="text-2xl font-black">{item.metric}</p>
              </div>
              <div className="border-t-2 border-dashed border-strong px-5 pt-4 pb-5">
                <p className="font-bold accent-text">{item.badge}</p>
                <p className="mt-1 text-sm leading-relaxed text-secondary">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
        {EDUCATION.map((edu) => (
          <div key={edu.school} className="surface-card mt-5 flex flex-col gap-4 rounded-3xl border-2 p-5 sm:flex-row sm:items-center">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full accent-bg">
              <GraduationCap className="h-6 w-6" />
            </span>
            <div className="flex-1">
              <h3 className="text-lg">{edu.school}</h3>
              <p className="text-secondary">{edu.degree}</p>
            </div>
            <p className="sm:text-right">
              <span className="block font-bold">{edu.period}</span>
              <span className="text-sm text-secondary">{edu.location}</span>
            </p>
          </div>
        ))}
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl">Resume</h2>
            <p className="text-secondary">Updated {PROFILE.resumeUpdated}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-expanded={showPdf} onClick={() => setShowPdf((v) => !v)} className="btn hidden md:inline-flex">
              {showPdf ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showPdf ? 'Hide preview' : 'Preview here'}
            </button>
            <a href={PROFILE.resumeUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
              Open PDF <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
        {showPdf && (
          <iframe
            src={PROFILE.resumeUrl}
            title="Rounak Dey's resume"
            className="surface-card animate-pop-in mt-5 hidden h-[46rem] w-full rounded-2xl border-2 md:block"
          />
        )}
      </section>
    </div>
  );
};
