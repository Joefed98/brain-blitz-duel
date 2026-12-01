import { useSyncExternalStore } from "react";

import type { RaceStripRacer } from "./raceStrip";

/**
 * What feeds the race strip (the header build, 30 Nov 2026): one small store, set from anywhere (a React effect, a broadcast listener,
 * a check or a screenshot), read by the strip. Stage 3 sets it for a room's arcade round with the racers' progress 0–1 (`raceProgress`),
 * yours marked `me`; nothing sets it for a player until then, so nothing is drawn. `null` clears it. Display only; nothing here
 * touches a sim, an input log or a score. (A `RaceStripContext` provider still works and is read when the store holds nothing.)
 */
export interface RaceStripFeed {
  racers: readonly RaceStripRacer[];
  /** Keep the strip's footprint while it has nothing to show (the line takes no height now; kept for the panel). */
  reserve?: boolean;
}

let feed: RaceStripFeed | null = null;
const listeners = new Set<() => void>();

export function raceStripFeed(): RaceStripFeed | null {
  return feed;
}

export function setRaceStripFeed(next: RaceStripFeed | null): void {
  if (feed === next) return;
  feed = next;
  for (const fn of listeners) fn();
}

export function subscribeRaceStripFeed(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useRaceStripFeed(): RaceStripFeed | null {
  return useSyncExternalStore(subscribeRaceStripFeed, raceStripFeed, () => null);
}
