/**
 * A game's option to stand its own clock in for the frame's header timer (the Attention redesign, 14 Dec 2026, Joe):
 * Bomb Defusal's case shows the round's clock on its own display, so the header's timer steps aside while the case is
 * on screen. Display only: the round clock, its sends and the timer's own rules are unchanged; the arena's side panel
 * (computers, sideways tablets) keeps its timer. No other game turns it on.
 */
import { useEffect, useSyncExternalStore } from "react";

let owners = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** True while some stage on screen shows the round's clock itself. */
export function frameTimerHidden(): boolean {
  return owners > 0;
}

/** The header's reading of the option (GameLayout). */
export function useFrameTimerHidden(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    frameTimerHidden,
    () => false,
  );
}

/** A stage that shows the round's clock in its own art turns the header's timer off while `on` (and mounted). */
export function useOwnClock(on: boolean): void {
  useEffect(() => {
    if (!on) return;
    owners += 1;
    emit();
    return () => {
      owners -= 1;
      emit();
    };
  }, [on]);
}
