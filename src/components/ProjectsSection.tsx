import React, { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Gamepad2, Terminal } from 'lucide-react';
import { GitHubIcon } from './Icons';
import { COURSEWORK, OPEN_SOURCE, Project, ProjectArchitectureStep, PROJECTS, SmallWork } from '../data/portfolio';
import { Horizon } from './Horizon';
import { Schematic } from './Schematic';
import { RouteLink } from './RouteLink';
import { RouteState } from '../lib/browser';
import { Contribution, fetchContributions, pullRequestsTo } from '../lib/contributions';

// Each demo loads with the project page that shows it
const demos = () => import('./Playgrounds');
const TickrPlayground = lazy(() => import('./TickrPlayground').then((m) => ({ default: m.TickrPlayground })));
const DeferraPlayground = lazy(() => import('./DeferraPlayground').then((m) => ({ default: m.DeferraPlayground })));
const VerdisPlayground = lazy(() => demos().then((m) => ({ default: m.VerdisPlayground })));
const CipherChatPlayground = lazy(() => demos().then((m) => ({ default: m.CipherChatPlayground })));

interface ProjectsSectionProps {
  selectedProjectId?: string;
  selectedCategory?: string;
  onNavigate: (route: RouteState) => void;
  onOpenTerminal: (initialCmd?: string) => void;
}

const CATEGORIES: string[] = ['All', ...new Set(PROJECTS.map((p) => p.category))];

