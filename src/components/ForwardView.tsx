import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { PROJECTS } from '../data/portfolio';
import { useOnScreen, useReducedMotion } from '../lib/hooks';
import poster from '../assets/night-sky.webp';
import { CloudSky, createClouds } from '../lib/clouds';
import { CRUISE, Flight, nextFix, routeBank, routeHeading, routeX, SPEED } from '../lib/flight';
import { RouteState } from '../lib/browser';
import { RouteLink } from './RouteLink';

const TAPE_STEP = 44;
/** Head-up displays are one colour, a green the eye finds easily against anything. */
const HUD = '#86f7ab';
/** One step on the route in the cloud's own units, which are roughly kilometres. */
const TO_CLOUD = 0.0052;
/** How much of full size the cloud is drawn at. It drops if frames are slow. */
const DETAIL = { best: 0.7, least: 0.28 };
const KNOTS = { min: 220, max: 340, step: 20 };
const FEET = { min: 2100, max: 3300, step: 200 };

/** The two front windows. */
const GLASS =
  'M70 24Q40 24 34 56L8 596Q6 624 40 624H668Q694 624 695 598L700 50Q700 24 674 24ZM766 24Q740 24 740 50L745 598Q746 624 772 624H1400Q1434 624 1432 596L1406 56Q1400 24 1370 24Z';

/** A scale that slides behind a fixed readout. */
const Tape: React.FC<{ x: number; from: number; step: number; ticks: [from: number, to: number]; right?: boolean; scale: React.Ref<SVGGElement>; readout: React.Ref<SVGTextElement> }> = ({
  x,
  from,
  step,
  ticks,
  right,
  scale,
  readout,
}) => (
  <g transform={`translate(${x} 0)`}>
    <path d={right ? 'M-34-150V150' : 'M34-150V150'} stroke={HUD} strokeWidth="1.5" />
    <g clipPath="url(#tape)">
      <g ref={scale}>
        {Array.from({ length: ticks[1] - ticks[0] + 1 }, (_, i) => i + ticks[0]).map((i) => (
          <g key={i} transform={`translate(0 ${-i * TAPE_STEP})`}>
            <path d={right ? 'M-34 0h9' : 'M34 0h-9'} stroke={HUD} strokeWidth="1.5" />
            <text x={right ? 5 : -5} y="5" textAnchor="middle" fontSize="15" fill={HUD} className="font-mono">
              {from + i * step}
            </text>
          </g>
        ))}
      </g>
    </g>
    <rect x="-38" y="-17" width="76" height="34" fill="#07101c" stroke={HUD} strokeWidth="1.5" />
    <text ref={readout} y="7" textAnchor="middle" fontSize="19" fontWeight="700" fill={HUD} className="font-mono">
      {from}
    </text>
  </g>
);

/** One window of the autopilot panel, with the knob that sets it. */
const Dial: React.FC<{
  label: string;
  unit: string;
  value: number;
  range: { min: number; max: number; step: number };
  onChange: (value: number) => void;
}> = ({ label, unit, value, range, onChange }) => {
  const turn = ((value - range.min) / (range.max - range.min)) * 270 - 135;
  const set = (next: number) => onChange(Math.max(range.min, Math.min(range.max, next)));
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2.5">
      <div>
        <span className="block text-xs text-white/85">{label}</span>
        <output className="fcu-window">{value}</output>
        <span className="sr-only">{unit}</span>
      </div>
      <button type="button" onClick={() => set(value - range.step)} aria-disabled={value <= range.min} aria-label={`Lower the ${label.toLowerCase()}`} className="fcu-step">
        <Minus className="h-4 w-4" />
      </button>
      <span aria-hidden="true" className="knob" style={{ transform: `rotate(${turn}deg)` }} />
      <button type="button" onClick={() => set(value + range.step)} aria-disabled={value >= range.max} aria-label={`Raise the ${label.toLowerCase()}`} className="fcu-step">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
};

