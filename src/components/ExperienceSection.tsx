import React from 'react';
import { Briefcase, FlaskConical, CheckCircle2, MapPin, Calendar } from 'lucide-react';
import { EXPERIENCES } from '../data/portfolio';
import { TextScramble } from './TextScramble';

export const ExperienceSection: React.FC = () => {
  return (
    <section className="animate-fade-up mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">
          <TextScramble text="Experience & Research" triggerOnMount />
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-secondary sm:text-base">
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
              className={`surface-card card-interactive animate-pop-in stagger-${idx + 1} flex flex-col justify-between rounded-xl border p-6`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="elevated-box inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-xs uppercase tracking-wider accent-text">
                    <Icon className="h-3.5 w-3.5" />
                    <span>{exp.badge}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-secondary">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{exp.period}</span>
                  </span>
                </div>

                <h2 className="font-display mt-4 text-xl font-bold text-primary">
                  <TextScramble text={exp.role} />
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-secondary">
                  <span className="font-medium text-primary">{exp.org}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {exp.location}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-secondary">{exp.summary}</p>

                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {exp.metrics.map((m) => (
                    <div key={m.label} className="elevated-box metric-pop rounded-lg border px-3 py-2">
                      <div className="font-mono text-xs uppercase text-secondary">{m.label}</div>
                      <div className="mt-0.5 font-display text-base font-bold text-primary">
                        {m.value}
                      </div>
                      {m.detail && (
                        <div className="font-mono text-xs text-secondary">{m.detail}</div>
                      )}
                    </div>
                  ))}
                </div>

                <ul className="mt-5 space-y-2.5">
                  {exp.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-primary"
                    >
                      <CheckCircle2 className="secondary-accent-text mt-0.5 h-4 w-4 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className="mt-6 flex flex-wrap gap-1.5 border-t pt-4"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {exp.stack.map((tech) => (
                  <span
                    key={tech}
                    className="elevated-box rounded border px-2.5 py-1 font-mono text-xs text-primary"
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
