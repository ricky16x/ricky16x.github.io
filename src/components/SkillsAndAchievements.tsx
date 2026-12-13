import React, { useState } from 'react';
import { ExternalLink, Eye, EyeOff, GraduationCap } from 'lucide-react';
import { RouteState } from '../lib/browser';
import { AboutMe } from './AboutMe';
import { ACHIEVEMENTS, CORE_STRENGTHS, EDUCATION, LineColor, PROFILE, PROJECTS, SKILL_GROUPS } from '../data/portfolio';

const LINES: LineColor[] = ['red', 'blue', 'green', 'violet', 'orange', 'yellow'];

/** Projects whose stack names this skill. Versions are ignored, so C++20 counts as C/C++. */
const usedIn = (skill: string) => {
  const names = skill === 'C/C++' ? ['C++'] : [skill];
  return PROJECTS.filter((p) => p.stack.some((tech) => names.includes(tech.replace(/(?<=\+\+)\d+$/, ''))));
};

/** One group of skills as a line that starts at its first stop and ends at its last. */
const SkillLine: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="relative flex flex-wrap gap-x-6 gap-y-3 lg:min-h-17 lg:flex-nowrap lg:justify-between">
    <li aria-hidden="true" role="presentation" className="animate-grow-x absolute inset-x-2 top-[0.34rem] hidden h-1.5 bg-line lg:block" />
    {items.map((item, i) => {
      const projects = usedIn(item);
      return (
        <li
          key={item}
          // The end stops sit flush with the line, so it never runs past them
          className={`group relative flex items-center gap-2 lg:max-w-38 lg:flex-col lg:gap-1.5 ${
            i === 0 ? 'lg:items-start' : i === items.length - 1 ? 'lg:items-end lg:text-right' : 'lg:text-center'
          }`}
        >
          <span aria-hidden="true" className="stop transition-transform group-hover:scale-135" />
          <span className="leading-tight font-bold">{item}</span>
          {projects.length > 0 && (
            <span className="flex gap-1" title={`Used in ${projects.map((p) => p.name).join(', ')}`}>
              <span className="sr-only">Used in {projects.map((p) => p.name).join(', ')}</span>
              {projects.map((p) => (
                <span key={p.id} aria-hidden="true" className={`line-${p.line} h-2 w-2 rounded-full bg-line`} />
              ))}
            </span>
          )}
        </li>
      );
    })}
  </ul>
);

export const SkillsAndAchievements: React.FC<{ onNavigate: (route: RouteState) => void }> = ({ onNavigate }) => {
  const [showPdf, setShowPdf] = useState(false);

  return (
    <>
      <AboutMe onNavigate={onNavigate} />
      <div className="mx-auto max-w-6xl space-y-16 px-4 pt-16 pb-10 sm:px-6">
        <section>
          <h2 className="text-3xl">Skills</h2>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-secondary">
            Dots show where I’ve used it:
            {PROJECTS.map((p) => (
              <span key={p.id} className={`line-${p.line} inline-flex items-center gap-1.5 font-bold text-primary`}>
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-line" /> {p.name}
              </span>
            ))}
          </p>
          <div className="surface-card mt-5 space-y-8 rounded-[2rem] border p-5 sm:p-8 lg:space-y-5 lg:p-10">
            {SKILL_GROUPS.map((group, i) => (
              <div key={group.category} className={`line-${LINES[i % LINES.length]} grid gap-x-8 gap-y-3 lg:grid-cols-[11rem_1fr]`}>
                <h3 className="text-lg leading-tight accent-text">{group.category}</h3>
                <SkillLine items={group.items} />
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
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {ACHIEVEMENTS.map((item, i) => (
              <div
                key={item.title}
                className={`line-${LINES[i]} ticket animate-pop-in surface-card transition-transform hover:-translate-y-1 hover:-rotate-1`}
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <div className="flex h-[5.6rem] flex-col justify-center border-t-4 accent-border px-5">
                  <p className="text-sm font-bold text-secondary">{item.title}</p>
                  <p className="text-3xl font-black">{item.metric}</p>
                </div>
                <div className="border-t border-dashed border-strong px-5 pt-4 pb-5">
                  <p className="font-bold accent-text">{item.badge}</p>
                  <p className="mt-1 text-sm leading-relaxed text-secondary">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
          {EDUCATION.map((edu) => (
            <div key={edu.school} className="mt-8 flex flex-col gap-4 border-y border-subtle py-6 sm:flex-row sm:items-center">
              <GraduationCap className="h-8 w-8 shrink-0 accent-text" />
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
              className="surface-card animate-pop-in mt-5 hidden h-[46rem] w-full rounded-2xl border md:block"
            />
          )}
        </section>
      </div>
    </>
  );
};
