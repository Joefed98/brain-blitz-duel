/**
 * A live round's clock in the header's score block (Hundred Metres, 18 Dec 2026: the signed gallery puts the race time
 * at the header's right, where an arcade game's score sits). A stage publishes its clock text while its live round is
 * up; the header's ScoreBug draws it in place of its quiet context line. Display only: never a score.
 */
import { useSyncExternalStore } from "react";

export interface HeaderClock {
  text: string;
}

let clock: HeaderClock | null = null;
const listeners = new Set<() => void>();

export function publishHeaderClock(next: HeaderClock | null): void {
  if (clock?.text === next?.text) return;
  clock = next;
  for (const l of listeners) l();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useHeaderClock(): HeaderClock | null {
  return useSyncExternalStore(subscribe, () => clock, () => null);
}
