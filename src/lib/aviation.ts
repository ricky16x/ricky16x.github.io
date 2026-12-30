// Pure rules for the Hangar games. Components own the clock and the drawing.

import type { VoiceClip } from './sound';

export type Rng = () => number;

const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];

export type WakeCategory = 'Light' | 'Medium' | 'Heavy';

/* ---------------------------------------------------------------- Fleet */

/** Real airlines, each with an aircraft it really flies in that wake category. */
export const FLEET: Record<WakeCategory, readonly (readonly [airline: string, aircraft: string])[]> = {
  Heavy: [
    ['Air India', 'Boeing 787'], ['Emirates', 'Boeing 777'], ['Qatar Airways', 'Airbus A350'],
    ['Lufthansa', 'Boeing 747'], ['Qantas', 'Airbus A330'], ['Etihad', 'Boeing 787'],
  ],
  Medium: [
    ['IndiGo', 'Airbus A320'], ['Akasa Air', 'Boeing 737'], ['SpiceJet', 'Boeing 737'],
    ['KLM', 'Boeing 737'], ['Finnair', 'Airbus A321'], ['Air France', 'Airbus A220'],
  ],
  Light: [
    ['IndiaOne Air', 'Cessna Caravan'], ['Loganair', 'BN Islander'], ['Harbour Air', 'DHC Beaver'], ['Cape Air', 'Cessna 402'],
  ],
};

const flightNumber = (rng: Rng) => 10 + Math.floor(rng() * 90);

/** An airline that flies something this big, and a flight number. */
export const makeCallsign = (rng: Rng, wake: WakeCategory) => `${pick(rng, FLEET[wake])[0]} ${flightNumber(rng)}`;

/** What a flight is flown with, from its call sign. */
export function aircraftOf(callsign: string): string {
  if (callsign === GLIDER_CALLSIGN) return 'Boeing 767';
  const airline = callsign.replace(/ \d+$/, '');
  return Object.values(FLEET).flat().find(([name]) => name === airline)?.[1] ?? '';
}

/* ----------------------------------------------------------- One Runway */

export interface Strip {
  id: number;
  callsign: string;
  wake: WakeCategory;
  kind: 'arrival' | 'departure';
  /** Seconds into the shift when it calls in, and when it gives up. */
  appears: number;
  deadline: number;
  /** Place on the board. It never moves, so nothing shifts under the pointer. */
  slot: number;
}

export interface TowerState {
  time: number;
  /** Still to call in, in order. */
  upcoming: Strip[];
  strips: Strip[];
  /** The aircraft most recently given the runway, and when. */
  last: { strip: Strip; at: number } | null;
  /** Told to line up: goes by itself the moment the runway unlocks. */
  linedUp: number | null;
  moved: number;
  missed: number;
}

const TRAFFIC_SECONDS = 48;

/** Small repeatable generator, so the same traffic can be replayed and fairly compared. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seconds the runway stays locked. Big wakes take longer to settle for small followers. */
export function wakeGap(leader: WakeCategory, follower: WakeCategory): number {
  if (leader === 'Heavy') return { Heavy: 2.6, Medium: 4.5, Light: 6.5 }[follower];
  if (leader === 'Medium' && follower === 'Light') return 4.5;
  return 1.6;
}

export function runwayWait(state: TowerState, strip: Strip): number {
  if (!state.last) return 0;
  return Math.max(0, state.last.at + wakeGap(state.last.strip.wake, strip.wake) - state.time);
}

/** A whole shift of traffic, busier towards the end. */
export function makeTraffic(seed: number): Strip[] {
  const rng = seededRng(seed);
  const traffic: Strip[] = [];
  let at = 0;
  while (at < TRAFFIC_SECONDS) {
    const roll = rng();
    const kind = rng() < 0.55 ? 'arrival' : 'departure';
    const wake: WakeCategory = roll < 0.3 ? 'Heavy' : roll < 0.65 ? 'Medium' : 'Light';
    traffic.push({
      id: traffic.length + 1,
      callsign: makeCallsign(rng, wake),
      wake,
      kind,
      appears: at,
      deadline: at + (kind === 'arrival' ? 10 + rng() * 5 : 16 + rng() * 7),
      slot: -1,
    });
    if (traffic.length >= 3) at += 2 - (at / TRAFFIC_SECONDS) * 0.6;
  }
  // One flight per shift is the 767 that ran dry in 1983 and glided to Gimli
  const glider = 8 + Math.floor(rng() * 12);
  traffic[glider] = { ...traffic[glider], callsign: GLIDER_CALLSIGN, wake: 'Heavy', kind: 'arrival', deadline: traffic[glider].appears + 8 };
  return traffic;
}

