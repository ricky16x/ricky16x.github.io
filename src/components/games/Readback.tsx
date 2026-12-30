import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Play, Radio, RotateCcw, X } from 'lucide-react';
import { safeGetStorage, safeSetStorage } from '../../lib/browser';
import { Clearance, makeClearance, READBACK_LIVES, READBACK_REPEATS, readbackMatches, staticLevel, throughStatic, wordsToSay } from '../../lib/aviation';
import { isMuted, planSpeech, preloadVoice, sounds, speak, stopSpeaking } from '../../lib/sound';
import { awardStars, starsFor } from '../../lib/stars';
import { GameLayout, Stat, StarGoal } from './Layout';

const BEST_KEY = 'ricky16x-readback-best';

type Phase = 'idle' | 'listen' | 'reply' | 'graded';

/** The radio's level meter. It moves while the tower is talking. */
const Meter: React.FC<{ live: boolean }> = ({ live }) => (
  <span aria-hidden="true" className="flex h-9 flex-1 items-center justify-end gap-[3px] overflow-hidden">
    {Array.from({ length: 44 }, (_, i) => (
      <span
        key={i}
        className={`w-[3px] shrink-0 rounded-full bg-line ${live ? 'voice' : 'opacity-35'}`}
        style={live ? { height: `${35 + ((i * 37) % 60)}%`, animationDelay: `${-((i * 53) % 17) * 0.07}s` } : { height: '3px' }}
      />
    ))}
  </span>
);

/** The transmission as it arrives, one instruction at a time. Static moves around, so a digit lost now may come through a moment later. */
const Transmission: React.FC<{ clearance: Clearance; level: number; starts: number[] }> = ({ clearance, level, starts }) => {
  const [heard, setHeard] = useState(() => clearance.items.map((i) => throughStatic(i.phrase, level, Math.random)));
  useEffect(() => {
    if (level === 0) return;
    const id = window.setInterval(() => setHeard(clearance.items.map((i) => throughStatic(i.phrase, level, Math.random))), 450);
    return () => window.clearInterval(id);
  }, [clearance, level]);
  return (
    <p className="text-[clamp(1.6rem,3.6vw,2.7rem)] leading-[1.25] font-medium tracking-[-0.035em] text-balance">
      <span className="text-accent">{clearance.callsign}</span>
      {heard.map((phrase, i) => (
        <span key={clearance.items[i].label} className="animate-backdrop-in" style={{ animationDelay: `${starts[i]}s` }}>
          , {phrase}
        </span>
      ))}
      .
    </p>
  );
};

/** What to say, when each instruction starts, and how long the whole message is shown. */
interface Message {
  words: ReturnType<typeof wordsToSay>[];
  starts: number[];
  seconds: number;
}

function compose(clearance: Clearance, level: number): Message {
  const words = [clearance.callsign, ...clearance.items.map((i) => throughStatic(i.phrase, level, Math.random))].map(wordsToSay);
  if (isMuted()) return { words, starts: clearance.items.map(() => 0), seconds: clearance.seconds };
  const plan = planSpeech(words);
  return { words, starts: plan.starts.slice(1), seconds: plan.seconds + 0.5 };
}

