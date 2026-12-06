import React from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, FlaskConical, Terminal } from 'lucide-react';
import { GitHubIcon } from './Icons';
import { Project, PROJECTS } from '../data/portfolio';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { CipherChatPlayground, DeferraPlayground, TickrPlayground, VerdisPlayground } from './Playgrounds';
import { RouteLink } from './RouteLink';
import { RouteState } from '../lib/browser';

interface ProjectsSectionProps {
  selectedProjectId?: string;
  selectedCategory?: string;
  onNavigate: (route: RouteState) => void;
  onOpenTerminal: (initialCmd?: string) => void;
}

const CATEGORIES: string[] = ['All', ...new Set(PROJECTS.map((p) => p.category))];

const PLAYGROUNDS: Record<string, { title: string; hint: string; Component: React.FC }> = {
  tickr: {
    title: 'Try the matching engine',
    hint: 'Place an order and watch it fill against the book, or wait in line for a better price.',
    Component: TickrPlayground,
  },
  deferra: {
    title: 'Try a loan application',
    hint: 'Move the sliders to see the credit decision and the exact instalments.',
    Component: DeferraPlayground,
  },
  'verdis-go': {
    title: 'Try the data store',
    hint: 'Send a command and see which of the 16 shards handles the key.',
    Component: VerdisPlayground,
  },
  cipherchat: {
    title: 'Try the encryption',
    hint: 'Type a message. Your browser encrypts it for real and shows the bytes that would be sent.',
    Component: CipherChatPlayground,
  },
};

const years = (p: Project) => (p.startDate === p.endDate ? p.startDate : `${p.startDate}–${p.endDate}`);

const ProjectCard: React.FC<{ project: Project; index: number; onNavigate: (r: RouteState) => void }> = ({
  project,
  index,
  onNavigate,
}) => (
  <RouteLink
    to={{ page: 'projects', projectId: project.id }}
    onNavigate={onNavigate}
    className={`line-${project.line} surface-card lift animate-pop-in group flex flex-col overflow-hidden rounded-3xl border-2`}
    style={{ animationDelay: `${index * 60}ms` }}
  >
    <div className="relative flex h-20 items-center bg-line px-6">
      <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 bg-surface/55" />
      <span aria-hidden="true" className="relative flex w-full justify-between">
        {project.architecture.map((s) => (
          <span key={s.title} className="stop h-6! w-6! border-surface! bg-line!" />
        ))}
      </span>
      <span
        aria-hidden="true"
        className="absolute left-5 h-5 w-14 rounded-full border-3 border-surface bg-primary transition-[left] duration-1000 ease-[cubic-bezier(0.5,0,0.1,1)] group-hover:left-[calc(100%-4.75rem)] group-focus-visible:left-[calc(100%-4.75rem)]"
      />
    </div>
    <div className="flex flex-1 flex-col p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-2xl">{project.name}</h2>
        <span className="text-sm text-secondary">{years(project)}</span>
      </div>
      <p className="mt-0.5 font-bold accent-text">{project.tagline}</p>
      <p className="mt-2 text-secondary">{project.summary}</p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        {project.metrics.slice(0, 3).map((m) => (
          <span key={m.label}>
            <span className="block text-lg font-extrabold">{m.value}</span>
            <span className="block text-sm text-secondary">{m.label}</span>
          </span>
        ))}
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-sm font-bold">
        <span className="inline-flex items-center gap-1.5 accent-text">
          {PLAYGROUNDS[project.id] && (
            <>
              <FlaskConical className="h-4 w-4" /> Has a live demo
            </>
          )}
        </span>
        <span className="inline-flex items-center gap-1.5">
          Open <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </div>
  </RouteLink>
);

