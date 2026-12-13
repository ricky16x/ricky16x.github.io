import { useSyncExternalStore } from 'react';
import { safeGetStorage, safeSetStorage } from './browser';

// Every sound is made here with Web Audio, so there are no files to download. Nothing plays
// until the visitor has pressed something, because browsers only allow audio after that.

const KEY = 'ricky16x-sound';
let muted = safeGetStorage(KEY) === 'off';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
const listeners = new Set<() => void>();

export function setMuted(next: boolean): void {
  muted = next;
  safeSetStorage(KEY, next ? 'off' : 'on');
  if (ctx && master) master.gain.setTargetAtTime(next ? 0 : 0.7, ctx.currentTime, 0.02);
  if (next) stopSpeaking();
  listeners.forEach((l) => l());
}

export const isMuted = () => muted;

export function useMuted(): boolean {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, isMuted);
}

function audio(): { ctx: AudioContext; out: GainNode; noise: AudioBuffer } | null {
  if (typeof AudioContext === 'undefined') return null;
  if (!ctx || !master || !noiseBuffer) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.7;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, out: master, noise: noiseBuffer };
}

interface Tone {
  hz: number;
  at?: number;
  length?: number;
  volume?: number;
  type?: OscillatorType;
  /** Slide to this pitch by the end. */
  to?: number;
}

function tone({ hz, at = 0, length = 0.25, volume = 0.2, type = 'sine', to }: Tone): void {
  const a = muted ? null : audio();
  if (!a) return;
  const start = a.ctx.currentTime + at;
  const osc = a.ctx.createOscillator();
  const gain = a.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(a.out);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

/** Filtered noise that sweeps from one pitch to another: wind, rolling wheels, radio static. */
function whoosh(from: number, to: number, length: number, volume: number, q = 0.8, at = 0): void {
  const a = muted ? null : audio();
  if (!a) return;
  const start = a.ctx.currentTime + at;
  const src = a.ctx.createBufferSource();
  const filter = a.ctx.createBiquadFilter();
  const gain = a.ctx.createGain();
  src.buffer = a.noise;
  src.loop = true;
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + length * 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  src.connect(filter).connect(gain).connect(a.out);
  src.start(start, Math.random());
  src.stop(start + length + 0.02);
}

export const sounds = {
  /** The two-tone cabin chime. */
  chime: () => {
    tone({ hz: 587, length: 0.9, volume: 0.18 });
    tone({ hz: 466, at: 0.32, length: 1.2, volume: 0.18 });
  },
  click: () => tone({ hz: 1400, length: 0.04, volume: 0.08, type: 'square' }),
  alert: () => [0, 0.14].forEach((at) => tone({ hz: 988, at, length: 0.1, volume: 0.12, type: 'square' })),
  correct: () => [659, 880].forEach((hz, i) => tone({ hz, at: i * 0.09, length: 0.28, volume: 0.16, type: 'triangle' })),
  wrong: () => [220, 165].forEach((hz, i) => tone({ hz, at: i * 0.13, length: 0.26, volume: 0.12, type: 'sawtooth' })),
  fanfare: () => [523, 659, 784, 1047].forEach((hz, i) => tone({ hz, at: i * 0.11, length: 0.42, volume: 0.15, type: 'triangle' })),
  /** Bigger aircraft rumble lower and longer. */
  takeoff: (size: number) => whoosh(180 / size, 1300 / size, 1.3 + size * 0.4, 0.3),
  landing: (size: number) => {
    tone({ hz: 900, to: 420, length: 0.09, volume: 0.09, type: 'sawtooth' });
    whoosh(900 / size, 140 / size, 1.2 + size * 0.4, 0.28);
  },
  touchdown: (hard: boolean) => {
    tone({ hz: 1100, to: 500, length: 0.12, volume: 0.1, type: 'sawtooth' });
    tone({ hz: 1000, to: 480, at: 0.1, length: 0.12, volume: 0.08, type: 'sawtooth' });
    tone({ hz: hard ? 70 : 95, to: 40, length: hard ? 0.5 : 0.25, volume: hard ? 0.6 : 0.3 });
    whoosh(700, 160, 2.4, 0.3);
  },
  wind: (knots: number) => whoosh(240, 300 + knots * 22, 1.6, 0.06 + knots * 0.008, 2.2),
  radioClick: () => whoosh(2600, 1900, 0.16, 0.25, 1.4),
  bark: () => [0, 0.34, 0.68].forEach((at) => tone({ hz: 320, to: 130, at, length: 0.17, volume: 0.25, type: 'sawtooth' })),
};

/** Steady engine note that follows the aircraft. Call stop() when the flight ends. */
export function startEngines(): { set: (power: number, gust: number) => void; stop: () => void } {
  const a = audio();
  if (!a) return { set: () => {}, stop: () => {} };
  const bus = a.ctx.createGain();
  bus.gain.setValueAtTime(0, a.ctx.currentTime);
  bus.gain.linearRampToValueAtTime(1, a.ctx.currentTime + 0.6);
  bus.connect(a.out);

  const hum = a.ctx.createOscillator();
  const humGain = a.ctx.createGain();
  hum.type = 'triangle';
  hum.frequency.value = 92;
  humGain.gain.value = 0.07;
  hum.connect(humGain).connect(bus);

  const air = a.ctx.createBufferSource();
  const airFilter = a.ctx.createBiquadFilter();
  const airGain = a.ctx.createGain();
  air.buffer = a.noise;
  air.loop = true;
  airFilter.type = 'lowpass';
  airFilter.frequency.value = 520;
  airGain.gain.value = 0.1;
  air.connect(airFilter).connect(airGain).connect(bus);
  hum.start();
  air.start();

  return {
    set: (power, gust) => {
      const now = a.ctx.currentTime;
      hum.frequency.setTargetAtTime(74 + power * 44, now, 0.18);
      airFilter.frequency.setTargetAtTime(380 + power * 420 + gust * 500, now, 0.15);
      airGain.gain.setTargetAtTime(0.08 + gust * 0.09, now, 0.15);
    },
    stop: () => {
      const now = a.ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0, now, 0.25);
      hum.stop(now + 1.5);
      air.stop(now + 1.5);
    },
  };
}

/** Uses the visitor's own system voice. Quietly does nothing where there isn't one. */
export function speak(text: string, rate = 1.1, pitch = 0.8): void {
  if (muted || typeof speechSynthesis === 'undefined') return;
  const line = new SpeechSynthesisUtterance(text);
  line.lang = 'en-GB';
  line.rate = rate;
  line.pitch = pitch;
  line.volume = 0.9;
  speechSynthesis.cancel();
  speechSynthesis.speak(line);
}

export function stopSpeaking(): void {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}
