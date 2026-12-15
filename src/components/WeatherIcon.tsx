import React from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, LucideIcon, Moon, Sun } from 'lucide-react';
import { skyKind } from '../lib/weather';

const LOOK: Record<ReturnType<typeof skyKind>, { day: LucideIcon; night?: LucideIcon; line: string }> = {
  clear: { day: Sun, night: Moon, line: 'line-yellow' },
  'few clouds': { day: CloudSun, night: CloudMoon, line: 'line-yellow' },
  overcast: { day: Cloud, line: 'line-blue' },
  fog: { day: CloudFog, line: 'line-blue' },
  drizzle: { day: CloudDrizzle, line: 'line-blue' },
  rain: { day: CloudRain, line: 'line-blue' },
  snow: { day: CloudSnow, line: 'line-blue' },
  thunder: { day: CloudLightning, line: 'line-violet' },
};

/** The sky as a picture. Always shown beside its description, so it says nothing to screen readers. */
export const WeatherIcon: React.FC<{ code: number; isDay: boolean; className?: string }> = ({ code, isDay, className = 'h-6 w-6' }) => {
  const { day, night, line } = LOOK[skyKind(code)];
  const Icon = isDay ? day : (night ?? day);
  return (
    <span aria-hidden="true" className={`${line} inline-flex shrink-0 accent-text`}>
      <Icon className={className} />
    </span>
  );
};
