import { beforeAll, describe, expect, it } from 'vitest';
import { Airport, approachesOf, approachName, isHome, isInteresting, kilometres, loadAirports, makePracticeRound, makeRound, nearestAirports, pickAirports } from './airfield';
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

  it('has India’s newer airports, and practises at them', () => {
    const single: [string, string[]][] = [['VAOZ', ['09', '27']], ['VASD', ['09', '27']], ['VANM', ['08', '26']], ['VIND', ['10', '28']], ['VOGA', ['10', '28']], ['VEAY', ['11', '29']], ['VOKN', ['07', '25']], ['VAJL', ['09', '27']], ['VIMB', ['12', '30']], ['VEJR', ['06', '24']], ['VOSH', ['08', '26']], ['VAJJ', ['08', '16', '26', '34']], ['IN-0024', ['11', '29']]];
    for (const [icao, ways] of single) expect(find(icao) && approachesOf(find(icao)).map(approachName), icao).toEqual(ways);
    expect(approachesOf(find('VOMM')).map(approachName)).toEqual(['07', '12', '25', '30']);
    expect(airports.filter(isHome).length).toBeGreaterThan(290);
    for (const a of airports.filter(isHome)) {
      const names = a.runways.flatMap((r) => r.names);
      expect(new Set(names).size, a.icao).toBe(names.length);
      // India's magnetic north is almost true north, so numbers and headings have to match closely
      for (const way of approachesOf(a)) expect(Math.abs(((way.heading - parseInt(way.names[0], 10) * 10 + 540) % 360) - 180), `${a.icao} ${way.names[0]}`).toBeLessThan(21);
    }
    expect(makeRound(find('IN-0024'), weather(110, 9), now)!.report).toMatch(/^ZZZZ /);
    const rng = seededRng(3);
    const seen = new Set(Array.from({ length: 60 }, () => pickAirports(airports, 14, rng).map((a) => a.icao)).flat());
    for (const icao of ['VAOZ', 'VASD', 'VANM']) expect(seen).toContain(icao);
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
    expect(near('Nashik', 20, 73.79)).toEqual(['VAOZ']);
    expect(near('Shirdi', 19.77, 74.48)).toEqual(['VASD']);
    // Bhilai's own airstrip is closer, but Raipur is where you would land
    expect(near('Bhilai', 21.21, 81.38)).toEqual(['VERP']);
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
      expect(isInteresting(r.airport) || isHome(r.airport)).toBe(true);
      seen.add(r.airport.icao);
    }
    expect(seen.size).toBeGreaterThan(60);
    expect(new Set(pickAirports(airports, 14, rng).map((a) => a.icao)).size).toBe(14);
  });
});
