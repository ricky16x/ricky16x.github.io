import { describe, expect, it } from 'vitest';
import { buildUrl, parseRoute } from './browser';
import { compassPoint, describeSky, describeWind, parseLocation, parseWeather, skyKind, capitalOf, Weather } from './weather';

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
    expect(parseLocation({ success: true, city: 'Bern', latitude: 46.95, longitude: 7.45 })).toEqual({ name: 'Bern', lat: 46.95, lon: 7.45 });
    expect(parseLocation({ success: false, message: 'Reserved range' })).toBeNull();
    // What GeoJS says about a VPN in Switzerland
    expect(parseLocation({ country: 'Switzerland', latitude: '47.1449', longitude: '8.1551' })).toBeNull();
    expect(parseLocation({ country: 'India', latitude: '21.99', longitude: '79.00' })).toBeNull();
    expect(parseLocation({ city: 'Pune', latitude: 'nil', longitude: 'nil' })).toBeNull();
    expect(parseLocation(null)).toBeNull();
  });

  it('uses the capital when only the country is known', async () => {
    expect(await capitalOf('CH')).toEqual({ name: 'Bern', lat: 46.95, lon: 7.45, standsFor: { country: 'Switzerland', as: 'capital' } });
    expect(await capitalOf('in')).toMatchObject({ name: 'New Delhi' });
    expect(await capitalOf('PS')).toMatchObject({ standsFor: { as: 'largest city' } });
    expect(await capitalOf('XX')).toBeNull();
    expect(await capitalOf(undefined)).toBeNull();
  });

  it('has a picture for every weather code', () => {
    expect([0, 1, 3, 45, 53, 63, 73, 81, 86, 95, 99].map(skyKind)).toEqual(['clear', 'few clouds', 'overcast', 'fog', 'drizzle', 'rain', 'snow', 'rain', 'snow', 'thunder', 'thunder']);
  });

  it('copes when the extra readings are missing', () => {
    const current = { temperature_2m: 11, weather_code: 0, is_day: 0, wind_speed_10m: 3, wind_direction_10m: 285, wind_gusts_10m: 5, pressure_msl: 1017, relative_humidity_2m: 49, visibility: null };
    expect(parseWeather({ current })).toMatchObject({ humidity: 49, visibility: undefined, rain: undefined });
  });

  it('has an address that opens Wind Check live', () => {
    const route = { page: 'hangar', game: 'wind-check', live: true } as const;
    expect(parseRoute(buildUrl(route))).toEqual(route);
    expect(parseRoute('/hangar/radar/?wind=live')).toEqual({ page: 'hangar', game: 'radar' });
  });
});
