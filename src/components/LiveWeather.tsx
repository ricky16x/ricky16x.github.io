import React, { useEffect, useId, useState } from 'react';
import { RouteState } from '../lib/browser';
import { compassPoint, describeSky, fetchWeather, VisitorPlace, visitorPlace, Weather } from '../lib/weather';
import { clamp01 } from '../lib/reveal';
import { RouteLink } from './RouteLink';
import { WeatherIcon } from './WeatherIcon';

/** One reading: a symbol that shows the value too, then the figure. Its name is for screen readers and on hover. */
const Reading: React.FC<{ name: string; value: string; unit?: string; children: React.ReactNode }> = ({ name, value, unit, children }) => (
  <li className="flex items-center gap-1.5" title={name}>
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
    <span className="sr-only">{name}: </span>
    <span className="font-semibold">{value}</span>
    {unit && <span className="-ml-0.5 text-[0.8rem] text-secondary">{unit}</span>}
  </li>
);

const DROP = 'M12 2.7 6.3 8.4a8 8 0 1 0 11.4 0Z';
const LIT = { fill: 'var(--accent)', stroke: 'none' };

const Readings: React.FC<{ weather: Weather }> = ({ weather }) => {
  const clip = useId();
  const { feelsLike, humidity, rain, visibility } = weather;
  return (
    <ul className="flex flex-wrap gap-x-4.5 gap-y-1.5 tabular-nums">
      <Reading name={`Wind from the ${compassPoint(weather.windFrom)}`} value={`${Math.round(weather.windSpeed)}`} unit="kt">
        {/* Points the way the wind is blowing */}
        <g style={{ transform: `rotate(${weather.windFrom + 180 - 45}deg)`, transformOrigin: '12px 12px' }}>
          <path d="M3 11 22 2l-9 19-2-8Z" className="wind-sway" {...LIT} />
        </g>
      </Reading>
      {feelsLike !== undefined && (
        <Reading name="Feels like" value={`${Math.round(feelsLike)}°`}>
          <path d="M14 14.8V4.5a2.5 2.5 0 0 0-5 0v10.3a4.5 4.5 0 1 0 5 0Z" />
          <path d={`M11.5 ${15.5 - 10 * clamp01((feelsLike + 5) / 50)}V18`} stroke="var(--accent)" strokeWidth="2.6" />
          <circle cx="11.5" cy="18.3" r="1.7" {...LIT} />
        </Reading>
      )}
      {humidity !== undefined && (
        <Reading name="Humidity" value={`${Math.round(humidity)}%`}>
          <clipPath id={clip}>
            <rect y={22 - 19.3 * clamp01(humidity / 100)} width="24" height="24" />
          </clipPath>
          <path d={DROP} clipPath={`url(#${clip})`} {...LIT} />
          <path d={DROP} />
        </Reading>
      )}
      {rain !== undefined && (
        <Reading name="Rain or snow in the last 15 minutes" value={rain.toFixed(rain > 0 ? 1 : 0)} unit="mm">
          <path d="M22 12a10 10 0 0 0-20 0Z" fill={rain > 0 ? 'var(--accent)' : 'none'} />
          <path d="M12 12v7a2.2 2.2 0 0 0 4.4 0M12 2v1" />
        </Reading>
      )}
      {visibility !== undefined && (
        <Reading name="Visibility" value={visibility >= 9950 ? '10+' : (visibility / 1000).toFixed(1)} unit="km">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r={1.5 + 2.6 * clamp01(visibility / 10_000)} {...LIT} />
        </Reading>
      )}
      <Reading name="Pressure" value={`${Math.round(weather.pressure)}`} unit="hPa">
        <path d="M4 19a10 10 0 1 1 16 0" />
        <path
          d="M12 14V8.3"
          stroke="var(--accent)"
          strokeWidth="2.4"
          style={{ transform: `rotate(${-110 + 220 * clamp01((weather.pressure - 970) / 80)}deg)`, transformOrigin: '12px 14px' }}
        />
      </Reading>
    </ul>
  );
};

/** The weather near the visitor, right now. It leaves no gap while it loads, or if the service doesn't answer. */
export const LiveWeather: React.FC<{ onNavigate: (route: RouteState) => void }> = ({ onNavigate }) => {
  const [weather, setWeather] = useState<(Weather & { place: VisitorPlace }) | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      visitorPlace()
        .then(async (place) => {
          const [now] = await fetchWeather([place]);
          if (!cancelled) setWeather({ ...now, place });
        })
        .catch(() => {});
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

  if (!weather) return null;
  const sky = `${weather.place.name}, ${describeSky(weather.code, weather.isDay)}`;
  return (
    <section aria-label={`Weather in ${weather.place.name}`} className="animate-pop-in flex items-center gap-3.5">
      <div className="max-w-34 shrink-0 sm:max-w-52">
        <div className="flex items-center gap-3.5">
          <span title={sky} className="weather-drift">
            <WeatherIcon code={weather.code} isDay={weather.isDay} className="h-11 w-11 stroke-[1.6]" />
            <span className="sr-only">{sky}</span>
          </span>
          <span className="text-5xl leading-none font-semibold tracking-tight">{Math.round(weather.temperature)}°</span>
        </div>
        <p aria-hidden="true" className="mt-2 text-[0.88rem] leading-tight font-semibold break-words sm:text-lg">{weather.place.name}</p>
      </div>
      <div>
        <Readings weather={weather} />
        <RouteLink
          to={{ page: 'hangar', game: 'wind-check', live: true }}
          onNavigate={onNavigate}
          className="inline-flex min-h-8 items-center text-[0.95rem] font-semibold underline underline-offset-4 hover:text-accent"
        >
          Land in this wind
        </RouteLink>
      </div>
    </section>
  );
};
