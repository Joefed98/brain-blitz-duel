/**
 * The round end's one live moment: what a game's stage, renderer or 3D view reads to draw its finish. Written only by
 * the shared sequence, read by the game on screen; never read by a sim. A game with nothing registered never sees one.
 */
import { useSyncExternalStore } from "react";

import { setArenaAwake } from "@/lib/battery";

import type { RoundOutcome } from "./types";

export interface RoundEndMoment {
  type: string;
  /** "finish": the game's own finish is playing. "marquee": Retro's RUN BANKED. "box": the performance box is up. */
  phase: "finish" | "marquee" | "box";
  outcome: RoundOutcome;
  /** When this phase began and how long it runs (`performance.now()` ms; Infinity for a box that waits for a tap). */
  startedAt: number;
  ms: number;
  /** Reduced motion: draw the finish's settled last frame, nothing moving. */
  still: boolean;
}

let current: RoundEndMoment | null = null;
const listeners = new Set<() => void>();

/** The shared sequence only (and the checks' stub). */
export function setRoundEndMoment(next: RoundEndMoment | null): void {
  if (next === current) return;
  current = next;
  setArenaAwake(next?.phase === "finish" || next?.phase === "marquee");
  for (const listener of listeners) listener();
}

/** For a canvas or 3D draw loop: the moment as it stands, or null while the round is played. */
export function roundEndNow(type: string): RoundEndMoment | null {
  return current?.type === type ? current : null;
}

/** How far a moment has run, 0 to 1 (1 under reduced motion): one figure for every drawing. */
export function roundEndProgress(moment: RoundEndMoment, now: number): number {
  if (moment.still || !Number.isFinite(moment.ms) || moment.ms <= 0) return 1;
  return Math.min(1, Math.max(0, (now - moment.startedAt) / moment.ms));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** For a puzzle's stage: the moment, re-rendering as it changes (never per frame), or null while the round is played. */
export function useRoundEnd(type: string): RoundEndMoment | null {
  return useSyncExternalStore(
    subscribe,
    () => roundEndNow(type),
    () => null,
  );
}