export const GLIDER_CALLSIGN = 'Air Canada 143';

/** Gives newcomers the first free places on the board. */
function seat(strips: Strip[]): Strip[] {
  const taken = new Set(strips.map((s) => s.slot));
  return strips.map((s) => {
    if (s.slot >= 0) return s;
    let slot = 0;
    while (taken.has(slot)) slot += 1;
    taken.add(slot);
    return { ...s, slot };
  });
}

export function startTower(seed: number): TowerState {
  const traffic = makeTraffic(seed);
  return {
    time: 0,
    upcoming: traffic.filter((s) => s.appears > 0),
    strips: seat(traffic.filter((s) => s.appears === 0)),
    last: null,
    linedUp: null,
    moved: 0,
    missed: 0,
  };
}

export const isTowerOver = (state: TowerState) => state.upcoming.length === 0 && state.strips.length === 0;

export function stepTower(state: TowerState, dt: number): TowerState {
  if (isTowerOver(state)) return state;
  const time = state.time + dt;
  const waiting = [...state.strips, ...state.upcoming.filter((s) => s.appears <= time)];
  const strips = seat(waiting.filter((s) => s.deadline > time));
  const next = {
    ...state,
    time,
    strips,
    upcoming: state.upcoming.filter((s) => s.appears > time),
    missed: state.missed + waiting.length - strips.length,
    linedUp: strips.some((s) => s.id === state.linedUp) ? state.linedUp : null,
  };
  return next.linedUp === null ? next : clearStrip(next, next.linedUp);
}

/** Hands the runway to one aircraft. Does nothing while the lock is held. */
export function clearStrip(state: TowerState, id: number): TowerState {
  const strip = state.strips.find((s) => s.id === id);
  if (!strip || runwayWait(state, strip) > 0) return state;
  return {
    ...state,
    strips: state.strips.filter((s) => s.id !== id),
    last: { strip, at: state.time },
    linedUp: state.linedUp === id ? null : state.linedUp,
    moved: state.moved + 1,
  };
}

/** What a click does: go now if the runway is free, otherwise line up (or step back out of line). */
export function requestRunway(state: TowerState, id: number): TowerState {
  const strip = state.strips.find((s) => s.id === id);
  if (!strip) return state;
  if (runwayWait(state, strip) <= 0) return clearStrip(state, id);
  return { ...state, linedUp: state.linedUp === id ? null : id };
}

export const POLICIES: { name: string; rule: string; next: (s: TowerState) => Strip | undefined }[] = [
  { name: 'FIFO queue', rule: 'first to call goes first', next: (s) => s.strips[0] },
  {
    name: 'Earliest deadline first',
    rule: 'most urgent goes first',
    next: (s) => [...s.strips].sort((a, b) => a.deadline - b.deadline)[0],
  },
  {
    name: 'Shortest job first',
    rule: 'smallest wait goes first',
    next: (s) => [...s.strips].sort((a, b) => runwayWait(s, a) - runwayWait(s, b) || a.deadline - b.deadline)[0],
  },
];

/** Works a whole shift by one fixed rule and returns how many aircraft it moved. */
export function runPolicy(seed: number, next: (s: TowerState) => Strip | undefined): number {
  let state = startTower(seed);
  while (!isTowerOver(state)) {
    const strip = next(state);
    if (strip) state = clearStrip(state, strip.id);
    state = stepTower(state, 0.1);
  }
  return state.moved;
}

/* ---------------------------------------------------------- Short Final */

export interface ApproachLevel {
  name: string;
  hint: string;
  /** Peak vertical push from the wind, in m/s². */
  gust: number;
  fog: boolean;
  showPath: boolean;
  storm?: boolean;
}

