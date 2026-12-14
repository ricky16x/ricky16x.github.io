import React, { useEffect, useState } from 'react';
import { Navigation } from 'lucide-react';
import { RouteState } from '../lib/browser';
import { describeSky, describeWind, fetchWeather, Place, PLACE_SOURCE, visitorPlace, Weather, WEATHER_SOURCE } from '../lib/weather';
import { RouteLink } from './RouteLink';

/** The weather near the visitor, right now. Its space is kept while it loads, and stays empty if it can't. */
export const LiveWeather: React.FC<{ onNavigate: (route: RouteState) => void }> = ({ onNavigate }) => {
  const [weather, setWeather] = useState<(Weather & { place: Place }) | null>(null);

  useEffect(() => {
    let cancelled = false;
    visitorPlace()
      .then(async (place) => {
        const [now] = await fetchWeather([place]);
        if (!cancelled) setWeather({ ...now, place });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mt-6 min-h-16 text-sm sm:min-h-12 leading-snug">
      {weather && (
        <div className="animate-line-in flex items-center gap-3">
          <span className="text-3xl font-black tracking-tight">{Math.round(weather.temperature)}°</span>
          {/* Points the way the wind is blowing */}
          <Navigation
            aria-hidden="true"
            className="h-5 w-5 shrink-0 fill-current accent-text"
            style={{ transform: `rotate(${weather.windFrom + 180 - 45}deg)` }}
          />
          <p className="text-secondary">
            <span className="font-bold text-primary">{weather.place.name} now:</span> {describeSky(weather.code, weather.isDay)}, {describeWind(weather)}.{' '}
            <RouteLink to={{ page: 'hangar', game: 'wind-check', live: true }} onNavigate={onNavigate} className="font-bold text-primary underline hover:text-accent">
              Land in this wind
            </RouteLink>{' '}
            <span>
              (weather from{' '}
              <a href={WEATHER_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-primary">
                {WEATHER_SOURCE.label}
              </a>
              , city guessed from your IP by{' '}
              <a href={PLACE_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-primary">
                {PLACE_SOURCE.label}
              </a>
              )
            </span>
          </p>
        </div>
      )}
    </div>
  );
};
