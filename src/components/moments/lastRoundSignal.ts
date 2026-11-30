import { useSyncExternalStore } from "react";

/**
 * THE final-round signal (lane B, PR 4, 30 Nov 2026), for every lane that wants to hook the final round (lane C's embers and
 * spotlight, lane D's music and crowd, lane A's header). Display only; nothing here touches a deal, a clock or a score.
 *
 *  - `isFinalRound(round, totalRounds)`: pure. True for the last round of a room (round >= its round count). Use it wherever a
 *    screen already knows its round (the intro, the title, the pips use it).
 *  - `finalRoundActive()`: true while the room is playing its final round, from its title through its reveal (the round
 *    title, the intro with its 3-2-1, the live round and the answer reveal); false in the lobby, in every other round, on the
 *    round's results and standings, the winner reveal and the podium, and always in practice. Set by the room route
 *    (`setFinalRoundActive`); a screen that unmounts leaves it false.
 *  - `subscribeFinalRound(fn)` / `useFinalRoundActive()`: to react to it from non-React code (sound) or a component.
 *  - `<html data-final-round>` is set while it is active, so a stylesheet can hook it with no code:
 *    `html[data-final-round] .something { … }`.
 */
export function isFinalRound(round: number, totalRounds: number): boolean {
  return round >= 1 && totalRounds >= 1 && round >= totalRounds;
}

let active = false;
const listeners = new Set<() => void>();

export function finalRoundActive(): boolean {
  return active;
}

/** Set by the room route only. Idempotent: listeners hear a change, never a repeat. */
export function setFinalRoundActive(on: boolean): void {
  if (active === on) return;
  active = on;
  if (typeof document !== "undefined") {
    if (on) document.documentElement.setAttribute("data-final-round", "");
    else document.documentElement.removeAttribute("data-final-round");
  }
  for (const fn of [...listeners]) fn();
}

export function subscribeFinalRound(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** React to the signal. Server-rendered and first-paint false (it is set after the room's state is known). */
export function useFinalRoundActive(): boolean {
  return useSyncExternalStore(subscribeFinalRound, finalRoundActive, () => false);
}
