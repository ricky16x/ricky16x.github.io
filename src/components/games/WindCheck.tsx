import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { safeGetStorage, safeSetStorage } from '../../lib/browser';
import { sounds } from '../../lib/sound';
import { awardStars, starsFor } from '../../lib/stars';
import { PLANE_PATH } from '../Plane';
import { GameLayout, Stat, StarGoal } from './Layout';
import { makeWindRound, runwayName, windComponents, windDifficulty, WindRound } from '../../lib/aviation';

const BEST_KEY = 'ricky16x-wind-check-best';
/** Stored as the answer when the clock runs out. No runway has this heading. */
const TOO_SLOW = -1;

/** The field from above. Once you answer, the wind shows itself and the aircraft lives with your choice. */
const Airfield: React.FC<{ round: WindRound; answer: number | null }> = ({ round, answer }) => {
  const flown = answer === null || answer === TOO_SLOW ? null : answer;
  const overrun = flown !== null && windComponents(flown, round.direction, round.speed).headwind < 0;
  return (
    <svg viewBox="-112 -112 224 224" className="mx-auto block w-full max-w-sm" role="img" aria-label={`Airfield with runways ${round.headings.map(runwayName).join(', ')}, seen from above, north up`}>
      <defs>
        <clipPath id="field"><circle r="104" /></clipPath>
      </defs>
      <circle r="106" fill="#1d3b34" stroke="var(--border-strong)" strokeWidth="2" />
      <g clipPath="url(#field)">
        {/* Fields, woods and a river, different at every airfield */}
        <g transform={`rotate(${round.headings[0] * 3})`}>
          {[[-104, -104, 60, 80], [-30, -104, 70, 46], [52, -70, 60, 70], [-104, 30, 70, 74], [34, 44, 76, 70]].map(([x, y, w, h], i) => (
            <rect key={i} x={x} y={y} width={w} height={h} fill={i % 2 ? '#2a5243' : '#244a3a'} />
          ))}
          <path d="M-110 62C-60 40-50 92 0 84S70 66 112 92" fill="none" stroke="#2f6f9b" strokeWidth="9" />
          {Array.from({ length: 12 }, (_, i) => (
            <circle key={i} cx={-78 + (i % 4) * 9} cy={-46 + Math.floor(i / 4) * 9} r="4.5" fill="#16332a" />
          ))}
        </g>
        {answer !== null && (
          <g transform={`rotate(${round.direction})`} stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.65">
            {Array.from({ length: 11 }, (_, i) => (
              <path key={i} d="M0-120V120" transform={`translate(${-90 + i * 18} 0)`} className="wind-streak" style={{ animationDuration: `${22 / round.speed}s`, animationDelay: `${-i * 0.37}s` }} />
            ))}
          </g>
        )}
        {[round.headings[0], round.headings[2]].map((h) => (
          <g key={h} transform={`rotate(${h})`}>
            <rect x="-10" y="-74" width="20" height="148" rx="2" fill="#3a3f55" stroke="#f5f6ff" strokeOpacity="0.35" />
            <path d="M0-46V46" stroke="#f5f6ff" strokeWidth="1.5" strokeDasharray="8 6" />
          </g>
        ))}
        {/* You land on 27 heading west, so its number is painted at the east end. */}
        {round.headings.map((h) => (
          <g key={h} transform={`rotate(${h}) translate(0 61)`}>
            {answer !== null && h === round.best && <rect x="-10" y="-9" width="20" height="20" rx="4" fill="#4be393" />}
            <text textAnchor="middle" dominantBaseline="central" fontSize="12" fontWeight="800" fill={answer !== null && h === round.best ? '#0d1130' : '#f5f6ff'}>
              {runwayName(h)}
            </text>
          </g>
        ))}
        {flown !== null && (
          <g transform={`rotate(${flown})`}>
            <g className={overrun ? 'land-long' : 'land-short'}>
              <path d={PLANE_PATH} transform="rotate(-90) scale(0.95)" fill={overrun ? '#ff8592' : '#fff'} stroke="#0d1130" strokeWidth="1" />
            </g>
          </g>
        )}
      </g>
      {Array.from({ length: 36 }, (_, i) => (
        <path key={i} d={i % 9 === 0 ? 'M0-106V-95' : 'M0-106V-101'} transform={`rotate(${i * 10})`} stroke="#f5f6ff" strokeOpacity="0.7" strokeWidth="1.5" />
      ))}
      <text y="-82" textAnchor="middle" fontSize="11" fontWeight="800" fill="#f5f6ff">N</text>
      {answer !== null && (
        <g transform={`rotate(${round.direction})`} className="animate-backdrop-in" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M0-100V-74M-7-82L0-73L7-82" stroke="#0d1130" strokeWidth="9" />
          <path d="M0-100V-74M-7-82L0-73L7-82" stroke="#ffd640" strokeWidth="4" />
        </g>
      )}
    </svg>
  );
};

