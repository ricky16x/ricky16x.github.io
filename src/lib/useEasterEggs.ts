import { useEffect } from 'react';
import { describeSquawk } from './aviation';
import { EGG_COUNT, EGGS, foundEgg, getEggs, onEgg } from './eggs';
import { isMuted, setMuted, sounds } from './sound';

/** Page-wide easter eggs. Anything that belongs to one game or command lives there instead. */
export function useEasterEggs(say: (text: string) => void): void {
  useEffect(
    () =>
      onEgg((id) => {
        sounds.fanfare();
        const left = EGG_COUNT - getEggs().length;
        say(`Easter egg: ${EGGS[id]}. ${left ? `${left} to go` : 'That’s all of them. Nice flying'}`);
      }),
    [say]
  );

  // Dial a transponder code on the number keys, anywhere on the site
  useEffect(() => {
    let typed = '';
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement).closest?.('input, textarea, [role="dialog"]')) return;
      if (document.documentElement.hasAttribute('data-playing')) return;
      if (!/^\d$/.test(e.key)) {
        typed = '';
        return;
      }
      typed = (typed + e.key).slice(-4);
      if (typed === '7700') {
        document.documentElement.classList.add('mayday');
        window.setTimeout(() => document.documentElement.classList.remove('mayday'), 2400);
        say(describeSquawk('7700').text);
        foundEgg('squawk');
      } else if (typed === '7600') {
        setMuted(!isMuted());
        say(isMuted() ? '7600: radio failure. Sound is off' : 'Radio’s back. Sound is on');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [say]);

  // Diving to the bottom of a page faster than anyone could read it
  useEffect(() => {
    let lastY = window.scrollY;
    let mark = { y: window.scrollY, t: performance.now() };
    let warned = false;
    const onScroll = () => {
      const now = performance.now();
      if (now - mark.t > 700 || window.scrollY < lastY) mark = { y: Math.min(lastY, window.scrollY), t: now };
      lastY = window.scrollY;
      const floor = document.documentElement.scrollHeight - window.innerHeight - 4;
      if (warned || window.scrollY < floor || window.scrollY - mark.y < 1100) return;
      warned = true;
      say('Sink rate. Pull up!');
      window.setTimeout(() => foundEgg('pullUp'), 1800);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [say]);

  // The tab waits its turn for a moment after you leave. It gets its own name back while still hidden,
  // because a browser can take a while to wake a tab you return to.
  useEffect(() => {
    const joke = 'Holding at FL350…';
    let title = document.title;
    let timer = 0;
    const restore = () => {
      window.clearTimeout(timer);
      if (document.title === joke) document.title = title;
    };
    const onChange = () => {
      restore();
      if (!document.hidden) return;
      title = document.title;
      document.title = joke;
      timer = window.setTimeout(restore, 2500);
    };
    document.addEventListener('visibilitychange', onChange);
    return () => {
      document.removeEventListener('visibilitychange', onChange);
      restore();
    };
  }, []);

  useEffect(() => {
    console.info(
      '%cATIS information Kernel. Source maps missed approach, hold for coffee. Try 7700 on the number keys.',
      'font: 600 13px monospace; color: #ff62b8'
    );
  }, []);
}
