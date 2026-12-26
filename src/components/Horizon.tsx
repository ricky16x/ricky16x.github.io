import React from 'react';

/** A lit horizon in the local line colour. It sits behind its section, which has to be `relative` and clipped. */
export const Horizon: React.FC<{ className?: string; children?: React.ReactNode }> = ({ className = '', children }) => (
  <div aria-hidden="true" className={`horizon ${className}`}>
    <div className="limb" />
    {children}
  </div>
);