/**
 * The view out of the cockpit, above moonlit cloud, over the autopilot panel that controls it.
 * The pointer steers. `children` go in the left window.
 */
export const ForwardView: React.FC<{ onNavigate: (route: RouteState) => void; children: React.ReactNode }> = ({ onNavigate, children }) => {
  const reduced = useReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const [tooSlow, setTooSlow] = useState(false);
  const playing = choice ?? (!reduced && !tooSlow);
  const [gate, setGate] = useState(0);
  const [knots, setKnots] = useState(280);
  const [feet, setFeet] = useState(CRUISE);
  const selected = useRef({ knots: 280, feet: CRUISE });
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const instrument = useRef<SVGSVGElement>(null);
  const ladder = useRef<SVGGElement>(null);
  const speedTape = useRef<SVGGElement>(null);
  const speedText = useRef<SVGTextElement>(null);
  const altitudeTape = useRef<SVGGElement>(null);
  const altitudeText = useRef<SVGTextElement>(null);
  const distance = useRef<HTMLSpanElement>(null);
  const fix = useRef<SVGGElement>(null);
  const fixAway = useRef<SVGTextElement>(null);
  const phoneSpeed = useRef<SVGTextElement>(null);
  const phoneAltitude = useRef<SVGTextElement>(null);
  const phoneHeading = useRef<SVGTextElement>(null);
  const phoneMarker = useRef<HTMLDivElement>(null);
  const stick = useRef({ x: 0, y: 0 });
  // Phones and tablets can steer by tilting, once asked to
  const [canTilt] = useState(() => 'DeviceOrientationEvent' in window && window.matchMedia('(pointer: coarse)').matches);
  const [tilting, setTilting] = useState(false);
  /** Degrees. A phone held at an angle should bank the view more than a mouse does. */
  const bankLimit = useRef(3.2);
  const speedNow = useRef(280);
  const flight = useRef<Flight>({ z: 500, roll: 0, pitch: 0, altitude: CRUISE });
  const onScreen = useOnScreen(box);

  useEffect(() => {
    const el = canvas.current;
    const area = box.current;
    if (!el || !area) return;
    let size = { w: 0, h: 0, ahead: 0 };
    let sky: CloudSky | null = null;
    let detail = DETAIL.best;

    const draw = () => {
      const now = flight.current;
      if (sky && size.w > 0) {
        sky.draw({
          width: Math.round(size.w * detail),
          height: Math.round(size.h * detail),
          ahead: size.ahead * detail,
          focal: Math.max(size.h, 560) * 0.95 * detail,
          eye: [routeX(now.z) * TO_CLOUD, 2.05 + (now.altitude - CRUISE) * 0.0006, now.z * TO_CLOUD],
          roll: (now.roll * Math.PI) / 180,
          pitch: now.pitch * 0.02,
          yaw: routeHeading(now.z),
        });
      }
      const speed = speedNow.current - now.pitch * 9;
      ladder.current?.setAttribute('transform', `rotate(${-now.roll}) translate(0 ${now.pitch * 11})`);
      speedTape.current?.setAttribute('transform', `translate(0 ${((speed - 280) / 10) * TAPE_STEP})`);
      altitudeTape.current?.setAttribute('transform', `translate(0 ${((now.altitude - CRUISE) / 100) * TAPE_STEP})`);
      if (speedText.current) speedText.current.textContent = String(Math.round(speed));
      if (altitudeText.current) altitudeText.current.textContent = String(Math.round(now.altitude / 10) * 10);
      const next = nextFix(now.z);
      const away = `${(next.distance / 100).toFixed(1)} NM`;
      if (distance.current) distance.current.textContent = away;
      if (fixAway.current) fixAway.current.textContent = away;
      // The next project's marker sits on the route ahead and slides as the aircraft turns
      const bearing = (routeX(now.z + next.distance) - routeX(now.z)) / Math.max(next.distance, 60) - routeHeading(now.z);
      fix.current?.setAttribute('transform', `translate(${Math.max(-105, Math.min(105, bearing * 480))} 0)`);
      if (phoneSpeed.current) phoneSpeed.current.textContent = String(Math.round(speed));
      if (phoneAltitude.current) phoneAltitude.current.textContent = String(Math.round(now.altitude / 10) * 10);
      if (phoneHeading.current) phoneHeading.current.textContent = `HDG ${String(Math.round((270 + (Math.atan(routeHeading(now.z)) * 180) / Math.PI + 360) % 360)).padStart(3, '0')}`;
      phoneMarker.current?.style.setProperty('transform', `translate(-50%, calc(-50% + ${-now.pitch * 11}px)) rotate(${now.roll}deg)`);
      setGate(next.index);
    };

    const measure = () => {
      const { width: w, height: h, left } = area.getBoundingClientRect();
      const screen = instrument.current?.getBoundingClientRect();
      // Straight ahead is the middle of the instrument, or right of centre where there is no instrument
      size = { w, h, ahead: screen?.width ? screen.left - left + screen.width / 2 : w * 0.62 };
      draw();
    };
    const observer = new ResizeObserver(() => measure());
    observer.observe(area);

    let frame = 0;
    let before = 0;
    let slow = 0;
    const tick = (time: number) => {
      const gap = before ? time - before : 16;
      const dt = before ? Math.min(0.05, gap / 1000) : 0;
      before = time;
      const now = flight.current;
      const ease = 1 - Math.exp(-dt * 2.6);
      speedNow.current += (selected.current.knots - speedNow.current) * (1 - Math.exp(-dt * 0.8));
      now.z += SPEED * (speedNow.current / 280) * dt;
      // The route's own turns give way to whoever is steering
      const steer = stick.current.x;
      now.roll += (Math.max(-bankLimit.current, Math.min(bankLimit.current, routeBank(now.z) * (1 - Math.abs(steer)) + steer * bankLimit.current)) - now.roll) * ease;
      now.pitch += (stick.current.y + Math.sin(time / 1900) * 0.12 - now.pitch) * ease;
      now.altitude += (selected.current.feet + now.pitch * 330 - now.altitude) * (1 - Math.exp(-dt * 0.9));
      draw();
      // Give up detail before smoothness. A computer that still can't keep up gets a still picture, unless it was asked to play.
      slow = gap > 30 ? slow + (gap > 120 ? 7 : 1) : Math.max(0, slow - 1);
      if (slow > 20) {
        slow = 0;
        if (detail > DETAIL.least) detail = Math.max(DETAIL.least, detail * 0.72);
        else if (gap > 70 && choice === null) setTooSlow(true);
      }
      frame = requestAnimationFrame(tick);
    };

    // After the first paint: the noise the cloud is made from takes about a tenth of a second
    const start = window.setTimeout(() => {
      sky = createClouds(el);
      if (sky) el.style.opacity = '1';
      draw();
      if (playing && onScreen) frame = requestAnimationFrame(tick);
    }, 60);
    return () => {
      window.clearTimeout(start);
      cancelAnimationFrame(frame);
      observer.disconnect();
      sky?.dispose();
    };
  }, [playing, onScreen, choice]);

  // The phone's tilt becomes the stick: left and right banks, towards and away from you climbs and descends
  useEffect(() => {
    if (!tilting) return;
    bankLimit.current = 8;
    let level: number | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      const sideways = Math.abs(window.screen.orientation?.angle ?? 0) === 90;
      const [bank, nose] = sideways ? [e.beta * Math.sign(window.screen.orientation.angle), e.gamma] : [e.gamma, e.beta];
      level ??= nose;
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      stick.current = { x: clamp(bank / 25), y: clamp((level - nose) / 20) };
    };
    window.addEventListener('deviceorientation', onTilt);
    return () => {
      window.removeEventListener('deviceorientation', onTilt);
      stick.current = { x: 0, y: 0 };
      bankLimit.current = 3.2;
    };
  }, [tilting]);

  const toggleTilt = async () => {
    if (tilting) return setTilting(false);
    // iPhones ask the visitor first. Elsewhere the events just arrive.
    const ask = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
    if (ask && (await ask().catch(() => 'denied')) !== 'granted') return;
    setTilting(true);
    if (!playing) setChoice(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const area = e.currentTarget.getBoundingClientRect();
    stick.current = { x: ((e.clientX - area.left) / area.width - 0.5) * 2, y: (0.5 - (e.clientY - area.top) / area.height) * 2 };
  };

  const next = PROJECTS[gate % PROJECTS.length];

  return (
    <>
    <div
      ref={box}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        stick.current = { x: 0, y: 0 };
      }}
      className="relative isolate overflow-hidden bg-[#0a1120]"
    >
      <img src={poster} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-[62%_50%]" />
      {/* The slight blur evens out the grain that a reduced-size march leaves */}
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full opacity-0 blur-[0.8px] transition-opacity duration-700" />
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-linear-to-r from-[#060b18]/60 via-[#060b18]/25 to-transparent to-55%" />
      {/* On a phone the full display would cover the text, so it shrinks to its essentials */}
      <svg viewBox="0 0 360 40" aria-hidden="true" className="absolute inset-x-4 top-4 z-10 w-[calc(100%-2rem)] font-mono lg:hidden">
        {[
          [4, phoneSpeed, 'start', 'KT'],
          [356, phoneAltitude, 'end', 'FT'],
        ].map(([x, ref, anchor, unit]) => (
          <g key={unit as string}>
            <rect x={anchor === 'start' ? 0 : 280} y="4" width="80" height="30" rx="3" fill="#07101c" fillOpacity=".6" stroke={HUD} strokeWidth="1.3" />
            <text ref={ref as React.Ref<SVGTextElement>} x={(x as number) + (anchor === 'start' ? 8 : -30)} y="25" textAnchor={anchor as 'start' | 'end'} fontSize="17" fontWeight="700" fill={HUD} />
            <text x={(x as number) + (anchor === 'start' ? 66 : -8)} y="25" textAnchor="end" fontSize="10" fill={HUD}>
              {unit as string}
            </text>
          </g>
        ))}
        <text ref={phoneHeading} x="180" y="25" textAnchor="middle" fontSize="14" fill={HUD} />
      </svg>
      <div ref={phoneMarker} aria-hidden="true" className="absolute top-1/2 left-[62%] z-10 lg:hidden">
        <svg viewBox="-40 -12 80 24" className="w-20">
          <path d="M-9 0A9 9 0 1 1 9 0A9 9 0 1 1-9 0M-9 0H-34M9 0H34M0-9V-18" fill="none" stroke={HUD} strokeWidth="1.8" />
        </svg>
      </div>
      <div className="mx-auto grid max-w-6xl px-4 pt-10 sm:px-6 lg:pt-0 lg:min-h-[40rem] lg:grid-cols-2 lg:items-center">
        {children}
        <svg ref={instrument} viewBox="-260 -190 520 380" className="hidden w-full lg:ml-8 lg:block lg:w-[calc(100%-2rem)]" aria-hidden="true">
          <defs>
            <clipPath id="tape">
              <rect x="-34" y="-150" width="68" height="300" />
            </clipPath>
          </defs>
          <g ref={ladder} stroke={HUD} strokeWidth="1.6" fill="none">
            {[-10, 10].map((deg) => (
              <g key={deg}>
                <path d={`M-72 ${-deg * 9}H-28M28 ${-deg * 9}H72M-52 ${-deg * 4.5}H-28M28 ${-deg * 4.5}H52`} />
                <text x="80" y={-deg * 9 + 5} fontSize="14" fill={HUD} stroke="none" className="font-mono">
                  {Math.abs(deg)}
                </text>
              </g>
            ))}
            <path d="M-255 0H-150M150 0H255" transform="scale(.58 1)" opacity=".9" />
            <path d="M0-150l-6 10h12Z" fill={HUD} stroke="none" />
          </g>
          <path d="M-88-126A154 154 0 0 1 88-126" fill="none" stroke={HUD} strokeWidth="1.6" />
          {[-30, -20, -10, 0, 10, 20, 30].map((deg) => (
            <path key={deg} d={`M0-154v${deg % 30 === 0 ? -16 : -9}`} transform={`rotate(${deg})`} stroke={HUD} strokeWidth="1.6" />
          ))}
          {/* Where the aircraft is going, and the next project on the route */}
          <path d="M-9 0A9 9 0 1 1 9 0A9 9 0 1 1-9 0M-9 0H-34M9 0H34M0-9V-18" fill="none" stroke={HUD} strokeWidth="1.8" />
          <g ref={fix}>
            <path d="M0 24L7 32 0 40-7 32Z" fill="none" stroke={HUD} strokeWidth="1.6" />
            <text y="57" textAnchor="middle" fontSize="13" fontWeight="700" fill={HUD} className="font-mono">
              {next.name.toUpperCase()}
            </text>
            <text ref={fixAway} y="72" textAnchor="middle" fontSize="12" fill={HUD} className="font-mono" />
          </g>
          <Tape x={-200} from={280} step={10} ticks={[-9, 9]} scale={speedTape} readout={speedText} />
          <Tape x={200} from={CRUISE} step={100} ticks={[-9, 16]} right scale={altitudeTape} readout={altitudeText} />
        </svg>
      </div>
      {/* The window frame: two front windows and the post between them, or one window on a small screen */}
      <svg viewBox="0 0 1440 640" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden h-full w-full lg:block">
        <defs>
          <linearGradient id="frame" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b0d11" />
            <stop offset="0.6" stopColor="#14171d" />
            <stop offset="1" stopColor="#1d222a" />
          </linearGradient>
          <filter id="frame-shadow">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        {/* The frame is thick, so its edge shades the glass before the rubber seal starts */}
        <path d={GLASS} fill="none" stroke="#02040a" strokeWidth="26" opacity=".75" filter="url(#frame-shadow)" />
        <path fillRule="evenodd" fill="url(#frame)" d={`M0 0H1440V640H0Z${GLASS}`} />
        <path d={GLASS} fill="none" stroke="#05070a" strokeWidth="7" vectorEffect="non-scaling-stroke" />
        <path d={GLASS} fill="none" stroke="#39424f" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 rounded-[1.6rem] shadow-[0_0_0_2rem_#12151b] ring-8 ring-[#12151b] lg:hidden" />
    </div>
    <div className="glareshield">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-4 px-4 py-4 sm:px-6 lg:justify-between">
        <Dial
          label="Speed"
          unit="knots"
          value={knots}
          range={KNOTS}
          onChange={(v) => {
            selected.current.knots = v;
            setKnots(v);
          }}
        />
        <button type="button" aria-pressed={playing} onClick={() => setChoice(!playing)} aria-label="Autopilot: moves the view" title={playing ? 'Stop the view moving' : 'Start the view moving'} className="korry">
          <span className="korry-light" />
          AP1
        </button>
        {canTilt && (
          <button type="button" aria-pressed={tilting} onClick={toggleTilt} title="Steer by tilting the phone" className="korry">
            <span className="korry-light" />
            TILT
          </button>
        )}
        <RouteLink to={{ page: 'projects', projectId: next.id }} onNavigate={onNavigate} className="group block text-center">
          <span className="block text-xs text-white/85">Next project</span>
          <span className="fcu-window min-w-60 px-3 group-hover:underline">
            {next.name.toUpperCase()} <span ref={distance} aria-hidden="true" className="inline-block min-w-16 text-right" />
          </span>
        </RouteLink>
        <Dial
          label="Altitude"
          unit="feet"
          value={feet}
          range={FEET}
          onChange={(v) => {
            selected.current.feet = v;
            setFeet(v);
          }}
        />
      </div>
    </div>
    </>
  );
};
