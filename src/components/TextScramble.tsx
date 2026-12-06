import React, { useCallback, useEffect, useRef, useState } from 'react';

interface TextScrambleProps {
  text: string;
  className?: string;
  triggerOnMount?: boolean;
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*_<>/[]';

export const TextScramble: React.FC<TextScrambleProps> = ({
  text,
  className = '',
  triggerOnMount = false,
}) => {
  const [display, setDisplay] = useState(text);
  const timerRef = useRef<number | null>(null);

  const runScramble = useCallback(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(text);
      return;
    }

    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
    }

    let iteration = 0;
    timerRef.current = window.setInterval(() => {
      setDisplay(
        text
          .split('')
          .map((ch, idx) => {
            if (ch === ' ') return ' ';
            if (idx < iteration) return text[idx];
            return CHARS[Math.floor(Math.random() * CHARS.length)];
          })
          .join('')
      );

      iteration += 0.45;
      if (iteration >= text.length) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setDisplay(text);
      }
    }, 26);
  }, [text]);

  useEffect(() => {
    if (triggerOnMount) {
      const startId = window.setTimeout(runScramble, 60);
      return () => {
        window.clearTimeout(startId);
        if (timerRef.current !== null) window.clearInterval(timerRef.current);
      };
    }
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [triggerOnMount, runScramble]);

  return (
    <span onMouseEnter={runScramble} className={`inline-block ${className}`}>
      {display}
    </span>
  );
};