export const WindCheck: React.FC = () => {
  const [round, setRound] = useState(() => makeWindRound(Math.random, new Date()));
  const [answer, setAnswer] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(() => Number(safeGetStorage(BEST_KEY)) || 0);

  const [difficulty, setDifficulty] = useState(() => windDifficulty(0));

  const choose = useCallback(
    (heading: number) => {
      if (answer !== null) return;
      setAnswer(heading);
      if (heading === round.best) sounds.correct();
      else sounds.wrong();
      const next = heading === round.best ? streak + 1 : 0;
      setStreak(next);
      awardStars('wind-check', starsFor(next, [3, 6, 10]));
      if (next > best) {
        setBest(next);
        safeSetStorage(BEST_KEY, String(next));
      }
    },
    [answer, round, streak, best]
  );

  const nextRound = useCallback(() => {
    const next = makeWindRound(Math.random, new Date());
    sounds.wind(next.gust ?? next.speed);
    setRound(next);
    setDifficulty(windDifficulty(streak));
    setAnswer(null);
  }, [streak]);

  useEffect(() => {
    if (answer !== null || !difficulty.seconds) return;
    const id = window.setTimeout(() => choose(TOO_SLOW), difficulty.seconds * 1000);
    // Ticks for the last three seconds
    const ticks = [3, 2, 1].map((s) => window.setTimeout(sounds.click, (difficulty.seconds! - s) * 1000));
    return () => [id, ...ticks].forEach((t) => window.clearTimeout(t));
  }, [answer, difficulty, choose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, [role="dialog"]')) return;
      const heading = round.headings[Number(e.key) - 1];
      if (heading && answer === null) choose(heading);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [round, answer, choose]);

  const right = answer === round.best;
  const chosen = answer === null || answer === TOO_SLOW ? null : windComponents(answer, round.direction, round.speed);
  const ideal = windComponents(round.best, round.direction, round.speed);
  const along = (n: number) => `${Math.abs(n)} kt ${n < 0 ? 'tailwind' : 'headwind'}`;

  return (
    <GameLayout
      stage={
        <div className="min-h-88">
          <p className="rounded-xl bg-[#14172b] px-4 py-3 font-mono font-semibold break-words text-[#ffd640] sm:text-lg">{round.metar}</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-elevated">
            {difficulty.seconds && answer === null && (
              <div key={round.metar} className="countdown h-full bg-line" style={{ animationDuration: `${difficulty.seconds}s` }} />
            )}
          </div>
          <div className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-[22rem_1fr]">
            {difficulty.diagram || answer !== null ? (
              <Airfield round={round} answer={answer} />
            ) : (
              <p className="flex aspect-square w-full max-w-sm items-center justify-center rounded-full border border-dashed border-strong p-8 text-center font-bold text-balance text-secondary">
                No chart from here on. Picture it.
              </p>
            )}
            <div className="min-w-0">
              <p className="font-bold">Which runway do you land on?</p>
              <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-2">
                {round.headings.map((h) => (
                  <button
                    key={h}
                    type="button"
                    aria-disabled={answer !== null}
                    onClick={() => choose(h)}
                    className={`btn px-1! font-mono text-2xl! sm:min-h-16! ${
                      answer === null ? '' : h === round.best ? 'line-green btn-primary' : h === answer ? 'line-red btn-primary' : 'opacity-50'
                    }`}
                  >
                    {runwayName(h)}
                  </button>
                ))}
              </div>
              <div aria-live="polite">
                {answer !== null && (
                  <div className="animate-line-in mt-3">
                    <p className="text-lg font-extrabold">
                      {right ? 'Cleared to land' : answer === TOO_SLOW ? `Timed out. It was ${runwayName(round.best)}` : `Better on ${runwayName(round.best)}`}
                    </p>
                    <p>
                      Runway {runwayName(round.best)} gives you a {along(ideal.headwind)} and {ideal.crosswind} kt across.
                      {!right && chosen && ` On ${runwayName(answer)} it’s a ${along(chosen.headwind)} and ${chosen.crosswind} kt across.`}
                    </p>
                    <button type="button" autoFocus onClick={nextRound} className="btn btn-primary mt-3">
                      Next airfield <ArrowRight className="arrow h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      }
    >
      <div className="flex gap-8">
        <Stat label="streak" value={streak} />
        <Stat label="best" value={best} />
      </div>
      {answer === null ? (
        <div className="space-y-2 text-sm leading-relaxed text-secondary">
          <p>
            You land into the wind. The group ending in KT is the wind: 27015KT means it comes from 270°, which is west, at 15
            knots.
          </p>
          <p>A runway’s number is its heading without the last zero, so runway 27 also points west.</p>
          <p>Three in a row starts a clock. Six takes the chart away.</p>
        </div>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
          {round.decoded.map(([code, meaning]) => (
            <React.Fragment key={code}>
              <dt className="font-mono font-semibold accent-text">{code}</dt>
              <dd>{meaning}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}
      <StarGoal game="wind-check" />
    </GameLayout>
  );
};
