import React, { useEffect, useState } from 'react';

const COLUMNS = Array.from({ length: 6 }, (_, i) => i);

/** Orders queue up, pass one worker, and leave as trades. */
export const QueueFigure: React.FC = () => (
  <svg viewBox="0 0 560 360" className="w-full" role="img" aria-label="Orders queue up, pass through one worker and leave as trades">
    {COLUMNS.map((i) => (
      <circle key={i} className="fig-step" cx={-27 + i * 52} cy="180" r="11" fill="currentColor" opacity=".35" />
    ))}
    {COLUMNS.map((i) => (
      <rect key={i} className="fig-step fill-line" x={280 + i * 52} y="169" width="22" height="22" rx="6" />
    ))}
    <circle cx="280" cy="180" r="62" fill="var(--panel)" stroke="currentColor" strokeWidth="2" />
    <circle className="fig-pulse fill-line" cx="280" cy="180" r="20" />
  </svg>
);

/** Every debit bar has an equal credit bar. */
export const BalanceFigure: React.FC = () => (
  <svg viewBox="0 0 560 360" className="w-full" role="img" aria-label="Every debit bar is matched by an equal credit bar">
    {[60, 104, 78, 132, 92, 146, 70, 118, 84].map((h, i) => (
      <g key={i} className="fig-balance" style={{ animationDelay: `${-i * 0.47}s` }}>
        <rect x={66 + i * 50} y={176 - h} width="28" height={h} rx="8" className="fill-line" />
        <rect x={66 + i * 50} y="184" width="28" height={h} rx="8" fill="currentColor" opacity=".3" />
      </g>
    ))}
  </svg>
);

const HITS = [0, 1.7, 0.6, 2.9, 2.2, 0.3, 3.3, 1.2, 3.7, 2.6, 0.9, 1.9, 1.4, 3.1, 0.2, 2.4];

/** Sixteen shards, each busy on its own. */
export const ShardFigure: React.FC = () => (
  <svg viewBox="0 0 560 360" className="w-full" role="img" aria-label="Sixteen shards, each serving requests on its own">
    {HITS.map((delay, i) => {
      const at = { x: 138 + (i % 4) * 74, y: 38 + Math.floor(i / 4) * 74, width: 62, height: 62, rx: 16 };
      return (
        <g key={i}>
          <rect {...at} fill="currentColor" opacity=".1" />
          <rect {...at} className="fig-hit fill-line" opacity={i % 5 === 1 ? 1 : 0} style={{ animationDelay: `-${delay}s` }} />
        </g>
      );
    })}
  </svg>
);

const SAID = [
  'boarding at gate 4',
  'who broke staging?',
  'chai at 5?',
  'cleared to land',
  'window or aisle?',
  'the tests are green',
  'ship it on friday?',
  'works on my laptop',
  'meet at hauz khas',
  'did you push to main?',
];

/** The same cipher CipherChat uses, with a new key every time. */
async function seal(text: string): Promise<string> {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
  return Array.from(new Uint8Array(sealed), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** A message picked at random on every visit, and what it looks like on the wire. */
export const CipherFigure: React.FC = () => {
  const [said] = useState(() => SAID[Math.floor(Math.random() * SAID.length)]);
  const [sealed, setSealed] = useState('');
  useEffect(() => {
    let cancelled = false;
    // Only missing on plain http, where the browser has no crypto
    seal(said)
      .then((hex) => !cancelled && setSealed(hex))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [said]);
  return (
    <div className="grid aspect-[560/360] content-center justify-items-center gap-5 font-mono text-[clamp(1.1rem,2.2vw,1.9rem)] font-medium whitespace-nowrap">
      <p className="opacity-65">{said}</p>
      <span aria-hidden="true" className="h-11 w-0.5 bg-line" />
      <p className="fig-seal h-[1.5em] accent-text">
        <span className="sr-only">Encrypted: </span>
        {sealed.slice(0, Math.max(14, said.length))}
      </p>
    </div>
  );
};
