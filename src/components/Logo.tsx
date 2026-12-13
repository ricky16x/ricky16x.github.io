import React from 'react';

/** An R cut from one block, with its leg leaning forward. Static twin: public/assets/favicon.svg */
export const Logo: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="5 5 38 38" className={className} aria-hidden="true">
    <path d="M6 6H28a12.5 12.5 0 0 1 4.6 24.1L42 42H32.6L17 22.5H28a5 5 0 0 0 0-9H6Z" fill="currentColor" />
    <path d="M6 20.5L23.2 42H6Z" fill="var(--l-home)" className="logo-facet" />
  </svg>
);
