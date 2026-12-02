import React, { useState } from 'react';
import {
  Layers,
  Terminal,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Cpu,
  ExternalLink,
} from 'lucide-react';
import { GitHubIcon } from './Icons';
import { PROJECTS, Project } from '../data/portfolio';
import {
  CipherChatPlayground,
  DeferraPlayground,
  TickrPlayground,
  VerdisPlayground,
} from './Playgrounds';

interface ProjectsSectionProps {
  onOpenTerminal: (initialCmd?: string) => void;
}

const CATEGORIES = [
  'All',
  'Distributed Systems',
  'Systems & Storage',
  'Security & Networking',
  'OOP & Simulation',
  'Games & Interactive',
] as const;

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({ onOpenTerminal }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [expandedArchId, setExpandedArchId] = useState<string | null>(null);

  const visibleProjects =
    selectedCategory === 'All'
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === selectedCategory);

  const toggleArch = (id: string) => {
    setExpandedArchId((prev) => (prev === id ? null : id));
  };

  return (
    <section className="animate-fade-up mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-800 pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Projects &amp; Interactive Labs
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400 sm:text-base">
            Explore interactive systems labs, inspect the engineering behind each project, and play
            Delhi-Exe in your browser.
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
                className={`rounded-md border px-3 py-1.5 font-mono text-xs transition ${
                  active
                    ? 'accent-border accent-bg-soft text-white'
                    : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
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
              className="card-flashy rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 backdrop-blur"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded border border-zinc-800 bg-zinc-950 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider accent-text">
                      {project.category}
                    </span>
                    {(project.startDate || project.endDate) && (
                      <span className="font-mono text-xs text-zinc-500">
                        {project.startDate === project.endDate
                          ? project.startDate
                          : `${project.startDate ?? ''} – ${project.endDate ?? ''}`}
                      </span>
                    )}
                  </div>

                  <h2 className="font-display mt-3 text-2xl font-bold text-white">
                    {project.name}{' '}
                    <span className="font-normal text-zinc-400">— {project.tagline}</span>
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
                    {project.description}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenTerminal(`project ${project.id}`)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-mono text-xs text-zinc-300 transition hover:border-zinc-600 hover:text-white"
                  >
                    <Terminal className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    <span>Inspect CLI</span>
                  </button>

                  {project.demo && (
                    <a
                      href={project.demo}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-200 transition hover:border-cyan-400 hover:bg-cyan-500/20"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Play live</span>
                    </a>
                  )}

                  {project.github && (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:border-zinc-500 hover:bg-zinc-800"
                    >
                      <GitHubIcon className="h-3.5 w-3.5" />
                      <span>GitHub</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Metrics Strip */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {project.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3.5 py-2.5"
                  >
                    <div className="font-mono text-[11px] uppercase text-zinc-500">{m.label}</div>
                    <div className="mt-0.5 font-display text-lg font-bold text-white">
                      {m.value}
                    </div>
                    {m.detail && (
                      <div className="font-mono text-[11px] text-zinc-400">{m.detail}</div>
                    )}
                  </div>
                ))}
              </div>

              {/* Interactive Playground for flagship systems */}
              {project.id === 'tickr' && (
                <div className="mt-5">
                  <TickrPlayground />
                </div>
              )}
              {project.id === 'deferra' && (
                <div className="mt-5">
                  <DeferraPlayground />
                </div>
              )}
              {project.id === 'verdis-go' && (
                <div className="mt-5">
                  <VerdisPlayground />
                </div>
              )}
              {project.id === 'cipherchat' && (
                <div className="mt-5">
                  <CipherChatPlayground />
                </div>
              )}

              {/* Features & Stack */}
              <div className="mt-5 grid gap-6 lg:grid-cols-12">
                <ul className="space-y-2 lg:col-span-8">
                  {project.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-300"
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
                        className="rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1 font-mono text-xs text-zinc-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  {project.architecture.length > 0 && (
                    <button
                      type="button"
                      onClick={() => toggleArch(project.id)}
                      className="inline-flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-mono text-xs text-zinc-300 transition hover:border-zinc-600 hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <Layers className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                        <span>{isArchOpen ? 'Hide' : 'View'} Architecture Steps</span>
                      </span>
                      {isArchOpen ? (
                        <ChevronUp className="h-4 w-4 text-zinc-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-zinc-400" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {isArchOpen && (
                <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                  <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-400">
                    <Cpu className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    <span>Internal Request &amp; Data Flow</span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                    {project.architecture.map((step) => (
                      <div
                        key={step.title}
                        className="rounded border border-zinc-800/80 bg-zinc-900/50 p-3"
                      >
                        <div className="font-mono text-xs font-semibold accent-text">
                          {step.title}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                          {step.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
