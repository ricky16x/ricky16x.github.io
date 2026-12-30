import { describe, expect, it } from 'vitest';
import VOICE from '../data/voice.json';
import {
  aircraftOf, APPROACH_LEVELS, ApproachState, clearStrip, describeSquawk, FLEET, glideAngle, GLIDER_CALLSIGN, heightCallout, isTowerOver, judgeLanding,
  makeClearance, makeTraffic, papiWhites, POLICIES, readbackMatches, requestRunway, runPolicy, runwayWait, spellOnRadio, staticLevel, throughStatic, wordsToSay,
  startApproach, startTower, stepApproach, stepTower, Strip, TowerState, wakeGap,
  windComponents, windDifficulty,
} from './aviation';

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const strip = (id: number, wake: Strip['wake']): Strip => ({ id, wake, callsign: `T${id}`, kind: 'arrival', appears: 0, deadline: 20, slot: id - 1 });

describe('One Runway', () => {
  const base: TowerState = { ...startTower(1), strips: [strip(1, 'Heavy'), strip(2, 'Light'), strip(3, 'Heavy')] };

  it('holds the runway until the wake has cleared, longer for lighter aircraft', () => {
    const s = clearStrip(base, 1);
    expect(s.moved).toBe(1);
    expect(clearStrip(s, 2)).toBe(s);
    expect(runwayWait(s, s.strips[0])).toBeGreaterThan(runwayWait(s, s.strips[1]));
    const later = { ...s, time: s.time + 2.7 };
    expect(clearStrip(later, 2)).toBe(later);
    expect(clearStrip(later, 3).moved).toBe(2);
  });

  it('lets one aircraft line up and sends it as soon as the runway unlocks', () => {
    let s = requestRunway(requestRunway(base, 1), 2);
    expect([s.moved, s.linedUp]).toEqual([1, 2]);
    expect(requestRunway(s, 2).linedUp).toBeNull();
    for (let i = 0; i < 70; i++) s = stepTower(s, 0.1);
    expect(s.last?.strip.id).toBe(2);
    expect(s.linedUp).toBeNull();
  });

  it('never moves a waiting aircraft to another place on the board', () => {
    const slots = new Map<number, number>();
    let s = startTower(5);
    for (let i = 0; i < 1000 && !isTowerOver(s); i++) {
      for (const x of s.strips) {
        expect(slots.get(x.id) ?? x.slot).toBe(x.slot);
        slots.set(x.id, x.slot);
      }
      expect(new Set(s.strips.map((x) => x.slot)).size).toBe(s.strips.length);
      if (i % 25 === 0 && s.strips[1]) s = clearStrip(s, s.strips[1].id);
      s = stepTower(s, 0.1);
    }
  });

  it('gives every flight a real airline and an aircraft of the right size', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const { callsign, wake } of makeTraffic(seed)) {
        expect(aircraftOf(callsign), callsign).not.toBe('');
        if (callsign !== GLIDER_CALLSIGN) expect(FLEET[wake].map(([airline]) => airline)).toContain(callsign.replace(/ \d+$/, ''));
      }
    }
  });

  it('replays the same traffic for the same seed', () => {
    expect(makeTraffic(42)).toEqual(makeTraffic(42));
    expect(makeTraffic(42)).not.toEqual(makeTraffic(43));
  });

  it('accounts for every aircraft by the end of the shift', () => {
    let s = startTower(9);
    for (let i = 0; i < 2000 && !isTowerOver(s); i++) s = stepTower(s, 0.05);
    expect(isTowerOver(s)).toBe(true);
    expect(s.missed).toBe(makeTraffic(9).length);
  });

  it('can be beaten by thinking ahead, which no textbook policy does', () => {
    const seeds = Array.from({ length: 60 }, (_, i) => i + 1);
    const average = (next: (s: TowerState) => Strip | undefined) =>
      seeds.reduce((sum, seed) => sum + runPolicy(seed, next), 0) / seeds.length;
    // Weighs urgency, the wait now, and the wait it causes the others
    const planner = (s: TowerState) => {
      const cost = (x: Strip) =>
        runwayWait(s, x) + 0.1 * (x.deadline - s.time) +
        s.strips.reduce((sum, y) => (y === x ? sum : sum + wakeGap(x.wake, y.wake)), 0) / s.strips.length;
      return [...s.strips].sort((a, b) => cost(a) - cost(b))[0];
    };
    const textbook = POLICIES.map((p) => average(p.next));
    expect(Math.max(...textbook)).toBeLessThan(makeTraffic(1).length * 0.8);
    expect(average(planner)).toBeGreaterThan(Math.max(...textbook) + 2);
  });
});

