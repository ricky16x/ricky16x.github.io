import { useSyncExternalStore } from 'react';
import voiceUrl from '../assets/voice.mp3';
import VOICE_JSON from '../data/voice.json';
import { safeGetStorage, safeSetStorage } from './browser';

/** Where each word is in the recording: its start and length in seconds. */
const VOICE = VOICE_JSON as unknown as Record<keyof typeof VOICE_JSON, [start: number, length: number]>;

// Every sound but the voices is made here with Web Audio. Nothing plays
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
  /** Two calls from a small bird: a pair of whistles, then a falling trill. */
  birdsong: (delay = 0) =>
    [0, 1.5].forEach((call) => {
      tone({ hz: 2300, to: 2900, at: delay + call, length: 0.2, volume: 0.07 });
      tone({ hz: 2900, to: 2350, at: delay + call + 0.28, length: 0.24, volume: 0.07 });
      [2750, 2600, 2450].forEach((hz, i) => tone({ hz, to: hz * 0.88, at: delay + call + 0.66 + i * 0.15, length: 0.13, volume: 0.055 }));
    }),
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

/* --------------------------------------------------------------- Voice */

// Transmissions are put together from recorded words, the way automated airport broadcasts are.

/** A recorded word, or a burst of static where one was lost. */
export type VoiceClip = keyof typeof VOICE | 'static';

const STATIC_SECONDS = 0.38;
/** Breath between words. Pauses between instructions are added by the caller. */
const WORD_GAP = 0.02;
const VOICE_VOLUME = 0.85;

let recording: Promise<ArrayBuffer> | null = null;
let voice: AudioBuffer | null = null;
let speaking: AudioScheduledSourceNode[] = [];
let turnToSpeak = 0;

const clipSeconds = (clip: VoiceClip) => (clip === 'static' ? STATIC_SECONDS : VOICE[clip][1]);

/** When each group of words starts, and how long the whole message takes. */
export function planSpeech(groups: VoiceClip[][], pause = 0.28): { starts: number[]; seconds: number } {
  let at = 0;
  const starts = groups.map((group) => {
    const start = at;
    at += group.reduce((sum, clip) => sum + clipSeconds(clip) + WORD_GAP, 0) + pause;
    return start;
  });
  return { starts, seconds: at };
}

/** Fetches the recording early, so the first transmission starts on time. */
export function preloadVoice(): void {
  recording ??= fetch(voiceUrl)
    .then((response) => {
      if (!response.ok) throw new Error(`Voice: ${response.status}`);
      return response.arrayBuffer();
    })
    .catch((error) => {
      recording = null;
      throw error;
    });
  recording.catch(() => {});
}

/** Says groups of words with a pause between them. `radio` lays faint static underneath. Silent if it can't load. */
export async function speak(groups: VoiceClip[][], { radio = false, pause }: { radio?: boolean; pause?: number } = {}): Promise<void> {
  stopSpeaking();
  const a = muted ? null : audio();
  if (!a) return;
  const turn = turnToSpeak;
  if (!voice) {
    preloadVoice();
    try {
      // Decoding empties the buffer it is given, so it gets a copy
      voice = await a.ctx.decodeAudioData((await recording!).slice(0));
    } catch {
      return;
    }
  }
  if (turn !== turnToSpeak || muted) return;

  const begin = a.ctx.currentTime + 0.06;
  const { starts, seconds } = planSpeech(groups, pause);
  const play = (source: AudioBufferSourceNode, volume: number, at: number, offset: number, length: number) => {
    const gain = a.ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(a.out);
    source.start(at, offset, length);
    speaking.push(source);
  };
  const hiss = (volume: number, at: number, length: number) => {
    const source = a.ctx.createBufferSource();
    const band = a.ctx.createBiquadFilter();
    source.buffer = a.noise;
    source.loop = true;
    band.type = 'bandpass';
    band.frequency.value = 1700;
    band.Q.value = 0.7;
    const gain = a.ctx.createGain();
    gain.gain.value = volume;
    source.connect(band).connect(gain).connect(a.out);
    source.start(at, Math.random());
    source.stop(at + length);
    speaking.push(source);
  };

  groups.forEach((group, i) => {
    let at = begin + starts[i];
    for (const clip of group) {
      if (clip === 'static') hiss(0.22, at, STATIC_SECONDS);
      else {
        const source = a.ctx.createBufferSource();
        source.buffer = voice;
        play(source, VOICE_VOLUME, at, ...VOICE[clip]);
      }
      at += clipSeconds(clip) + WORD_GAP;
    }
  });
  if (radio) hiss(0.022, begin, seconds);
}

export function stopSpeaking(): void {
  turnToSpeak += 1;
  for (const source of speaking) source.stop();
  speaking = [];
}
