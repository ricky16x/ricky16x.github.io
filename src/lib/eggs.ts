import { useSyncExternalStore } from 'react';
import { safeGetStorage, safeSetStorage } from './browser';

/** Hidden extras. The name is only shown once one is found. */
export const EGGS = {
  squawk: 'Squawked 7700',
  pullUp: 'Ignored the terrain warning',
  gearUp: 'Launched the A350',
  glider: 'Landed Air Canada 143 without fuel',
  cat: 'Landed in front of the tower cat',
  butter: 'Landed below 120 ft/min',
  dog: 'Found the dog in the hydraulics',
  tweety: 'Flew the Tweety Bird approach',
  roll: 'Rolled the website',
} as const;

export type EggId = keyof typeof EGGS;
export const EGG_COUNT = Object.keys(EGGS).length;

const KEY = 'ricky16x-eggs';
let found: readonly EggId[] = (safeGetStorage(KEY) ?? '').split(',').filter((id): id is EggId => Object.hasOwn(EGGS, id));
const listeners = new Set<(id: EggId) => void>();

/** Records a find. Listeners hear about each one only the first time. */
export function foundEgg(id: EggId): void {
  if (found.includes(id)) return;
  found = [...found, id];
  safeSetStorage(KEY, found.join(','));
  listeners.forEach((l) => l(id));
}

export function onEgg(listener: (id: EggId) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getEggs = () => found;

export function useEggs(): readonly EggId[] {
  return useSyncExternalStore(onEgg, getEggs);
}
