import React, { useEffect, useRef } from 'react';
import { LineColor } from '../data/portfolio';

/**
 * Thin line under the header that fills as you read. Written straight to the DOM so scrolling
 * does not re-render the app.
 */
export const ScrollRail: React.FC<{ line: LineColor }> = ({ line }) => {
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${ratio})`;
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
      <div className="h-1 bg-subtle">
        <div ref={fillRef} className="h-full origin-left scale-x-0 bg-line" />
      </div>
    </div>
  );
};
