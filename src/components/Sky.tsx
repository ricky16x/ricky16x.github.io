import React from 'react';

/** Stars behind the top of the home page, in the dark themes only. They fade out before the reading starts. */
export const Sky: React.FC = () => (
  <div aria-hidden="true" className="sky pointer-events-none absolute inset-x-0 top-0 -z-10 h-[52rem] overflow-hidden">
    <div className="stars absolute inset-0" />
    <div className="stars stars-late absolute inset-0" />
  </div>
);
