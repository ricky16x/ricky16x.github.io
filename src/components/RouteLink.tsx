import React from 'react';
import { buildHashUrl, RouteState } from '../lib/browser';

interface RouteLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'> {
  to: RouteState;
  onNavigate: (route: RouteState) => void;
}

/** In-app link. Modified clicks (new tab, new window) keep their browser behaviour. */
export const RouteLink: React.FC<RouteLinkProps> = ({ to, onNavigate, children, ...rest }) => (
  <a
    {...rest}
    href={buildHashUrl(to)}
    onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      onNavigate(to);
    }}
  >
    {children}
  </a>
);
