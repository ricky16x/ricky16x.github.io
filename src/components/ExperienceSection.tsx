import React from 'react';
import { Briefcase, FlaskConical, CheckCircle2, MapPin, Calendar } from 'lucide-react';
import { EXPERIENCES } from '../data/portfolio';

export const ExperienceSection: React.FC = () => {
  return (
    <section className="animate-fade-up mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="border-b border-zinc-800 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Experience &amp; Research
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400 sm:text-base">
          Shipping Java/Spring Boot APIs and PostgreSQL optimizations in industry alongside
          real-device Android malware research at IIIT Delhi.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {EXPERIENCES.map((exp, idx) => {
          const Icon = idx === 0 ? Briefcase : FlaskConical;
          return (
            <article
              key={exp.id}
              className="card-flashy flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 backdrop-blur"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider accent-text">
                    <Icon className="h-3.5 w-3.5" />
                    <span>{exp.badge}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400">
                    <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                    <span>{exp.period}</span>
                  </span>
                </div>

                <h2 className="font-display mt-4 text-xl font-bold text-white">{exp.role}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-zinc-400">
                  <span className="font-medium text-zinc-200">{exp.org}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                    {exp.location}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-zinc-300">{exp.summary}</p>

                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {exp.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-2"
                    >
                      <div className="font-mono text-[10px] uppercase text-zinc-500">
                        {m.label}
                      </div>
                      <div className="mt-0.5 font-display text-base font-bold text-white">
                        {m.value}
                      </div>
                      {m.detail && (
                        <div className="font-mono text-[11px] text-zinc-400">{m.detail}</div>
                      )}
                    </div>
                  ))}
                </div>

                <ul className="mt-5 space-y-2.5">
                  {exp.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-300"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: 'var(--secondary-accent)' }}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap gap-1.5 border-t border-zinc-800/80 pt-4">
                {exp.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1 font-mono text-xs text-zinc-300"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
