import React, { useRef } from 'react';
import { Copy } from 'lucide-react';
import { getEmail, getTelHref, LineColor, PROFILE } from '../data/portfolio';
import { useReveal } from '../lib/reveal';
import { CAPITAL_SOURCE, WEATHER_SOURCE } from '../lib/weather';
import { Horizon } from './Horizon';

/** The end of every page: how to reach me, over a horizon in the page's colour. */
export const ContactFooter: React.FC<{ line: LineColor; credits?: boolean; onCopy: (text: string, label: string) => void }> = ({
  line,
  credits,
  onCopy,
}) => {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  return (
    <footer ref={root} className={`line-${line} sleek relative mt-16 h-[35rem] overflow-clip [content-visibility:auto]`}>
      <Horizon className="top-[24rem]" />
      <div className="relative mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <h2 data-in="up" className="text-[clamp(3.5rem,7vw,6.25rem)] leading-none">
          Let’s talk.
        </h2>
        <div data-in="up" data-wait="80" className="mt-7 flex flex-wrap gap-3">
          <a href={`mailto:${getEmail()}`} className="btn btn-bright">
            Email me
          </a>
          <button type="button" onClick={() => onCopy(getEmail(), 'Email')} aria-label="Copy my email address" title="Copy my email address" className="btn btn-quiet w-12 px-0!">
            <Copy className="h-4.5 w-4.5" />
          </button>
          <a href={getTelHref()} className="btn btn-quiet">
            Call me
          </a>
          <a href={PROFILE.github} target="_blank" rel="noreferrer" className="btn btn-quiet">
            GitHub
          </a>
          <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="btn btn-quiet">
            LinkedIn
          </a>
        </div>
      </div>
      {credits && (
        <p className="absolute inset-x-0 bottom-20 mx-auto max-w-6xl px-4 text-sm text-secondary sm:px-6 lg:bottom-6">
          Weather from{' '}
          <a href={WEATHER_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-primary">
            {WEATHER_SOURCE.label}
          </a>
          , for the city guessed from your IP by{' '}
          <a href="https://www.geojs.io/" target="_blank" rel="noreferrer" className="underline hover:text-primary">
            GeoJS
          </a>{' '}
          or{' '}
          <a href="https://ipwho.is/" target="_blank" rel="noreferrer" className="underline hover:text-primary">
            ipwho.is
          </a>
          , with capitals from{' '}
          <a href={CAPITAL_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-primary">
            {CAPITAL_SOURCE.label}
          </a>
          .
        </p>
      )}
    </footer>
  );
};
