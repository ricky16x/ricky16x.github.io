import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, RadioTower, RotateCcw } from 'lucide-react';
import { safeGetStorage, safeSetStorage } from '../../lib/browser';
import {
  Airport, AIRPORT_SOURCE, airportPlace, Approach, approachName, fitField, kilometres, loadAirports, loadMainAirports, makePracticeRound, makeRound, MAP_SOURCE,
  nearestAirports, pickAirports, WindRound,
} from '../../lib/airfield';
import { windComponents, windDifficulty } from '../../lib/aviation';
import { sounds } from '../../lib/sound';
import { awardStars, starsFor } from '../../lib/stars';
import { fetchWeather, visitorPlace, WEATHER_SOURCE } from '../../lib/weather';
import { PLANE_PATH } from '../Plane';
import { GameLayout, Stat, StarGoal } from './Layout';

const BEST_KEY = 'ricky16x-wind-check-best';
/** Stored as the answer when the clock runs out. No approach has this index. */
const TOO_SLOW = -1;
/** Airports asked about at a time in live mode. */
const BATCH = 14;
/** Beyond this an airport gets its own wind instead of the city's. The weather model's grid is about this fine. */
const SAME_WIND_KM = 15;
/** How many airports near the visitor to try before going round the world. */
const NEARBY = 10;

const FIELD_RADIUS = 76;

/** Where a number may go, as steps outwards and sideways from its runway's end. The first free spot wins. */
const NAME_SPOTS = [10, 14, 19].flatMap((out) => [0, 5, -5, 9, -9].map((side) => [out, side]));

/** Runway numbers just outside each end, moved aside where a neighbour's would overlap. */
function placeNames(airport: Airport, toChart: (p: [number, number]) => [number, number]) {
  const placed: { name: string; x: number; y: number }[] = [];
  for (const { names, ends } of airport.runways) {
    const points = ends.map(toChart);
    for (const i of [0, 1] as const) {
      const [x, y] = points[i];
      const [ox, oy] = points[1 - i];
      const length = Math.hypot(x - ox, y - oy) || 1;
      const [ux, uy] = [(x - ox) / length, (y - oy) / length];
      const spots = NAME_SPOTS.map(([out, side]) => ({ x: x + ux * out - uy * side, y: y + uy * out + ux * side }));
      const free = spots.find((s) => placed.every((p) => Math.abs(p.x - s.x) > 18 || Math.abs(p.y - s.y) > 11));
      placed.push({ name: names[i], ...(free ?? spots[0]) });
    }
  }
  return placed;
}

