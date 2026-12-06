import React, { useEffect, useState } from 'react';
import { useReducedMotion } from '../lib/hooks';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const FLIPS_PER_CELL = 5;

interface SplitFlapProps {
  text: string;
  /** Pads the word with blank cells so rows line up. */
  length?: number;
  delay?: number;
}

/** Departure-board lettering: cells flip through glyphs and settle left to right. */
export const SplitFlap: React.FC<SplitFlapProps> = ({ text, length = text.length, delay = 0 }) => {
  const reduced = useReducedMotion();
  const target = text.toUpperCase().padEnd(length, ' ');
  const lastTick = target.length + FLIPS_PER_CELL;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    let interval = 0;
    const start = window.setTimeout(() => {
      interval = window.setInterval(() => {
        setTick((t) => {
          if (t >= lastTick) window.clearInterval(interval);
          return Math.min(t + 1, lastTick);
        });
      }, 55);
    }, delay);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
    };
  }, [delay, lastTick, reduced]);

  return (
    <span className="whitespace-nowrap font-mono font-semibold">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {Array.from(target, (ch, i) => {
          const settled = reduced || ch === ' ' || tick >= i + FLIPS_PER_CELL;
          const shown = settled ? ch : tick < i ? ' ' : GLYPHS[(i * 7 + tick * 11) % GLYPHS.length];
          return (
            <span key={i} className="flap">
              {shown === ' ' ? ' ' : shown}
            </span>
          );
        })}
      </span>
    </span>
  );
};