const ProjectDetail: React.FC<{ project: Project } & Pick<ProjectsSectionProps, 'onNavigate' | 'onOpenTerminal'>> = ({
  project,
  onNavigate,
  onOpenTerminal,
}) => {
  const playground = PLAYGROUNDS[project.id];
  const at = PROJECTS.indexOf(project);
  const prev = PROJECTS[(at - 1 + PROJECTS.length) % PROJECTS.length];
  const next = PROJECTS[(at + 1) % PROJECTS.length];

  return (
    <article className={`line-${project.line} mx-auto max-w-6xl px-4 py-8 sm:px-6`}>
      <RouteLink
        to={{ page: 'projects' }}
        onNavigate={onNavigate}
        className="inline-flex items-center gap-2 py-1 font-bold accent-text hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> All projects
      </RouteLink>

      <header className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-5xl font-black! sm:text-7xl">{project.name}</h1>
          <div aria-hidden="true" className="rail animate-grow-x mt-3 h-2.5 w-full max-w-md" />
          <p className="mt-4 text-xl font-bold sm:text-2xl">{project.tagline}</p>
          <p className="mt-2 leading-relaxed text-secondary">{project.description}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {project.demo && (
            <a href={project.demo} target="_blank" rel="noreferrer" className="btn btn-primary">
              <ExternalLink className="h-4 w-4" /> Play it
            </a>
          )}
          <a href={project.github} target="_blank" rel="noreferrer" className={`btn ${project.demo ? '' : 'btn-primary'}`}>
            <GitHubIcon /> {project.githubLabel ?? 'View code'}
          </a>
          <button
            type="button"
            onClick={() => onOpenTerminal(`project ${project.id}`)}
            aria-label={`Show ${project.name} in the terminal`}
            title="Show in terminal"
            className="btn px-3!"
          >
            <Terminal className="h-4 w-4" />
          </button>
        </div>
      </header>

      <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {project.metrics.map((m, i) => (
          <div
            key={m.label}
            className="animate-pop-in flex flex-col rounded-2xl accent-bg-soft p-4"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <dt className="order-2 mt-1 text-sm font-bold">{m.label}</dt>
            <dd className="text-xl font-extrabold accent-text sm:text-2xl">{m.value}</dd>
            {m.detail && <dd className="order-3 text-sm text-secondary">{m.detail}</dd>}
          </div>
        ))}
      </dl>

      {playground && (
        <section className="mt-12">
          <h2 className="text-3xl">{playground.title}</h2>
          <p className="mt-1 mb-4 text-secondary">{playground.hint}</p>
          <playground.Component />
        </section>
      )}

      <section className="mt-12">
        <h2 className="mb-4 text-3xl">How it works</h2>
        <ArchitectureDiagram steps={project.architecture} />
      </section>

      <section className="mt-12 grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div>
          <h2 className="text-3xl">What I built</h2>
          <ul className="mt-4 space-y-3">
            {project.features.map((feature) => (
              <li key={feature} className="flex items-start gap-3 leading-relaxed">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full accent-bg">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                {feature}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-3xl">Built with</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {project.stack.map((tech) => (
              <span key={tech} className="chip">{tech}</span>
            ))}
          </div>
        </div>
      </section>

      <nav aria-label="Other projects" className="mt-14 grid gap-3 sm:grid-cols-2">
        {[{ p: prev, back: true }, { p: next, back: false }].map(({ p, back }) => (
          <RouteLink
            key={p.id}
            to={{ page: 'projects', projectId: p.id }}
            onNavigate={onNavigate}
            className={`line-${p.line} surface-card lift flex items-center gap-4 rounded-2xl border-2 p-4 ${back ? '' : 'flex-row-reverse text-right'}`}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full accent-bg">
              {back ? <ArrowLeft className="h-5 w-5" /> : <ArrowRight className="h-5 w-5" />}
            </span>
            <span>
              <span className="block text-sm text-secondary">{back ? 'Previous' : 'Next'}</span>
              <span className="block text-lg font-extrabold">{p.name}</span>
            </span>
          </RouteLink>
        ))}
      </nav>
    </article>
  );
};

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  selectedProjectId,
  selectedCategory = 'All',
  onNavigate,
  onOpenTerminal,
}) => {
  const selected = PROJECTS.find((p) => p.id === selectedProjectId);
  if (selected) return <ProjectDetail project={selected} onNavigate={onNavigate} onOpenTerminal={onOpenTerminal} />;

  const category = CATEGORIES.includes(selectedCategory) ? selectedCategory : 'All';
  const visible = category === 'All' ? PROJECTS : PROJECTS.filter((p) => p.category === category);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-5xl font-black! sm:text-6xl">Projects</h1>
      <p className="mt-3 max-w-2xl text-lg text-secondary">
        Four of these have a working demo you can play with right on the page.
      </p>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter projects by category">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => onNavigate({ page: 'projects', category: c === 'All' ? undefined : c })}
            className="chip"
          >
            {c}
          </button>
        ))}
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {visible.map((project, i) => (
          <ProjectCard key={project.id} project={project} index={i} onNavigate={onNavigate} />
        ))}
      </div>
    </section>
  );
};
