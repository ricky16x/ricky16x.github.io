import React, { useState } from 'react';
import {
  Layers,
  Terminal,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Cpu,
} from 'lucide-react';
import { GitHubIcon } from './Icons';
import { PROJECTS, Project } from '../data/portfolio';

interface ProjectsSectionProps {
  onOpenTerminal: (initialCmd?: string) => void;
}

const CATEGORIES = [
  'All',
  'Distributed Systems',
  'Systems & Storage',
  'Security & Networking',
  'OOP & Simulation',
] as const;

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({ onOpenTerminal }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [expandedArchId, setExpandedArchId] = useState<string | null>('deferra');

  const visibleProjects =
    selectedCategory === 'All'
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === selectedCategory);

  const toggleArch = (id: string) => {
    setExpandedArchId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="projects" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 md:flex-row md:items-end">
        <div>
          <div className="font-mono text-xs font-semibold uppercase tracking-widest accent-text">
            // Featured Engineering
          </div>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Projects built from first principles.
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-400 sm:text-base">
            From an 8-service BNPL distributed ledger and a 79K req/s Redis-compatible store in Go
            to an X25519/AES-256-GCM encrypted chat server in C++17. Inspect any architecture
            pipeline below.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                  active
                    ? 'accent-border accent-bg-soft text-white'
                    : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8 space-y-6">
        {visibleProjects.map((project: Project) => {
          const isArchOpen = expandedArchId === project.id;

          return (
            <article
              key={project.id}
              className="group rounded-2xl border border-slate-800/90 bg-[#0b0f17]/90 p-6 transition hover:border-slate-700"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-md border border-slate-800 bg-slate-950 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider accent-text">
                      {project.category}
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      {project.startDate === project.endDate
                        ? project.startDate
                        : `${project.startDate} – ${project.endDate}`}
                    </span>
                  </div>

                  <h3 className="font-display mt-3 text-2xl font-bold text-white">
                    {project.name}{' '}
                    <span className="font-normal text-slate-400">— {project.tagline}</span>
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                    {project.description}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenTerminal(`project ${project.id}`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 font-mono text-xs text-slate-300 transition hover:border-slate-600 hover:text-white"
                  >
                    <Terminal className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    <span>Inspect CLI</span>
                  </button>

                  <a
                    href={project.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:border-slate-500 hover:bg-slate-800"
                  >
                    <GitHubIcon className="h-3.5 w-3.5" />
                    <span>GitHub</span>
                  </a>
                </div>
              </div>

              {/* Telemetry Metrics Strip */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {project.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2.5"
                  >
                    <div className="font-mono text-[11px] uppercase text-slate-500">{m.label}</div>
                    <div className="mt-0.5 font-display text-lg font-bold text-white">
                      {m.value}
                    </div>
                    {m.detail && (
                      <div className="font-mono text-[11px] text-slate-400">{m.detail}</div>
                    )}
                  </div>
                ))}
              </div>

              {/* Features & Stack */}
              <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <ul className="space-y-2 lg:col-span-8">
                  {project.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-300"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: 'var(--secondary-accent)' }}
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-col justify-between gap-4 lg:col-span-4">
                  <div className="flex flex-wrap gap-1.5">
                    {project.stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1 font-mono text-xs text-slate-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleArch(project.id)}
                    className="inline-flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 font-mono text-xs text-slate-300 transition hover:border-slate-600 hover:text-white"
                  >
                    <span className="flex items-center gap-2">
                      <Layers className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                      <span>{isArchOpen ? 'Hide' : 'View'} Architecture Pipeline</span>
                    </span>
                    {isArchOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                </div>
              </div>

              {/* Expandable Architecture Pipeline */}
              {isArchOpen && (
                <div className="mt-5 rounded-xl border border-slate-800/90 bg-slate-950/80 p-4">
                  <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-slate-400">
                    <Cpu className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    <span>Internal Request &amp; Data Flow</span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                    {project.architecture.map((step) => (
                      <div
                        key={step.title}
                        className="rounded-lg border border-slate-800/80 bg-[#0b0f17] p-3"
                      >
                        <div className="font-mono text-xs font-semibold accent-text">
                          {step.title}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                          {step.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                  {project.notes && (
                    <div className="mt-3 border-t border-slate-800/80 pt-2.5 font-mono text-[11px] text-slate-400">
                      Note: {project.notes}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