export const APPROACH_LEVELS: ApproachLevel[] = [
  { name: 'Calm', hint: 'Still air, and the glide path is drawn for you.', gust: 0, fog: false, showPath: true },
  { name: 'Gusty', hint: 'No drawn path. The wind has opinions.', gust: 1.7, fog: false, showPath: false },
  { name: 'Fog', hint: 'The runway hides until the last few seconds. Trust the four lights.', gust: 1.1, fog: true, showPath: false },
  { name: 'Storm', hint: 'Rain, lightning and the strongest gusts of all. Small corrections, early.', gust: 2.5, fog: false, showPath: false, storm: true },
];

export interface ApproachState {
  time: number;
  /** Metres to the runway threshold. Negative once over the runway. */
  distance: number;
  height: number;
  /** Vertical speed in m/s, positive up. */
  vs: number;
  /** Where the controls are, -1 to 1. They chase the pilot’s input instead of jumping to it. */
  stick: number;
  phase: number;
}

export interface Landing {
  outcome: 'short' | 'long' | 'landed';
  feetPerMinute: number;
  /** Metres past the threshold. */
  touchdown: number;
  title: string;
  /** 0 to 100. */
  score: number;
}

export const GROUND_SPEED = 70;
export const START_DISTANCE = 1400;
/** The PAPI stands beside the aiming point. */
export const AIM_POINT = 300;
export const LANDING_LIMIT = 900;
const PAPI_ANGLES = [2.5, 2.83, 3.17, 3.5];

export function startApproach(rng: Rng): ApproachState {
  return { time: 0, distance: START_DISTANCE, height: 89 * (0.88 + rng() * 0.3), vs: -3.7, stick: 0, phase: rng() * 6.28 };
}

export function glideAngle(s: Pick<ApproachState, 'distance' | 'height'>): number {
  return (Math.atan2(s.height, s.distance + AIM_POINT) * 180) / Math.PI;
}

/** How many of the four lights show white. Two is on the glide path. */
export function papiWhites(s: Pick<ApproachState, 'distance' | 'height'>): number {
  const angle = glideAngle(s);
  return PAPI_ANGLES.filter((a) => angle > a).length;
}

export function stepApproach(s: ApproachState, input: number, level: ApproachLevel, dt: number): ApproachState {
  const time = s.time + dt;
  const wind = level.gust * (0.65 * Math.sin(time * 0.9 + s.phase) + 0.35 * Math.sin(time * 2.3 + s.phase * 2));
  const stick = s.stick + (input - s.stick) * Math.min(1, dt * 9);
  const vs = Math.max(-12, Math.min(4, s.vs + (stick * 5 + wind) * dt));
  return { ...s, time, vs, stick, distance: s.distance - GROUND_SPEED * dt, height: Math.max(0, s.height + vs * dt) };
}

/** A picture between two physics steps, so motion stays even at any refresh rate. */
export function blendApproach(a: ApproachState, b: ApproachState, t: number): ApproachState {
  const mix = (x: number, y: number) => x + (y - x) * t;
  return { ...b, time: mix(a.time, b.time), distance: mix(a.distance, b.distance), height: mix(a.height, b.height), vs: mix(a.vs, b.vs) };
}

/** The result once the flight is over, or null while still flying. */
export function judgeLanding(s: ApproachState): Landing | null {
  const touchdown = Math.round(-s.distance);
  const feetPerMinute = Math.round(Math.max(0, -s.vs) * 196.85);
  if (s.height > 0) {
    if (touchdown < LANDING_LIMIT) return null;
    return { outcome: 'long', feetPerMinute, touchdown, title: 'Going around', score: 0 };
  }
  if (touchdown < 0) return { outcome: 'short', feetPerMinute, touchdown, title: 'Short of the runway', score: 0 };
  const softness = Math.max(0, 1 - Math.max(0, feetPerMinute - 100) / 700);
  const accuracy = Math.max(0, 1 - Math.abs(touchdown - AIM_POINT - 100) / 600);
  const title =
    feetPerMinute <= 150 ? 'Nobody woke up' : feetPerMinute <= 300 ? 'A good landing' : feetPerMinute <= 600 ? 'Firm, but fine' : 'Maintenance would like a word';
  return { outcome: 'landed', feetPerMinute, touchdown, title, score: Math.round(softness * 65 + accuracy * 35) };
}

