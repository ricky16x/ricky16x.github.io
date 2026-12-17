import React, { useEffect, useState } from 'react';
import { Droplets, Eye, Gauge, Navigation, Thermometer, Umbrella } from 'lucide-react';
import { RouteState } from '../lib/browser';
import { compassPoint, describeSky, fetchWeather, CAPITAL_SOURCE, Source, VisitorPlace, visitorPlace, Weather, WEATHER_SOURCE } from '../lib/weather';
import { RouteLink } from './RouteLink';
import { WeatherIcon } from './WeatherIcon';

/** One reading: a symbol, the figure, and its name for screen readers and on hover. */
const Reading: React.FC<{ name: string; value: string; children: React.ReactNode }> = ({ name, value, children }) => (
  <li className="flex items-center gap-1.5" title={name}>
    <span aria-hidden="true" className="accent-text">
      {children}
    </span>
    <span className="sr-only">{name}: </span>
    <span className="font-bold">{value}</span>
  </li>
);

const Credit: React.FC<{ source: Source }> = ({ source }) => (
  <a href={source.url} target="_blank" rel="noreferrer" className="underline hover:text-primary">
    {source.label}
  </a>
);

/** How this city was chosen. */
const Origin: React.FC<{ place: VisitorPlace }> = ({ place }) => {
  if (!place.source) return <>I couldn’t tell your city, so this is where I live.</>;
  if (!place.standsFor) {
    return (
      <>
        City guessed from your IP by <Credit source={place.source} />.
      </>
    );
  }
  return (
    <>
      Your IP only gives {place.standsFor.country}, so this is its {place.standsFor.as} (<Credit source={place.source} />, <Credit source={CAPITAL_SOURCE} />).
    </>
  );
};

const distance = (metres: number) => (metres >= 9950 ? '10+ km' : `${(metres / 1000).toFixed(1)} km`);

/** The weather near the visitor, right now. Its space is kept while it loads, and given up if it can't. */
export const LiveWeather: React.FC<{ onNavigate: (route: RouteState) => void; className?: string }> = ({ onNavigate, className = 'mt-7' }) => {
  const [weather, setWeather] = useState<(Weather & { place: VisitorPlace }) | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      visitorPlace()
        .then(async (place) => {
          const [now] = await fetchWeather([place]);
          if (cancelled) return;
          setWeather({ ...now, place });
          setFailed(false);
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        });
    };
    load();
    // Coming back to the tab or the network is when a VPN has most likely been switched
    const onReturn = () => {
      if (!document.hidden) load();
    };
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('online', onReturn);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('online', onReturn);
    };
  }, []);

  if (failed && !weather) return <p className={`${className} text-secondary`}>The weather service didn’t answer. Try again in a minute.</p>;

  return (
    <div className={`${className} min-h-42 text-sm leading-snug sm:min-h-36`}>
      {weather && (
        <section aria-label={`Weather in ${weather.place.name}`} className="animate-line-in border-t border-subtle pt-4">
          <div className="flex items-center gap-3">
            <WeatherIcon code={weather.code} isDay={weather.isDay} className="h-10 w-10" />
            <span className="text-4xl font-black tracking-tight">{Math.round(weather.temperature)}°</span>
            <p className="text-base leading-tight">
              <span className="block font-extrabold">{weather.place.name}</span>
              <span className="text-secondary">{describeSky(weather.code, weather.isDay)}, right now</span>
            </p>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            <Reading name={`Wind from the ${compassPoint(weather.windFrom)}`} value={`${Math.round(weather.windSpeed)} kt`}>
              {/* Points the way the wind is blowing */}
              <Navigation className="h-4 w-4 fill-current" style={{ transform: `rotate(${weather.windFrom + 180 - 45}deg)` }} />
            </Reading>
            {weather.feelsLike !== undefined && (
              <Reading name="Feels like" value={`${Math.round(weather.feelsLike)}°`}>
                <Thermometer className="h-4 w-4" />
              </Reading>
            )}
            {weather.humidity !== undefined && (
              <Reading name="Humidity" value={`${Math.round(weather.humidity)}%`}>
                <Droplets className="h-4 w-4" />
              </Reading>
            )}
            {weather.rain !== undefined && (
              <Reading name="Rain or snow in the last 15 minutes" value={`${weather.rain.toFixed(weather.rain > 0 ? 1 : 0)} mm`}>
                <Umbrella className="h-4 w-4" />
              </Reading>
            )}
            {weather.visibility !== undefined && (
              <Reading name="Visibility" value={distance(weather.visibility)}>
                <Eye className="h-4 w-4" />
              </Reading>
            )}
            <Reading name="Pressure" value={`${Math.round(weather.pressure)} hPa`}>
              <Gauge className="h-4 w-4" />
            </Reading>
          </ul>
          <p className="mt-3 text-secondary">
            <RouteLink to={{ page: 'hangar', game: 'wind-check', live: true }} onNavigate={onNavigate} className="font-bold text-primary underline hover:text-accent">
              Land in this wind
            </RouteLink>
            . <Origin place={weather.place} /> Weather from <Credit source={WEATHER_SOURCE} />.
          </p>
        </section>
      )}
    </div>
  );
};