const PLAYGROUNDS: Record<string, { title: string; hint: string; Component: React.FC }> = {
  tickr: {
    title: 'Trade on a live market',
    hint: 'Sweep the book, wait in line, or crash the engine and watch it rebuild every order.',
    Component: TickrPlayground,
  },
  deferra: {
    title: 'Take out a loan',
    hint: 'See what each of the 15 rules thinks, then follow the loan and its ledger to the last rupee.',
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

const stepName = (title: string) => title.replace(/^\d+\.\s*/, '');

const FEATURED = ['tickr', 'deferra', 'verdis-go', 'cipherchat', 'four-by-six'];

/** A main project: a wide panel in its own colour. Every other one is mirrored. */
const FeaturedProject: React.FC<{ project: Project; mirrored: boolean; onNavigate: (r: RouteState) => void }> = ({
  project,
  mirrored,
  onNavigate,
}) => (
  <article className={`line-${project.line} tint grid items-center gap-x-10 gap-y-6 rounded-[2.5rem] p-6 sm:p-9 lg:grid-cols-12 lg:p-11`}>
    <div className={`lg:col-span-5 ${mirrored ? 'lg:order-2' : ''}`}>
      <h2 className="text-5xl sm:text-6xl">
        <RouteLink to={{ page: 'projects', projectId: project.id }} onNavigate={onNavigate} className="hover:text-accent">
          {project.name}
        </RouteLink>
      </h2>
      <p className="mt-3 text-lg leading-snug font-medium accent-text">{project.tagline}</p>
      <p className="mt-3 leading-relaxed text-secondary">{project.summary}</p>
      <p className="mt-6 flex flex-wrap items-baseline gap-x-3">
        <span className="text-4xl font-medium tracking-tighter">{project.metrics[HEADLINE[project.id]].value}</span>
        <span className="text-secondary">{project.metrics[HEADLINE[project.id]].label}</span>
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {project.demo && (
          <a href={project.demo} target="_blank" rel="noreferrer" className="btn btn-primary">
            <ExternalLink className="h-4 w-4" /> {project.demoLabel}
          </a>
        )}
        <RouteLink to={{ page: 'projects', projectId: project.id }} onNavigate={onNavigate} className={`btn ${project.demo ? '' : 'btn-primary'}`}>
          {project.demo ? 'How it works' : 'Explore and try it'} <ArrowRight className="arrow h-4 w-4" />
        </RouteLink>
        <a href={project.github} target="_blank" rel="noreferrer" aria-label={`${project.name} code on GitHub`} className="btn">
          <GitHubIcon /> Code
        </a>
      </div>
    </div>
    <div className="lg:col-span-7">
      <Schematic projectId={project.id} />
    </div>
  </article>
);

/** The figure that says most about each main project, as an index into its metrics. */
const HEADLINE: Record<string, number> = { tickr: 2, deferra: 1, 'verdis-go': 0, cipherchat: 2, 'four-by-six': 0 };

const ProjectCard: React.FC<{ project: Project; onNavigate: (r: RouteState) => void }> = ({ project, onNavigate }) => (
  <RouteLink
    to={{ page: 'projects', projectId: project.id }}
    onNavigate={onNavigate}
    className={`line-${project.line} tint lift group flex flex-col rounded-[2.5rem] p-6 sm:p-8`}
  >
    <Schematic projectId={project.id} />
    <span className="mt-5 flex items-baseline justify-between gap-3">
      <span className="text-3xl font-medium tracking-tighter">{project.name}</span>
      <span className="text-sm text-secondary">{years(project)}</span>
    </span>
    <span className="mt-1 font-medium accent-text">{project.tagline}</span>
    <span className="mt-2 leading-relaxed text-secondary">{project.summary}</span>
    <span className="mt-auto flex items-center justify-between gap-3 pt-5 text-sm font-bold">
      <span className="inline-flex items-center gap-1.5">
        {project.demo && (
          <>
            <Gamepad2 className="h-4 w-4 accent-text" /> Play it live
          </>
        )}
      </span>
      <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
    </span>
  </RouteLink>
);

/** Every step at once, along one line. */
const Steps: React.FC<{ steps: ProjectArchitectureStep[] }> = ({ steps }) => (
  <ol className="grid gap-x-8 lg:auto-cols-fr lg:grid-flow-col">
    {steps.map((step, i) => (
      <li key={step.title} className={`relative pl-9 lg:pt-9 lg:pb-0 lg:pl-0 ${i < steps.length - 1 ? 'pb-7' : ''}`}>
        {i < steps.length - 1 && (
          <span
            aria-hidden="true"
            className="absolute top-3 -bottom-1 left-[0.4rem] w-1 bg-line lg:top-[0.4rem] lg:-right-8 lg:bottom-auto lg:left-2 lg:h-1 lg:w-auto"
          />
        )}
        <span aria-hidden="true" className="stop absolute top-1 left-0 lg:top-0" />
        <h3 className="text-lg leading-snug">{stepName(step.title)}</h3>
        <p className="mt-1 leading-relaxed text-secondary">{step.detail}</p>
      </li>
    ))}
  </ol>
);

const SmallWorkList: React.FC<{ title: string; intro: string; items: SmallWork[]; line: string; children?: React.ReactNode }> = ({
  title,
  intro,
  items,
  line,
  children,
}) => (
  <section className={`line-${line} mt-14`}>
    <h2 className="text-3xl">{title}</h2>
    <p className="mt-1 text-secondary">{intro}</p>
    <ul className="mt-5 divide-y divide-subtle border-y border-subtle">
      {items.map((item) => (
        <li key={item.name}>
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="group grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[11rem_1fr_auto] sm:items-baseline"
          >
            <span className="text-lg font-extrabold group-hover:underline">{item.name}</span>
            <span className="leading-relaxed text-secondary">{item.detail}</span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold accent-text">
              {item.status} <ExternalLink className="h-3.5 w-3.5" />
            </span>
          </a>
        </li>
      ))}
    </ul>
    {children}
  </section>
);

/** Shows a status only once GitHub has given it. Until then, or if it doesn't answer, each row is just a link. */
const OpenSourceList: React.FC<Pick<ProjectsSectionProps, 'onNavigate'>> = ({ onNavigate }) => {
  const [live, setLive] = useState<Contribution[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetchContributions()
      .then((items) => {
        if (!cancelled) setLive(items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SmallWorkList
      title="Open source"
      intro="Changes I’ve sent to other people’s projects."
      items={OPEN_SOURCE.map(({ name, detail, repo }) => ({ name, detail, ...pullRequestsTo(repo, live) }))}
      line="green"
    >
      <RouteLink to={{ page: 'open-source' }} onNavigate={onNavigate} className="btn mt-5">
        All my issues and pull requests <ArrowRight className="arrow h-4 w-4" />
      </RouteLink>
    </SmallWorkList>
  );
};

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
    <article className={`line-${project.line} sleek relative overflow-clip`}>
      <header className="project-band relative pb-12 lg:pb-16">
        <div className="absolute inset-x-0 bottom-16 h-0 lg:bottom-20">
          <Horizon className="top-0" />
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-x-10 gap-y-8 px-4 pt-8 pb-10 sm:px-6 lg:grid-cols-12 lg:pb-14">
          <div className="lg:col-span-5">
            <RouteLink
              to={{ page: 'projects' }}
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 py-1 font-bold accent-text hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> All projects
            </RouteLink>
            <h1 className="mt-4 text-[clamp(3.2rem,7vw,5.6rem)] leading-[0.95]">{project.name}</h1>
            <p className="mt-4 text-xl leading-snug font-medium accent-text sm:text-2xl">{project.tagline}</p>
            <p className="mt-3 leading-relaxed text-secondary">{project.description}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {project.demo && (
                <a href={project.demo} target="_blank" rel="noreferrer" className="btn btn-primary">
                  <ExternalLink className="h-4 w-4" /> {project.demoLabel}
                </a>
              )}
              <a href={project.github} target="_blank" rel="noreferrer" className={`btn ${project.demo ? '' : 'btn-primary'}`}>
                <GitHubIcon /> View code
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
          </div>
          <div className="lg:col-span-7">
            <Schematic projectId={project.id} />
          </div>
        </div>
      </header>

      <div className="relative mx-auto max-w-6xl px-4 pb-8 sm:px-6">
        {/* Read like the strip of minimums across an approach chart */}
        <dl className="data-strip grid grid-cols-2 lg:grid-cols-4">
          {project.metrics.map((m) => (
            <div key={m.label} className="flex flex-col">
              <dt className="order-2 mt-0.5 text-sm font-bold">{m.label}</dt>
              <dd className="text-3xl font-medium tracking-tighter sm:text-4xl">{m.value}</dd>
              {m.detail && <dd className="order-3 text-sm text-secondary">{m.detail}</dd>}
            </div>
          ))}
        </dl>

        <section className="mt-14">
          <h2 className="mb-6 text-3xl">How it works</h2>
          <Steps steps={project.architecture} />
        </section>

        {playground && (
          <section className="mt-16">
            <h2 className="text-3xl">{playground.title}</h2>
            <p className="mt-1 mb-5 text-secondary">{playground.hint}</p>
            <Suspense fallback={<div className="surface-card h-96 rounded-2xl border" />}>
              <div className="as-is">
                <playground.Component />
              </div>
            </Suspense>
          </section>
        )}

        <section className="mt-16 grid gap-x-12 gap-y-10 lg:grid-cols-[2fr_1fr]">
          <div>
            <h2 className="text-3xl">What’s in it</h2>
            <ul className="mt-4 space-y-3">
              {project.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 leading-relaxed">
                  <span aria-hidden="true" className="rail mt-[0.7rem] h-1 w-4 shrink-0" />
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

        <nav aria-label="Other projects" className="mt-16 grid gap-3 sm:grid-cols-2">
          {[{ p: prev, back: true }, { p: next, back: false }].map(({ p, back }) => (
            <RouteLink
              key={p.id}
              to={{ page: 'projects', projectId: p.id }}
              onNavigate={onNavigate}
              className={`line-${p.line} surface-card lift flex items-center gap-4 rounded-2xl border p-4 ${back ? '' : 'flex-row-reverse text-right'}`}
            >
              {back ? <ArrowLeft className="h-5 w-5 accent-text" /> : <ArrowRight className="h-5 w-5 accent-text" />}
              <span>
                <span className="block text-sm text-secondary">{back ? 'Previous' : 'Next'}</span>
                <span className="block text-lg font-extrabold">{p.name}</span>
              </span>
            </RouteLink>
          ))}
        </nav>
      </div>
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
  const featured = visible.filter((p) => FEATURED.includes(p.id));
  const others = visible.filter((p) => !FEATURED.includes(p.id));

  return (
    <section className="line-blue sleek relative overflow-clip">
      <Horizon className="top-[24rem]" />
      <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="text-[clamp(3.4rem,7vw,5.6rem)] leading-[0.95]">Projects</h1>
        <p className="mt-3 max-w-2xl text-lg text-secondary">
          Four of these have an interactive demo of the core idea, right on the page. Four by Six and Samosa Run are live.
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
        <div className="mt-8 space-y-5">
          {featured.map((project, i) => (
            <FeaturedProject key={project.id} project={project} mirrored={i % 2 === 1} onNavigate={onNavigate} />
          ))}
        </div>
        {others.length > 0 && (
          <section className={featured.length > 0 ? 'mt-14' : 'mt-8'}>
            {featured.length > 0 && <h2 className="mb-5 text-3xl">And two games</h2>}
            <div className="grid gap-5 md:grid-cols-2">
              {others.map((project) => (
                <ProjectCard key={project.id} project={project} onNavigate={onNavigate} />
              ))}
            </div>
          </section>
        )}
        {category === 'All' && (
          <>
            <OpenSourceList onNavigate={onNavigate} />
            <SmallWorkList title="Systems coursework" intro="Operating Systems assignments at IIIT Delhi." items={COURSEWORK} line="violet" />
          </>
        )}
      </div>
    </section>
  );
};