/** What the aircraft calls out on the way down, as Airbus cockpits do. */
export function heightCallout(heightMetres: number): string | null {
  const feet = heightMetres * 3.281;
  if (feet <= 0 || feet > 104) return null;
  if (feet <= 22) return 'RETARD';
  return ['30', '40', '50', '100'].find((c) => feet <= Number(c) + 4 && feet > Number(c) - 6) ?? null;
}

/* ----------------------------------------------------------- Wind Check */

/** Positive headwind is on the nose. Crosswind ignores the side. */
export function windComponents(heading: number, direction: number, speed: number) {
  const angle = ((direction - heading) * Math.PI) / 180;
  // + 0 turns -0 into 0
  return { headwind: Math.round(speed * Math.cos(angle)) + 0, crosswind: Math.round(Math.abs(speed * Math.sin(angle))) };
}

/** Streaks add a clock, then take the diagram away. */
export function windDifficulty(streak: number): { seconds: number | null; diagram: boolean } {
  if (streak < 3) return { seconds: null, diagram: true };
  return streak < 6 ? { seconds: 12, diagram: true } : { seconds: 9, diagram: false };
}

/* ------------------------------------------------------------- Readback */

export interface ClearanceItem {
  label: string;
  /** How it reads in the clearance. */
  phrase: string;
  value: string;
}

export interface Clearance {
  callsign: string;
  items: ClearanceItem[];
  /** How long it stays on screen. */
  seconds: number;
}

export const READBACK_LIVES = 3;
/** Times a game you can ask the tower to repeat itself. */
export const READBACK_REPEATS = 3;

const DIGITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'] as const;
const RECORDED = [
  'turn left heading', 'turn right heading', 'climb to flight level', 'descend to flight level', 'contact approach on', 'squawk', 'speed', 'knots',
  'air india', 'emirates', 'qatar airways', 'lufthansa', 'qantas', 'etihad', 'indigo', 'akasa air', 'spicejet', 'klm', 'finnair', 'air france',
] as const;

/**
 * A phrase as the recorded words that say it, with digits one at a time the way controllers read them.
 * Digits already lost to static stay lost. Anything without a recording is left out.
 */
export function wordsToSay(phrase: string): VoiceClip[] {
  const words: VoiceClip[] = [];
  let rest = phrase.toLowerCase();
  while (rest) {
    const known = RECORDED.find((r) => rest.startsWith(r));
    if (known) words.push(known);
    else if (/^\d/.test(rest)) words.push(DIGITS[Number(rest[0])]);
    else if (rest[0] === '.') words.push('decimal');
    else if (rest[0] === '▒') words.push('static');
    rest = rest.slice(known?.length ?? 1);
  }
  return words;
}

/** Airlines the tower has a recording of. */
const SPOKEN = [...FLEET.Heavy, ...FLEET.Medium].map(([airline]) => airline);

export function makeClearance(rng: Rng, round: number): Clearance {
  const heading = String(10 * (1 + Math.floor(rng() * 36))).padStart(3, '0');
  const level = String(10 * (18 + Math.floor(rng() * 23)));
  const squawk = Array.from({ length: 4 }, () => Math.floor(rng() * 8)).join('');
  const frequency = `${118 + Math.floor(rng() * 18)}.${String(5 * Math.floor(rng() * 20)).padStart(2, '0')}`;
  const speed = String(10 * (18 + Math.floor(rng() * 13)));
  const pool: ClearanceItem[] = [
    { label: 'Heading', phrase: `turn ${rng() < 0.5 ? 'left' : 'right'} heading ${heading}`, value: heading },
    { label: 'Flight level', phrase: `${rng() < 0.5 ? 'climb' : 'descend'} to flight level ${level}`, value: level },
    { label: 'Squawk', phrase: `squawk ${squawk}`, value: squawk },
    { label: 'Speed', phrase: `speed ${speed} knots`, value: speed },
    { label: 'Frequency', phrase: `contact approach on ${frequency}`, value: frequency },
  ];
  const count = Math.min(pool.length, 2 + Math.floor(round / 2));
  while (pool.length > count) pool.splice(Math.floor(rng() * pool.length), 1);
  return {
    callsign: `${pick(rng, SPOKEN)} ${flightNumber(rng)}`,
    items: pool,
    seconds: Math.max(1.2 * count, 1.5 + 1.6 * count - round * 0.15),
  };
}

