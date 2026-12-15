import { beforeAll, describe, expect, it } from 'vitest';
import { Airport, approachesOf, approachName, isInteresting, kilometres, loadAirports, makePracticeRound, makeRound, nearestAirports, pickAirports } from './airfield';
import { seededRng, windComponents } from './aviation';
import { NEW_DELHI, Weather } from './weather';

const weather = (windFrom: number, windSpeed: number): Weather => ({ temperature: 11.2, code: 0, isDay: false, windSpeed, windFrom, gust: windSpeed, pressure: 1017.6 });
const now = new Date('2026-12-14T17:05:00Z');

describe('real airports', () => {
  let airports: Airport[];
  const find = (icao: string) => airports.find((a) => a.icao === icao)!;
  beforeAll(async () => {
    airports = await loadAirports();
  });

  it('has thousands of them, each listed once', () => {
    expect(airports.length).toBeGreaterThan(4000);
    expect(new Set(airports.map((a) => a.icao)).size).toBe(airports.length);
  });

  it('knows the layouts I can check by hand', () => {
    expect(approachesOf(find('VIDP')).map(approachName)).toEqual(['09', '10 / 11L / 11R', '27', '28 / 29L / 29R']);
    expect(approachesOf(find('VABB')).map(approachName)).toEqual(['09', '14', '27', '32']);
    expect(approachesOf(find('KJFK')).map(approachName)).toEqual(['04L / 04R', '13L / 13R', '22L / 22R', '31L / 31R']);
  });

  it('points every runway the way its number says, allowing for magnetic north', () => {
    const off = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
    // Magnetic north strays much further from true north near the poles
    for (const a of airports.filter((x) => x.large && Math.abs(x.lat) < 55)) {
      for (const way of approachesOf(a)) expect(off(way.heading, parseInt(way.names[0], 10) * 10), `${a.icao} ${way.names[0]}`).toBeLessThan(40);
    }
  });

  it('finds the airport for a city', () => {
    const near = (name: string, lat: number, lon: number, count = 1) => nearestAirports(airports, { name, lat, lon }, count).map((a) => a.icao);
    expect(near('New Delhi', NEW_DELHI.lat, NEW_DELHI.lon)).toEqual(['VIDP']);
    expect(near('Lucknow', 26.84, 80.92)).toEqual(['VILK']);
    // A town with no airport of its own, and the order to try others in
    expect(near('Agra side village', 27.3, 78.4, 3)).toHaveLength(3);
    const bern = nearestAirports(airports, { name: 'Bern', lat: 46.95, lon: 7.45 }, 10);
    const km = bern.map((a) => kilometres(a, { lat: 46.95, lon: 7.45 }));
    expect(km).toEqual([...km].sort((a, b) => a - b));
    expect(km[9]).toBeLessThan(250);
    expect(Math.round(kilometres(find('VIDP'), find('VABB')) / 10)).toBe(114);
  });

  it('accepts every direction the wind treats the same, and skips a calm', () => {
    const delhi = makeRound(find('VIDP'), weather(288, 3), now)!;
    expect(delhi.report).toBe('VIDP 141705Z 29003KT 11 Q1018');
    expect(delhi.good.map((i) => approachName(delhi.approaches[i]))).toEqual(['27', '28 / 29L / 29R']);
    expect(makeRound(find('VIDP'), weather(288, 1), now)).toBeNull();
    expect(makeRound(find('VILK'), weather(0, 9), now)).toBeNull();
  });

  it('always practises with one clearly best direction, at varied airports', () => {
    const rng = seededRng(7);
    const seen = new Set<string>();
    for (let i = 0; i < 150; i++) {
      const r = makePracticeRound(airports, now, rng);
      const winds = r.approaches.map((a) => windComponents(a.heading, r.direction, r.speed).headwind);
      expect(r.good).toHaveLength(1);
      expect(winds[r.good[0]]).toBe(Math.max(...winds));
      expect(isInteresting(r.airport)).toBe(true);
      seen.add(r.airport.icao);
    }
    expect(seen.size).toBeGreaterThan(60);
    expect(new Set(pickAirports(airports, 14, rng).map((a) => a.icao)).size).toBe(14);
  });
});
