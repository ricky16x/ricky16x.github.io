import React, { useEffect, useRef } from 'react';
import { useReducedMotion, useSeen } from '../lib/hooks';

/** A figure such as "84.7K" that counts up the first time it is seen. Screen readers only get the final value. */
export const CountUp: React.FC<{ value: string; className?: string }> = ({ value, className }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useSeen(ref);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    const parts = /^([^0-9]*)([0-9.,]+)(.*)$/.exec(value);
    if (!el || !seen || reduced || !parts) return;
    const [, before, digits, after] = parts;
    const end = parseFloat(digits.replace(/,/g, ''));
    const places = digits.split('.')[1]?.length ?? 0;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1500));
      el.textContent = t === 1 ? value : before + (end * (1 - (1 - t) ** 4)).toFixed(places) + after;
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = value;
    };
  }, [seen, reduced, value]);

  return (
    <span className={className}>
      <span className="sr-only">{value}</span>
      <span ref={ref} aria-hidden="true">
        {value}
      </span>
    </span>
  );
};