/** How much of a transmission static eats at any moment. None while you learn, up to half later on. */
export const staticLevel = (round: number) => Math.min(0.5, Math.max(0, round - 1) * 0.1);

/** One moment of a noisy channel. Only digits are lost, since words are easy to guess. */
export const throughStatic = (text: string, level: number, rng: Rng) => text.replace(/\d/g, (d) => (rng() < level ? '▒' : d));

/** Punctuation and leading zeros are forgiven. Wrong digits are not. */
export function readbackMatches(item: ClearanceItem, answer: string): boolean {
  const digits = (text: string) => text.replace(/\D/g, '');
  if (item.label === 'Squawk') return digits(answer) === item.value;
  if (item.label === 'Frequency') return /\d/.test(answer) && Number(answer.replace(/[ ,]/g, '.')) === Number(item.value);
  return digits(answer) !== '' && Number(digits(answer)) === Number(item.value);
}

/* --------------------------------------------------------- Radio words */

// word, Morse
const RADIO: Record<string, [string, string]> = {
  A: ['Alfa', '.-'], B: ['Bravo', '-...'], C: ['Charlie', '-.-.'], D: ['Delta', '-..'], E: ['Echo', '.'],
  F: ['Foxtrot', '..-.'], G: ['Golf', '--.'], H: ['Hotel', '....'], I: ['India', '..'], J: ['Juliett', '.---'],
  K: ['Kilo', '-.-'], L: ['Lima', '.-..'], M: ['Mike', '--'], N: ['November', '-.'], O: ['Oscar', '---'],
  P: ['Papa', '.--.'], Q: ['Quebec', '--.-'], R: ['Romeo', '.-.'], S: ['Sierra', '...'], T: ['Tango', '-'],
  U: ['Uniform', '..-'], V: ['Victor', '...-'], W: ['Whiskey', '.--'], X: ['X-ray', '-..-'], Y: ['Yankee', '-.--'],
  Z: ['Zulu', '--..'],
  0: ['Zero', '-----'], 1: ['One', '.----'], 2: ['Two', '..---'], 3: ['Tree', '...--'], 4: ['Fower', '....-'],
  5: ['Fife', '.....'], 6: ['Six', '-....'], 7: ['Seven', '--...'], 8: ['Eight', '---..'], 9: ['Niner', '----.'],
};

export interface RadioLetter {
  char: string;
  word: string;
  morse: string;
}

/** Accents are dropped first, so é is sent as e. Anything else unknown is skipped. */
export function spellOnRadio(text: string): RadioLetter[] {
  return [...text.normalize('NFD').toUpperCase()].flatMap((char) =>
    Object.hasOwn(RADIO, char) ? [{ char, word: RADIO[char][0], morse: RADIO[char][1] }] : []
  );
}

/* -------------------------------------------------------------- Squawk */

export function describeSquawk(code: string): { text: string; ok: boolean } {
  if (!/^\d{4}$/.test(code)) return { ok: false, text: 'Usage: squawk <four digits>, for example squawk 7600' };
  if (/[89]/.test(code)) return { ok: false, text: `${code} can’t exist. Transponder codes are octal, so no digit goes past 7.` };
  const known: Record<string, string> = {
    '7700': 'General emergency.',
    '7600': 'Radio failure. Expect light signals from the tower.',
    '7500': 'Unlawful interference. Please pick another number.',
    '7000': 'Visual flying in much of Europe.',
    '1200': 'Visual flying in the United States.',
  };
  return { ok: true, text: `${code}: ${known[code] ?? `one of 4,096 codes, number ${parseInt(code, 8)} in decimal. Radar contact.`}` };
}
