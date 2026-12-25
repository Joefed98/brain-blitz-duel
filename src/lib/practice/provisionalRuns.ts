/**
 * Rounds played offline and marked by this phone, waiting for the server (24 Dec 2026; docs/offline-practice.md "The phone's
 * own score"). Screens lay them over the server's bests, stars and challenge bars; nothing here is ever sent, or saved as
 * the server's. Set from the phone's queue (offline/queue.ts), for the signed-in player's own rounds only, and gone from
 * here as soon as the server has answered for them.
 */
import type { PracticeLevel } from "./progressRules";

export interface ProvisionalRun {
  type: string;
  level: PracticeLevel;
  score: number;
  extra: Record<string, unknown> | null;
}

const NONE: readonly ProvisionalRun[] = [];
let runs: readonly ProvisionalRun[] = NONE;
const listeners = new Set<() => void>();

export function provisionalRuns(): readonly ProvisionalRun[] {
  return runs;
}

export function setProvisionalRuns(next: readonly ProvisionalRun[]): void {
  if (next.length === 0 && runs.length === 0) return;
  runs = next.length === 0 ? NONE : next;
  for (const fn of listeners) fn();
}

export function onProvisionalRuns(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
