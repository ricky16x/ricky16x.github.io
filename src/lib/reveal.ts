import { RefObject, useEffect, useLayoutEffect } from 'react';
import { useReducedMotion } from './hooks';

const FROM: Record<string, string> = {
  up: 'translateY(48px)',
  rise: 'translateY(105%)',
  grow: 'scaleX(0)',
};

/**
 * Brings in everything marked data-in as it scrolls into view, once. data-wait delays it, in milliseconds.
 * Nothing is hidden when reduced motion is on.
 */
export function useReveal(root: RefObject<HTMLElement | null>): void {
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    if (reduced || !root.current) return;
    const waiting = new Set(root.current.querySelectorAll<HTMLElement>('[data-in]'));
    const running: Animation[] = [];
    const show = (el: HTMLElement) => {
      waiting.delete(el);
      el.style.visibility = '';
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          const el = target as HTMLElement;
          observer.unobserve(el);
          show(el);
          const kind = el.dataset.in ?? 'up';
          running.push(
            el.animate([{ transform: FROM[kind], opacity: kind === 'up' ? 0 : 1 }, { transform: 'none', opacity: 1 }], {
              duration: 1100,
              delay: Number(el.dataset.wait ?? 0),
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              fill: 'backwards',
            })
          );
        }
      },
      { rootMargin: '0px 0px -5% 0px' }
    );
    for (const el of waiting) {
      // Links keep their place in the tab order: focusing one scrolls it in, which shows it
      if (!el.matches('a, button') && !el.querySelector('a, button')) el.style.visibility = 'hidden';
      observer.observe(el);
    }
    return () => {
      observer.disconnect();
      running.forEach((a) => a.cancel());
      waiting.forEach(show);
    };
  }, [root, reduced]);
}

/** Calls back once per frame while the page scrolls, and once at the start. Off when reduced motion is on. */
export function useScrub(onFrame: () => void, reset: () => void): void {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const queue = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(onFrame);
    };
    queue();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      reset();
    };
  }, [reduced, onFrame, reset]);
}

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
