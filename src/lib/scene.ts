import { RefObject, useEffect, useSyncExternalStore } from 'react';

// Game scenes drawn on a canvas take their colours from the theme, like the rest of the page.

/** Theme colours a canvas can use. All are six-digit hex. */
export interface Palette {
  base: string;
  ink: string;
  line: string;
  red: string;
  blue: string;
  green: string;
  yellow: string;
  /** Light text on a dark page. */
  dark: boolean;
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** `amount` of one colour over another, from 0 to 1. */
export function mix(over: string, under: string, amount: number): string {
  const [a, b] = [channels(over), channels(under)];
  return `#${a.map((v, i) => Math.round(v * amount + b[i] * (1 - amount)).toString(16).padStart(2, '0')).join('')}`;
}

/** The same colour, see-through. */
export const fade = (hex: string, alpha: number) => `rgb(${channels(hex).join(' ')} / ${alpha})`;

export function readPalette(el: Element): Palette {
  const style = getComputedStyle(el);
  const read = (name: string) => style.getPropertyValue(name).trim();
  const [base, ink] = [read('--bg-base'), read('--text-primary')];
  const light = (hex: string) => channels(hex).reduce((sum, v) => sum + v, 0);
  return {
    base, ink, line: read('--line'), red: read('--l-red'), blue: read('--l-blue'), green: read('--l-green'), yellow: read('--l-yellow'),
    dark: light(ink) > light(base),
  };
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

/** Keeps the palette of a canvas current, and repaints a still picture when the theme changes. */
export function usePalette(canvasRef: RefObject<HTMLCanvasElement | null>, paletteRef: RefObject<Palette | null>, repaintRef: RefObject<(() => void) | null>): void {
  const theme = useSyncExternalStore(subscribe, () => document.documentElement.getAttribute('data-theme'));
  useEffect(() => {
    if (!canvasRef.current) return;
    paletteRef.current = readPalette(canvasRef.current);
    repaintRef.current?.();
  }, [theme, canvasRef, paletteRef, repaintRef]);
}
