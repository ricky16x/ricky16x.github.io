import React, { useEffect, useRef } from 'react';
import { LineColor } from '../data/portfolio';

/**
 * Track under the header. A train marks how far down the page you are, and an
 * express runs across whenever the route changes. Written straight to the DOM
 * so scrolling does not re-render the app.
 */
export const ScrollRail: React.FC<{ routeKey: string; line: LineColor }> = ({ routeKey, line }) => {
  const fillRef = useRef<HTMLDivElement>(null);
  const trainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${ratio})`;
      if (trainRef.current) {
        trainRef.current.style.transform = `translateX(calc(${ratio} * (100vw - 3.5rem)))`;
        trainRef.current.style.opacity = ratio > 0.005 ? '1' : '0';
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div aria-hidden="true" className={`line-${line} pointer-events-none sticky top-18 z-40 h-0`}>
      <div className="relative h-1 overflow-x-clip bg-subtle">
        <div ref={fillRef} className="h-full origin-left scale-x-0 bg-line" />
        <div
          ref={trainRef}
          className="absolute -top-1 left-0 h-3 w-12 rounded-full border-2 border-ground bg-line opacity-0 transition-opacity"
        />
        <div key={routeKey} className="express absolute -top-1 left-0 flex gap-0.5">
          {[0, 1, 2, 3].map((car) => (
            <span key={car} className="h-3 w-20 rounded-full bg-line" />
          ))}
        </div>
      </div>
    </div>
  );
};