describe('Short Final', () => {
  const fly = (level: number, pilot: (s: ApproachState) => -1 | 0 | 1) => {
    let s = startApproach(seeded(3));
    for (let i = 0; i < 6000; i++) {
      const done = judgeLanding(s);
      if (done) return done;
      s = stepApproach(s, pilot(s), APPROACH_LEVELS[level], 1 / 60);
    }
    throw new Error('never landed');
  };
  // Follows the lights, then flares
  const pilot = (s: ApproachState): -1 | 0 | 1 => {
    const want = s.height < 9 ? -0.9 : -3.7 - (glideAngle(s) - 3) * 4;
    return s.vs < want - 0.15 ? 1 : s.vs > want + 0.15 ? -1 : 0;
  };

  it('shows two white lights on the glide path, and reds below it', () => {
    expect(papiWhites({ distance: 1000, height: 1300 * Math.tan((3 * Math.PI) / 180) })).toBe(2);
    expect(papiWhites({ distance: 1000, height: 20 })).toBe(0);
    expect(papiWhites({ distance: 1000, height: 120 })).toBe(4);
  });

  it.each([0, 1, 2, 3])('can be landed well on level %i', (level) => {
    expect(fly(level, pilot)).toMatchObject({ outcome: 'landed' });
    expect(fly(level, pilot).score).toBeGreaterThan(60);
  });

  it('punishes diving and never descending', () => {
    expect(fly(0, () => -1).outcome).toBe('short');
    expect(fly(0, () => 1).outcome).toBe('long');
  });
});

describe('Wind Check', () => {
  it('splits wind into headwind and crosswind', () => {
    expect(windComponents(270, 270, 20)).toEqual({ headwind: 20, crosswind: 0 });
    expect(windComponents(360, 90, 20)).toEqual({ headwind: 0, crosswind: 20 });
  });
});

describe('Readback', () => {
  it('asks for more as rounds go by, and accepts its own values', () => {
    const rng = seeded(13);
    expect(makeClearance(rng, 0).items).toHaveLength(2);
    expect(makeClearance(rng, 20).items).toHaveLength(5);
    for (let i = 0; i < 200; i++) {
      for (const item of makeClearance(rng, i % 12).items) {
        expect(item.phrase).toContain(item.value);
        expect(readbackMatches(item, item.value)).toBe(true);
        expect(readbackMatches(item, '')).toBe(false);
      }
    }
  });

  it('has a recorded word for everything the tower can say', () => {
    expect(wordsToSay('contact approach on 124.95')).toEqual(['contact approach on', 'one', 'two', 'four', 'decimal', 'nine', 'five']);
    expect(wordsToSay('squawk 0▒21')).toEqual(['squawk', 'zero', 'static', 'two', 'one']);
    const rng = seeded(21);
    for (let i = 0; i < 300; i++) {
      const { callsign, items } = makeClearance(rng, i % 12);
      for (const text of [callsign, ...items.map((x) => x.phrase)]) {
        const letters = text.toLowerCase().replace(/[^a-z]/g, '');
        const spoken = wordsToSay(text).filter((w) => Object.hasOwn(VOICE, w));
        expect(spoken).toHaveLength(wordsToSay(text).length);
        // Every letter of the phrase is covered by a recording that isn't a digit
        expect(wordsToSay(text.replace(/[\d.]/g, '')).join('').replace(/ /g, '')).toBe(letters);
      }
    }
  });

  it('starts clear, then loses digits but never words', () => {
    expect([0, 1, 2, 9].map(staticLevel)).toEqual([0, 0, 0.1, 0.5]);
    expect(throughStatic('squawk 0421', 0, seeded(3))).toBe('squawk 0421');
    expect(throughStatic('squawk 0421', 1, seeded(3))).toBe('squawk ▒▒▒▒');
  });

  it('forgives formatting but not digits', () => {
    expect(readbackMatches({ label: 'Heading', phrase: '', value: '040' }, '40')).toBe(true);
    expect(readbackMatches({ label: 'Frequency', phrase: '', value: '124.50' }, '124.5')).toBe(true);
    expect(readbackMatches({ label: 'Squawk', phrase: '', value: '0421' }, '421')).toBe(false);
  });
});

it('gets harder as the wind streak grows', () => {
  expect([0, 3, 6].map(windDifficulty).map((d) => [d.seconds, d.diagram])).toEqual([[null, true], [12, true], [9, false]]);
});

it('calls out heights on the way down', () => {
  expect([40, 30.5, 15, 5].map(heightCallout)).toEqual([null, '100', '50', 'RETARD']);
});

describe('radio', () => {
  it('spells names, drops accents and skips what has no word', () => {
    expect(spellOnRadio('Zoé 9!').map((l) => l.word)).toEqual(['Zulu', 'Oscar', 'Echo', 'Niner']);
  });

  it('knows squawk codes are octal', () => {
    expect(describeSquawk('1289').ok).toBe(false);
    expect(describeSquawk('7777').text).toContain('4095');
  });
});
