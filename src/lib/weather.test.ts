import { describe, expect, it } from 'vitest';
import { buildUrl, parseRoute } from './browser';
import { compassPoint, describeSky, describeWind, parseLocation, parseWeather, Weather } from './weather';

const weather = (over: Partial<Weather> = {}): Weather => ({
  temperature: 21.4, code: 0, isDay: true, windSpeed: 14, windFrom: 270, gust: 18, pressure: 1012.6, ...over,
});

describe('live weather', () => {
  it('reads a reply and refuses a broken one', () => {
    const current = { temperature_2m: 11.1, weather_code: 0, is_day: 0, wind_speed_10m: 3, wind_direction_10m: 285, wind_gusts_10m: 5.4, pressure_msl: 1017.8 };
    expect(parseWeather({ current })).toMatchObject({ temperature: 11.1, isDay: false, windFrom: 285 });
    expect(() => parseWeather({ current: { ...current, wind_speed_10m: null } })).toThrow();
    expect(() => parseWeather(null)).toThrow();
  });

  it('puts codes and degrees into words', () => {
    expect([0, 3, 45, 61, 95].map((c) => describeSky(c))).toEqual(['clear sky', 'overcast', 'fog', 'rain', 'thunderstorms']);
    expect([0, 285, 350, -90].map(compassPoint)).toEqual(['north', 'west', 'north', 'west']);
    expect(describeWind(weather({ windSpeed: 0.3 }))).toBe('calm wind');
  });

  it('takes a city from an IP lookup, and nothing less', () => {
    expect(parseLocation({ city: 'Pune', latitude: '18.52', longitude: '73.85' })).toEqual({ name: 'Pune', lat: 18.52, lon: 73.85 });
    expect(parseLocation({ country: 'India', latitude: '21.99', longitude: '79.00' })).toBeNull();
    expect(parseLocation({ city: 'Pune', latitude: 'nil', longitude: 'nil' })).toBeNull();
    expect(parseLocation(null)).toBeNull();
  });

  it('has an address that opens Wind Check live', () => {
    const route = { page: 'hangar', game: 'wind-check', live: true } as const;
    expect(parseRoute(buildUrl(route))).toEqual(route);
    expect(parseRoute('/hangar/radar/?wind=live')).toEqual({ page: 'hangar', game: 'radar' });
  });
});
