import React, { useEffect, useState } from 'react';
import { Cpu, Play, Pause } from 'lucide-react';
import { ProjectArchitectureStep } from '../data/portfolio';

interface ArchitectureDiagramProps {
  steps: ProjectArchitectureStep[];
}

export const ArchitectureDiagram: React.FC<ArchitectureDiagramProps> = ({ steps }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay || steps.length <= 1) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % steps.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [autoPlay, steps.length]);

  const current = steps[activeIdx] ?? steps[0];

  return (
    <div className="elevated-box animate-expand-in rounded-xl border p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-secondary">
          <Cpu className="h-3.5 w-3.5 accent-text" />
          <span>Interactive Request &amp; Data Flow</span>
        </div>

        {steps.length > 1 && (
          <button
            type="button"
            onClick={() => setAutoPlay((p) => !p)}
            className="surface-card btn-press inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs text-primary hover:border-current"
          >
            {autoPlay ? <Pause className="h-3 w-3 accent-text" /> : <Play className="h-3 w-3 accent-text" />}
            <span>{autoPlay ? 'Pause Flow' : 'Auto Flow'}</span>
          </button>
        )}
      </div>

      {/* Node Pipeline */}
      <div className="flex flex-col items-stretch gap-2 lg:flex-row lg:items-center">
        {steps.map((step, idx) => {
          const isActive = idx === activeIdx;
          return (
            <React.Fragment key={step.title}>
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setAutoPlay(false);
                  setActiveIdx(idx);
                }}
                className={`btn-press flex-1 rounded-lg border p-3 text-left transition ${
                  isActive
                    ? 'accent-border accent-bg-soft text-primary shadow-sm'
                    : 'surface-card text-secondary hover:border-current hover:text-primary'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold accent-text">
                    {step.title}
                  </span>
                  {isActive && (
                    <span
                      className="animate-pulse-dot h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-secondary">{step.detail}</p>
              </button>

              {idx < steps.length - 1 && (
                <div className="hidden shrink-0 items-center lg:flex" aria-hidden="true">
                  <svg width="28" height="16" viewBox="0 0 28 16">
                    <line
                      x1="0"
                      y1="8"
                      x2="22"
                      y2="8"
                      stroke="var(--accent)"
                      strokeWidth="2"
                      className="animate-flow-dash"
                    />
                    <path d="M20 4L26 8L20 12" fill="none" stroke="var(--accent)" strokeWidth="2" />
                  </svg>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Active Node Detail */}
      {current && (
        <div
          key={current.title}
          className="surface-card animate-line-in mt-4 rounded-lg border p-3.5 font-mono text-xs"
        >
          <span className="accent-text font-semibold">{current.title}: </span>
          <span className="text-primary">{current.detail}</span>
        </div>
      )}
    </div>
  );
};