export const Readback: React.FC = () => {
  const [phase, setPhase] = useState<Phase>('idle');
  const [round, setRound] = useState(0);
  const [lives, setLives] = useState(READBACK_LIVES);
  const [score, setScore] = useState(0);
  const [repeats, setRepeats] = useState(READBACK_REPEATS);
  const [best, setBest] = useState(() => Number(safeGetStorage(BEST_KEY)) || 0);
  const [clearance, setClearance] = useState<Clearance>(() => makeClearance(Math.random, 0));
  const [answers, setAnswers] = useState<string[]>([]);
  const [message, setMessage] = useState<Message>({ words: [], starts: [], seconds: 0 });
  const firstInput = useRef<HTMLInputElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);

  useEffect(preloadVoice, []);

  useEffect(() => {
    if (phase === 'reply') firstInput.current?.focus({ preventScroll: true });
    if (phase === 'graded') nextButton.current?.focus({ preventScroll: true });
    if (phase !== 'listen') return;
    sounds.radioClick();
    void speak(message.words, { radio: true });
    const id = window.setTimeout(() => setPhase('reply'), message.seconds * 1000);
    return () => {
      window.clearTimeout(id);
      stopSpeaking();
      sounds.radioClick();
    };
  }, [phase, message]);

  const transmit = (nextRound: number) => {
    const next = makeClearance(Math.random, nextRound);
    setRound(nextRound);
    setClearance(next);
    setAnswers(next.items.map(() => ''));
    setMessage(compose(next, staticLevel(nextRound)));
    setPhase('listen');
  };

  const restart = () => {
    setLives(READBACK_LIVES);
    setRepeats(READBACK_REPEATS);
    setScore(0);
    transmit(0);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const right = clearance.items.filter((item, i) => readbackMatches(item, answers[i])).length;
    const total = score + right;
    setScore(total);
    awardStars('readback', starsFor(total, [8, 16, 30]));
    if (right < clearance.items.length) {
      setLives(lives - 1);
      sounds.wrong();
    } else sounds.correct();
    if (total > best) {
      setBest(total);
      safeSetStorage(BEST_KEY, String(total));
    }
    setPhase('graded');
  };

  const over = phase === 'graded' && lives === 0;
  const allRight = phase === 'graded' && clearance.items.every((item, i) => readbackMatches(item, answers[i]));

  return (
    <GameLayout
      stage={
        <div className="scene flex min-h-104 flex-col p-5 sm:p-8">
          <div className="mb-6 flex items-center gap-4">
            <span className="text-[clamp(2.6rem,6vw,4.2rem)] leading-none font-medium tracking-[-0.06em] tabular-nums">118.10</span>
            <span className="leading-tight font-medium">
              Tower
              <span className="block font-normal text-secondary">
                {phase === 'listen' ? 'receiving' : phase === 'reply' ? 'your turn' : 'standing by'}
                {phase !== 'idle' && staticLevel(round) > 0 && `, ${Math.round(staticLevel(round) * 100)}% static`}
              </span>
            </span>
            <Meter live={phase === 'listen'} />
          </div>
          <div className="flex flex-1 flex-col justify-center">
          {phase === 'idle' && (
            <div className="text-center">
              <p className="text-[clamp(1.5rem,3vw,2.3rem)] leading-tight font-medium tracking-tight text-balance">The tower says it once. You say it back.</p>
              <button type="button" onClick={restart} className="btn btn-primary mt-5">
                <Play className="h-4 w-4" /> Ready to copy
              </button>
            </div>
          )}

          {phase === 'listen' && (
            <div key={round}>
              <Transmission clearance={clearance} level={staticLevel(round)} starts={message.starts} />
              <div className="mt-7 h-1 overflow-hidden rounded-full bg-elevated">
                <div className="countdown h-full rounded-full bg-line" style={{ animationDuration: `${message.seconds}s` }} />
              </div>
              <button type="button" onClick={() => setPhase('reply')} className="btn btn-quiet mt-6">
                Got it
              </button>
            </div>
          )}

          {(phase === 'reply' || phase === 'graded') && (
            <form onSubmit={submit}>
              <p className="text-2xl font-medium tracking-tight">
                Read it back, <span className="text-accent">{clearance.callsign}</span>
              </p>
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                {clearance.items.map((item, i) => {
                  const ok = phase === 'graded' && readbackMatches(item, answers[i]);
                  return (
                    <label key={item.label} className="text-sm text-secondary">
                      {item.label}
                      <input
                        ref={i === 0 ? firstInput : undefined}
                        value={answers[i] ?? ''}
                        readOnly={phase === 'graded'}
                        onChange={(e) => setAnswers(answers.map((a, k) => (k === i ? e.target.value : a)))}
                        inputMode="decimal"
                        autoComplete="off"
                        maxLength={7}
                        className="field mt-1 min-h-13! rounded-2xl! text-xl!"
                      />
                      {phase === 'graded' && (
                        <span className={`mt-1 flex items-center gap-1.5 font-mono ${ok ? 'text-good' : 'text-danger'}`}>
                          {ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />} {item.value}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
              {phase === 'reply' && (
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="submit" className="btn btn-primary">
                    Read back
                  </button>
                  <button
                    type="button"
                    disabled={repeats === 0}
                    onClick={() => {
                      setRepeats(repeats - 1);
                      setMessage(compose(clearance, staticLevel(round)));
                      setPhase('listen');
                    }}
                    className="btn btn-quiet"
                  >
                    <Radio className="h-4 w-4" /> Say again ({repeats} left)
                  </button>
                </div>
              )}
            </form>
          )}

          {phase === 'graded' && (
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button ref={nextButton} type="button" onClick={over ? restart : () => transmit(round + 1)} className="btn btn-primary">
                {over ? <RotateCcw className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                {over ? 'Start again' : 'Next clearance'}
              </button>
              <p aria-live="polite" className="font-medium">
                {over ? `Connection reset. You copied ${score} values.` : allRight ? 'Readback correct.' : 'Negative, that wasn’t it.'}
              </p>
            </div>
          )}
          </div>
        </div>
      }
    >
      <div className="flex gap-8">
        <Stat label="values copied" value={score} />
        <Stat label="retries left" value={lives} />
        <Stat label="best" value={best} />
      </div>
      <div className="space-y-2 text-sm leading-relaxed text-secondary">
        <p>
          Radio is a lossy channel, so pilots repeat every number back. It’s an ACK that carries the payload: if the echo is
          wrong, the controller sends it again.
        </p>
        <p>Clearances get longer, and static starts eating digits, in what you hear and what you see. Between the two you can often catch them all.</p>
        <p>“Say again” asks for a resend, three times a game. A wrong readback costs a retry.</p>
      </div>
      <StarGoal game="readback" />
    </GameLayout>
  );
};