/** The real layout from above. Once you answer, the wind shows itself and the aircraft lives with your choice. */
const Airfield: React.FC<{ round: WindRound; answer: number | null }> = ({ round, answer }) => {
  const { airport, approaches, direction, speed } = round;
  const flown: Approach | undefined = answer === null ? undefined : approaches[answer];
  const toChart = fitField(airport, FIELD_RADIUS);
  const goodNames = new Set(answer === null ? [] : round.good.flatMap((i) => approaches[i].names));
  const overrun = flown !== undefined && windComponents(flown.heading, direction, speed).headwind < 0;
  const [from, to] = flown ? [toChart(flown.from), toChart(flown.to)] : [[0, 0], [0, 0]];
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return (
    <svg viewBox="-112 -112 224 224" className="mx-auto block w-full max-w-sm" role="img" aria-label={`The runways of ${airport.name}: ${approaches.map(approachName).join(', ')}. Seen from above, north up`}>
      <defs>
        <clipPath id="field"><circle r="104" /></clipPath>
      </defs>
      <circle r="106" fill="color-mix(in oklab, var(--line) 4%, var(--bg-base))" />
      <g clipPath="url(#field)">
        {answer !== null && (
          <g transform={`rotate(${direction})`} stroke="var(--line)" strokeWidth="1.6" strokeLinecap="round" opacity="0.6">
            {Array.from({ length: 11 }, (_, i) => (
              <path key={i} d="M0-120V120" transform={`translate(${-90 + i * 18} 0)`} className="wind-streak" style={{ animationDuration: `${22 / speed}s`, animationDelay: `${-i * 0.37}s` }} />
            ))}
          </g>
        )}
        {airport.runways.map(({ names, ends }) => {
          const d = `M${toChart(ends[0]).join(' ')}L${toChart(ends[1]).join(' ')}`;
          return (
            <g key={names.join()}>
              <path d={d} stroke="color-mix(in oklab, var(--text-primary) 24%, var(--bg-base))" strokeWidth="8" />
              <path d={d} stroke="var(--text-primary)" strokeWidth="0.8" strokeDasharray="5 4" />
            </g>
          );
        })}
        {placeNames(airport, toChart).map(({ name, x, y }) => (
          <g key={name} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            {goodNames.has(name) && <rect x="-9.5" y="-6" width="19" height="12" rx="6" fill="var(--good-text)" />}
            <text textAnchor="middle" dominantBaseline="central" fontSize="9" fontWeight="600" fill={goodNames.has(name) ? 'var(--on-line)' : 'var(--text-primary)'}>
              {name}
            </text>
          </g>
        ))}
        {flown && (
          <g transform={`translate(${from.join(' ')}) rotate(${flown.heading})`}>
            <g className={overrun ? 'land-long' : 'land-short'} style={{ '--stop': `${-length * (overrun ? 1 : 0.6)}px` } as React.CSSProperties}>
              <path d={PLANE_PATH} transform="rotate(-90) scale(0.8)" fill={overrun ? 'var(--danger-text)' : 'var(--text-primary)'} stroke="var(--bg-base)" strokeWidth="1" />
            </g>
          </g>
        )}
      </g>
      {Array.from({ length: 36 }, (_, i) => (
        <path key={i} d={i % 9 === 0 ? 'M0-106V-97' : 'M0-106V-102'} transform={`rotate(${i * 10})`} stroke="var(--text-primary)" strokeOpacity={i % 9 === 0 ? 0.9 : 0.35} strokeWidth="1.2" />
      ))}
      <text y="-90" x="9" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--text-primary)">N</text>
      {answer !== null && (
        <g transform={`rotate(${direction})`} className="animate-backdrop-in" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M0-104V-82M-6-89L0-81L6-89" stroke="var(--bg-base)" strokeWidth="8" />
          <path d="M0-104V-82M-6-89L0-81L6-89" stroke="var(--line)" strokeWidth="3.5" />
        </g>
      )}
    </svg>
  );
};

/** Today's wind at a fresh handful of airports. */
async function fetchAbroad(airports: Airport[]): Promise<WindRound[]> {
  const picked = pickAirports(airports, BATCH, Math.random);
  const weather = await fetchWeather(picked);
  return picked.flatMap((airport, i) => makeRound(airport, weather[i], new Date()) ?? []);
}

