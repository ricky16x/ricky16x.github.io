import React from 'react';

export const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="surface-card overflow-hidden rounded-3xl border">
    <div aria-hidden="true" className="h-1 bg-line" />
    <div className="p-4 sm:p-6">{children}</div>
  </div>
);

export const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-sm font-bold text-secondary">{children}</p>
);
