import React, { useState } from 'react';
import {
  Layers,
  Terminal,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Cpu,
  ArrowLeft,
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
import { RouteState } from '../lib/browser';

interface ProjectsSectionProps {
  selectedProjectId?: string;
  selectedCategory?: string;
  onNavigate: (route: RouteState) => void;
  onOpenTerminal: (initialCmd?: string) => void;
}

const CATEGORIES = [
  'All',
  'Distributed Systems',
  'Systems & Storage',
  'Security & Networking',
  'OOP & Simulation',
] as const;

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  selectedProjectId,
  selectedCategory = 'All',
  onNavigate,
  onOpenTerminal,
}) => {
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(
    selectedProjectId ?? 'tickr'
  );
  const [expandedArchId, setExpandedArchId] = useState<string | null>(null);

  const activeCategory = CATEGORIES.includes(selectedCategory as (typeof CATEGORIES)[number])
    ? selectedCategory
    : 'All';

  const visibleProjects = selectedProjectId
    ? PROJECTS.filter((p) => p.id === selectedProjectId)
    : activeCategory === 'All'
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === activeCategory);

  const handleCategorySelect = (category: string) => {
    onNavigate({
      page: 'projects',
      category: category === 'All' ? undefined : category,
    });
  };

  const handleLinkClick = (e: React.MouseEvent, target: RouteState) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <section className="animate-fade-up mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div
        className="flex flex-col justify-between gap-4 border-b pb-6 md:flex-row md:items-end"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          {selectedProjectId && (
            <a
              href="#/projects"
              onClick={(e) => handleLinkClick(e, { page: 'projects' })}
              className="mb-3 inline-flex items-center gap-1.5 font-mono text-xs accent-text hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Projects</span>
            </a>
          )}
          <h1 className="font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            Projects &amp; Interactive Labs
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary sm:text-base">
            Compact overview of systems work. Expand any project to inspect its architecture flow
            or run its in-browser simulation.
          </p>
        </div>

        {!selectedProjectId && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter projects by category">
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleCategorySelect(category)}
                  className={`rounded-md border px-3 py-1.5 font-mono text-xs transition ${
                    active
                      ? 'accent-border accent-bg-soft text-primary font-semibold'
                      : 'surface-card text-secondary hover:text-primary'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Compact Grid when browsing all, full detail when expanded or deep-linked */}
      <div className={`mt-8 grid gap-4 ${selectedProjectId ? 'grid-cols-1' : 'md:grid-cols-2'}`}>
        {visibleProjects.map((project: Project) => {
          const isExpanded = Boolean(selectedProjectId) || expandedProjectId === project.id;
          const isArchOpen = expandedArchId === project.id;

          return (
            <article
              key={project.id}
              className={`surface-card card-interactive rounded-xl border p-5 ${
                isExpanded && !selectedProjectId ? 'md:col-span-2' : ''
              }`}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="elevated-box rounded border px-2 py-0.5 font-mono text-xs uppercase tracking-wider accent-text">
                      {project.category}
                    </span>
                    <span className="font-mono text-xs text-secondary">
                      {project.startDate === project.endDate
                        ? project.startDate
                        : `${project.startDate} – ${project.endDate}`}
                    </span>
                  </div>

                  <h2 className="font-display mt-2.5 text-xl font-bold text-primary sm:text-2xl">
                    <a
                      href={`#/projects/${project.id}`}
                      onClick={(e) =>
                        handleLinkClick(e, { page: 'projects', projectId: project.id })
                      }
                      className="hover:underline"
                    >
                      {project.name}
                    </a>{' '}
                    <span className="font-normal text-secondary">— {project.tagline}</span>
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-secondary">
                    {isExpanded ? project.description : project.summary}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenTerminal(`project ${project.id}`)}
                    className="elevated-box inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs text-primary transition hover:border-current"
                  >
                    <Terminal className="h-3.5 w-3.5 accent-text" />
                    <span>CLI</span>
                  </button>

                  <a
                    href={project.github}
                    target="_blank"
                    rel="noreferrer"
                    className="elevated-box inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold text-primary transition hover:border-current"
                  >
                    <GitHubIcon className="h-3.5 w-3.5" />
                    <span>{project.githubLabel ?? 'GitHub'}</span>
                  </a>

                  {project.demo && (
                    <a
                      href={project.demo}
                      target="_blank"
                      rel="noreferrer"
                      className="elevated-box inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold accent-text transition hover:border-current"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Live</span>
                    </a>
                  )}

                  {!selectedProjectId && (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedProjectId((prev) => (prev === project.id ? null : project.id))
                      }
                      className="accent-bg inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition hover:opacity-90"
                    >
                      <span>{isExpanded ? 'Collapse' : 'Inspect'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Compact Metrics Strip */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {project.metrics.map((m) => (
                  <div key={m.label} className="elevated-box rounded-lg border px-3 py-2">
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

              {isExpanded && (
                <div className="animate-expand-in mt-5 space-y-5 border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
                  {project.id === 'tickr' && <TickrPlayground />}
                  {project.id === 'deferra' && <DeferraPlayground />}
                  {project.id === 'verdis-go' && <VerdisPlayground />}
                  {project.id === 'cipherchat' && <CipherChatPlayground />}

                  <div className="grid gap-5 lg:grid-cols-12">
                    <ul className="space-y-2 lg:col-span-8">
                      {project.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-primary"
                        >
                          <CheckCircle2 className="secondary-accent-text mt-0.5 h-4 w-4 shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-col justify-between gap-4 lg:col-span-4">
                      <div className="flex flex-wrap gap-1.5">
                        {project.stack.map((tech) => (
                          <span
                            key={tech}
                            className="elevated-box rounded border px-2.5 py-1 font-mono text-xs text-primary"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        aria-expanded={isArchOpen}
                        onClick={() =>
                          setExpandedArchId((prev) => (prev === project.id ? null : project.id))
                        }
                        className="elevated-box inline-flex items-center justify-between rounded-lg border px-3.5 py-2 font-mono text-xs text-primary transition hover:border-current"
                      >
                        <span className="flex items-center gap-2">
                          <Layers className="h-3.5 w-3.5 accent-text" />
                          <span>{isArchOpen ? 'Hide' : 'View'} Architecture Flow</span>
                        </span>
                        {isArchOpen ? (
                          <ChevronUp className="h-4 w-4 text-secondary" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-secondary" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isArchOpen && (
                    <div className="elevated-box animate-expand-in rounded-lg border p-4">
                      <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-secondary">
                        <Cpu className="h-3.5 w-3.5 accent-text" />
                        <span>Internal Request &amp; Data Flow</span>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                        {project.architecture.map((step) => (
                          <div key={step.title} className="surface-card rounded border p-3">
                            <div className="font-mono text-xs font-semibold accent-text">
                              {step.title}
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-secondary">
                              {step.detail}
                            </p>
                          </div>
                        ))}
                      </div>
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