export const WindCheck: React.FC<{ live?: boolean }> = ({ live: startLive = false }) => {
  const [airports, setAirports] = useState<Airport[] | null>(null);
  const [round, setRound] = useState<WindRound | null>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(() => Number(safeGetStorage(BEST_KEY)) || 0);
  const [difficulty, setDifficulty] = useState(() => windDifficulty(0));
  /** Rounds still to come with today's real wind. Null while practising. */
  const [live, setLive] = useState<WindRound[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState('');

  const open = useCallback((next: WindRound, level: number) => {
    sounds.wind(next.gust ?? next.speed);
    setRound(next);
    setDifficulty(windDifficulty(level));
    setAnswer(null);
  }, []);

  const choose = useCallback(
    (i: number) => {
      if (answer !== null || loading || !round) return;
      const right = round.good.includes(i);
      setAnswer(i);
      if (right) sounds.correct();
      else sounds.wrong();
      const next = right ? streak + 1 : 0;
      setStreak(next);
      awardStars('wind-check', starsFor(next, [3, 6, 10]));
      if (next > best) {
        setBest(next);
        safeSetStorage(BEST_KEY, String(next));
      }
    },
    [answer, loading, round, streak, best]
  );

  // Nearest the visitor first, then round the world
  const fetchLive = useCallback(
    async (level: number) => {
      try {
        const [all, place] = await Promise.all([loadAirports(), visitorPlace()]);
        const nearby = nearestAirports(all, place, NEARBY);
        const [[here], around, abroad] = await Promise.all([fetchWeather([place]), fetchWeather(nearby), fetchAbroad(all)]);
        const now = new Date();
        // The first of them with a wind worth reading. Close to the city it's the same wind as on the home page.
        const local = nearby.map((a, i) => makeRound(a, kilometres(a, place) < SAME_WIND_KM ? here : around[i], now));
        const at = local.findIndex(Boolean);
        const rounds = [local[at] ?? [], abroad].flat();
        if (rounds.length === 0) throw new Error('No wind anywhere');
        if (at < 0) setNotice(`The wind is too light everywhere near ${place.name}.`);
        else {
          const away = `${Math.round(kilometres(nearby[at], place))} km from ${place.name}`;
          setNotice(at === 0 ? `The nearest airport with full runway data, ${away}.` : `Too little wind at ${nearby[0].name}, so this is the next nearest with enough, ${away}.`);
        }
        open(rounds[0], level);
        setLive(rounds.slice(1));
        return true;
      } catch {
        setNotice('Couldn’t get the live wind. Practice still works.');
        return false;
      }
    },
    [open]
  );

  const begin = useCallback(async () => {
    try {
      const main = await loadMainAirports();
      setAirports(main);
      setFailed(false);
      if (!startLive || !(await fetchLive(0))) setRound(makePracticeRound(main, new Date(), Math.random));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [startLive, fetchLive]);

  useEffect(() => {
    // Dropped if the game is left straight away
    const id = window.setTimeout(begin, 0);
    return () => window.clearTimeout(id);
  }, [begin]);

  const practise = () => {
    if (!airports) return;
    setLive(null);
    setNotice('');
    open(makePracticeRound(airports, new Date(), Math.random), streak);
  };

  const goLive = async () => {
    if (!airports) return;
    setLoading(true);
    setNotice('');
    await fetchLive(streak);
    setLoading(false);
  };

  const nextRound = async () => {
    setNotice('');
    if (!live || !airports) return practise();
    if (live.length > 0) {
      open(live[0], streak);
      setLive(live.slice(1));
      return;
    }
    setLoading(true);
    const more = await fetchAbroad(airports).catch(() => []);
    setLoading(false);
    if (more.length === 0) {
      practise();
      setNotice('Couldn’t get more live wind. Back to practice.');
      return;
    }
    open(more[0], streak);
    setLive(more.slice(1));
  };

  useEffect(() => {
    if (answer !== null || loading || !round || !difficulty.seconds) return;
    const id = window.setTimeout(() => choose(TOO_SLOW), difficulty.seconds * 1000);
    // Ticks for the last three seconds
    const ticks = [3, 2, 1].map((s) => window.setTimeout(sounds.click, (difficulty.seconds! - s) * 1000));
    return () => [id, ...ticks].forEach((t) => window.clearTimeout(t));
  }, [answer, loading, round, difficulty, choose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, [role="dialog"]')) return;
      const i = Number(e.key) - 1;
      if (round?.approaches[i] && answer === null) choose(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [round, answer, choose]);

  if (!round) {
    return (
      <div className="flex min-h-96 flex-col items-center justify-center gap-4 text-center" aria-live="polite">
        <p className="text-lg font-medium">{failed ? 'The airport list didn’t load.' : 'Getting the airports'}</p>
        {failed && (
          <button type="button" onClick={begin} className="btn btn-primary">
            <RotateCcw className="h-4 w-4" /> Try again
          </button>
        )}
      </div>
    );
  }

  const winds = (i: number) => windComponents(round.approaches[i].heading, round.direction, round.speed);
  const right = answer !== null && round.good.includes(answer);
  const shown = right ? answer : round.good[0];
  const along = ({ headwind, crosswind }: { headwind: number; crosswind: number }) =>
    `${Math.abs(headwind)} kt ${headwind < 0 ? 'tailwind' : 'headwind'} and ${crosswind} kt across`;
  const goodNames = round.good.map((i) => approachName(round.approaches[i])).join(' or ');

  return (
    <GameLayout
      stage={
        <div className="min-h-88">
          <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Where the wind comes from">
            <button type="button" aria-pressed={live === null} disabled={loading} onClick={practise} className="chip">
              Practice
            </button>
            <button type="button" aria-pressed={live !== null} disabled={loading} onClick={goLive} className="chip gap-2">
              <RadioTower className="h-4 w-4" /> {loading ? 'Getting the wind' : 'Live wind'}
            </button>
            {notice && (
              <p aria-live="polite" className="text-sm text-secondary">
                {notice}
              </p>
            )}
          </div>
          <div className={`transition-opacity ${loading ? 'pointer-events-none opacity-40' : ''}`} aria-busy={loading}>
            <p className="text-3xl leading-tight font-medium tracking-tight">{round.airport.name}</p>
            <p className="mb-3 text-sm text-secondary">
              {airportPlace(round.airport)}. {live === null ? 'Real runways, practice wind.' : 'Real runways, and the wind there right now.'}
            </p>
            <p className="font-mono text-[clamp(1.05rem,2.6vw,1.7rem)] leading-snug font-medium tracking-tight break-words text-accent">{round.report}</p>
            <div className="mt-3 h-1 overflow-hidden rounded-full">
              {difficulty.seconds && answer === null && (
                <div key={round.report} className="countdown h-full bg-line" style={{ animationDuration: `${difficulty.seconds}s` }} />
              )}
            </div>
            <div className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-[22rem_1fr]">
              {difficulty.diagram || answer !== null ? (
                <Airfield key={round.report} round={round} answer={answer} />
              ) : (
                <p className="flex aspect-square w-full max-w-sm items-center justify-center rounded-full border border-dashed border-strong p-8 text-center text-balance text-secondary">
                  No chart from here on. Picture it.
                </p>
              )}
              <div className="min-w-0">
                <p className="text-lg font-medium">Which runway do you land on?</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {round.approaches.map((a, i) => (
                    <button
                      key={a.heading}
                      type="button"
                      aria-disabled={answer !== null}
                      onClick={() => choose(i)}
                      className={`btn min-h-14! px-2! tabular-nums leading-tight ${a.names.length > 2 ? 'text-base!' : a.names.length > 1 ? 'text-lg!' : 'text-2xl!'} ${
                        answer === null ? 'btn-quiet' : round.good.includes(i) ? 'line-green btn-primary' : i === answer ? 'line-red btn-primary' : 'btn-quiet opacity-50'
                      }`}
                    >
                      {approachName(a)}
                    </button>
                  ))}
                </div>
                <div aria-live="polite">
                  {answer !== null && (
                    <div className="animate-line-in mt-3">
                      <p className="text-2xl leading-tight font-medium tracking-tight">
                        {right ? 'Cleared to land' : answer === TOO_SLOW ? `Timed out. It was ${goodNames}` : `Better on ${goodNames}`}
                      </p>
                      <p className="mt-1.5 text-secondary">
                        {approachName(round.approaches[shown])} gives you a {along(winds(shown))}.
                        {!right && answer !== TOO_SLOW && ` On ${approachName(round.approaches[answer])} it’s a ${along(winds(answer))}.`}
                        {right && round.good.length > 1 && ' Other directions were just as good.'}
                      </p>
                      <button type="button" autoFocus onClick={nextRound} className="btn btn-primary mt-3">
                        Next airport <ArrowRight className="arrow h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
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
          <p>A runway’s number is its heading without the last zero, so runway 27 also points west. It follows magnetic north, so it can be a little off the chart.</p>
          <p>Three in a row starts a clock. Six takes the chart away.</p>
        </div>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
          {round.decoded.map(([code, meaning]) => (
            <React.Fragment key={code}>
              <dt className="font-mono font-medium accent-text">{code}</dt>
              <dd>{meaning}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}
      <p className="text-sm text-secondary">
        Runways from{' '}
        <a href={AIRPORT_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-primary">
          {AIRPORT_SOURCE.label}
        </a>{' '}
        and ©{' '}
        <a href={MAP_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-primary">
          {MAP_SOURCE.label}
        </a>{' '}
        contributors, live wind from{' '}
        <a href={WEATHER_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-primary">
          {WEATHER_SOURCE.label}
        </a>
        ’s model.
      </p>
      <StarGoal game="wind-check" />
    </GameLayout>
  );
};
