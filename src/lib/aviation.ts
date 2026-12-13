// Pure rules for the Hangar games. Components own the clock and the drawing.

export type Rng = () => number;

const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];

/* ----------------------------------------------------------- One Runway */

export type WakeCategory = 'Light' | 'Medium' | 'Heavy';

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

const CALLSIGNS = ['Tickr', 'Deferra', 'Verdis', 'Cipher', 'Pesky', 'Samosa', 'Chai', 'Monsoon'];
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
    traffic.push({
      id: traffic.length + 1,
      callsign: `${pick(rng, CALLSIGNS)} ${10 + Math.floor(rng() * 90)}`,
      wake: roll < 0.3 ? 'Heavy' : roll < 0.65 ? 'Medium' : 'Light',
      kind,
      appears: at,
      deadline: at + (kind === 'arrival' ? 10 + rng() * 5 : 16 + rng() * 7),
      slot: -1,
    });
    if (traffic.length >= 3) at += 2 - (at / TRAFFIC_SECONDS) * 0.6;
  }
  // One call sign per shift nods to the 767 that ran dry in 1983
  const glider = 8 + Math.floor(rng() * 12);
  traffic[glider] = { ...traffic[glider], callsign: GLIDER_CALLSIGN, wake: 'Heavy', kind: 'arrival', deadline: traffic[glider].appears + 8 };
  return traffic;
}

export const GLIDER_CALLSIGN = 'Gimli 143';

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

export interface WindRound {
  direction: number;
  speed: number;
  gust: number | null;
  metar: string;
  decoded: [code: string, meaning: string][];
  /** Headings of all four runway ends. */
  headings: number[];
  best: number;
}

export const runwayName = (heading: number) => String(heading / 10).padStart(2, '0');
const opposite = (heading: number) => (heading > 180 ? heading - 180 : heading + 180);

/** Positive headwind is on the nose. Crosswind ignores the side. */
export function windComponents(heading: number, direction: number, speed: number) {
  const angle = ((direction - heading) * Math.PI) / 180;
  // + 0 turns -0 into 0
  return { headwind: Math.round(speed * Math.cos(angle)) + 0, crosswind: Math.round(Math.abs(speed * Math.sin(angle))) };
}

const VISIBILITY = [
  ['9999', 'Visibility 10 km or more'],
  ['6000', 'Visibility 6 km'],
  ['3000 BR', 'Visibility 3 km in mist (brume)'],
  ['2500 HZ', 'Visibility 2.5 km in haze'],
  ['4000 -RA', 'Visibility 4 km in light rain'],
  ['1500 FU', 'Visibility 1.5 km in smoke (fumée)'],
] as const;
const CLOUD = [
  ['FEW020', 'A few clouds at 2,000 ft'],
  ['SCT035', 'Scattered cloud at 3,500 ft'],
  ['BKN012', 'Broken cloud at 1,200 ft'],
  ['OVC008', 'Overcast at 800 ft'],
] as const;

export function makeWindRound(rng: Rng, now: Date): WindRound {
  for (;;) {
    const first = 10 * (1 + Math.floor(rng() * 18));
    const second = ((first + 40 + 10 * Math.floor(rng() * 11) - 10) % 180) + 10;
    const headings = [first, opposite(first), second, opposite(second)];
    const direction = 10 * (1 + Math.floor(rng() * 36));
    const speed = 8 + Math.floor(rng() * 18);
    const ranked = [...headings].sort(
      (a, b) => Math.cos(((direction - b) * Math.PI) / 180) - Math.cos(((direction - a) * Math.PI) / 180)
    );
    const margin =
      windComponents(ranked[0], direction, speed).headwind - windComponents(ranked[1], direction, speed).headwind;
    if (margin < 3) continue; // Too close to call fairly

    const gust = rng() < 0.35 ? speed + 10 + Math.floor(rng() * 6) : null;
    const two = (n: number) => String(n).padStart(2, '0');
    const time = `${two(now.getUTCDate())}${two(now.getUTCHours())}${two(now.getUTCMinutes())}Z`;
    const wind = `${String(direction).padStart(3, '0')}${two(speed)}${gust ? `G${gust}` : ''}KT`;
    const [vis, visMeaning] = pick(rng, VISIBILITY);
    const [cloud, cloudMeaning] = pick(rng, CLOUD);
    const temp = 14 + Math.floor(rng() * 18);
    const dew = temp - 1 - Math.floor(rng() * 8);
    const qnh = 1002 + Math.floor(rng() * 20);
    return {
      direction,
      speed,
      gust,
      headings,
      best: ranked[0],
      metar: `METAR ZZZZ ${time} ${wind} ${vis} ${cloud} ${two(temp)}/${two(dew)} Q${qnh}`,
      decoded: [
        ['ZZZZ', 'What you file for an airfield with no code of its own'],
        [time, `Day ${now.getUTCDate()}, ${two(now.getUTCHours())}:${two(now.getUTCMinutes())} UTC`],
        [wind, `Wind from ${String(direction).padStart(3, '0')}° at ${speed} knots${gust ? `, gusting ${gust}` : ''}`],
        [vis, visMeaning],
        [cloud, cloudMeaning],
        [`${two(temp)}/${two(dew)}`, `${temp} °C, dew point ${dew} °C`],
        [`Q${qnh}`, `Pressure ${qnh} hPa`],
      ],
    };
  }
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

/** Digits one at a time, the way a controller reads them. */
export function spokenDigits(text: string): string {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'niner'];
  return text.replace(/[\d.]+/g, (run) =>
    [...run].map((c) => (c === '.' ? 'decimal' : words[Number(c)])).join(' ')
  );
}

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
    callsign: `${pick(rng, CALLSIGNS)} ${10 + Math.floor(rng() * 90)}`,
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
