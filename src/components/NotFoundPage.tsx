import React from 'react';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { RouteState } from '../lib/browser';

interface NotFoundPageProps {
  rawHash: string;
  onNavigate: (route: RouteState) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ rawHash, onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent, target: RouteState) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <section className="animate-fade-up mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
      <div className="surface-card mx-auto inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-xs accent-text">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>404 — ROUTE_NOT_FOUND</span>
      </div>

      <h1 className="font-display mt-5 text-4xl font-bold text-primary sm:text-5xl">
        Page not found
      </h1>
      <p className="mt-3 font-mono text-sm text-secondary">
        No route matched <code className="text-primary">#{rawHash}</code>.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a
          href="#/"
          onClick={(e) => handleLinkClick(e, { page: 'overview' })}
          className="accent-bg inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Overview</span>
        </a>
        <a
          href="#/projects"
          onClick={(e) => handleLinkClick(e, { page: 'projects' })}
          className="surface-card inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium text-primary transition hover:border-current"
        >
          <span>Explore Projects</span>
        </a>
      </div>
    </section>
  );
};
