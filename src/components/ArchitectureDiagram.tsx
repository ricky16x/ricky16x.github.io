import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { ProjectArchitectureStep } from '../data/portfolio';
import { useReducedMotion } from '../lib/hooks';

const STEP_MS = 3200;

/** The architecture as a journey: a train calls at each stage in order. */
export const ArchitectureDiagram: React.FC<{ steps: ProjectArchitectureStep[] }> = ({ steps }) => {
  const reduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const [wantsPlay, setWantsPlay] = useState(true);
  const playing = wantsPlay && !reduced;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setActiveIdx((i) => (i + 1) % steps.length), STEP_MS);
    return () => window.clearInterval(id);
  }, [playing, steps.length]);

  const current = steps[activeIdx];
  const name = (title: string) => title.replace(/^\d+\.\s*/, '');
  const inset = 50 / steps.length;
  const span = 100 - inset * 2;
  const progress = activeIdx / (steps.length - 1);

  return (
    <div className="surface-card rounded-2xl border-2 p-4 sm:p-6">
      <div className="relative">
        <span aria-hidden="true" className="rail absolute top-[1.05rem] h-2" style={{ left: `${inset}%`, width: `${span}%` }} />
        <span
          aria-hidden="true"
          className="absolute top-2 z-10 h-6 w-12 -translate-x-1/2 rounded-full border-3 border-surface bg-primary transition-[left] duration-700 ease-[cubic-bezier(0.5,0,0.1,1)] sm:w-14"
          style={{ left: `${inset + span * progress}%` }}
        >
          <span className="absolute inset-x-2 top-1.5 h-1.5 rounded-full bg-line" />
        </span>
        <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((step, idx) => (
            <li key={step.title}>
              <button
                type="button"
                aria-current={idx === activeIdx ? 'step' : undefined}
                onClick={() => {
                  setWantsPlay(false);
                  setActiveIdx(idx);
                }}
                className={`flex w-full flex-col items-center gap-3 rounded-lg px-1 pt-[0.8rem] pb-1 text-center text-xs leading-tight font-bold transition-colors sm:text-sm ${
                  idx === activeIdx ? 'text-primary' : 'text-secondary hover:text-primary'
                }`}
              >
                <span className="stop" />
                <span className="hyphens-auto">{name(step.title)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-4 flex items-center gap-4 border-t-2 border-subtle pt-4">
        <p key={activeIdx} className="animate-line-in min-h-18 flex-1 leading-relaxed sm:min-h-12">
          {current.detail}
        </p>
        {!reduced && (
          <button
            type="button"
            onClick={() => setWantsPlay((p) => !p)}
            aria-label={playing ? 'Pause the journey' : 'Play the journey'}
            className="btn btn-sm w-10 shrink-0 px-0!"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
};
