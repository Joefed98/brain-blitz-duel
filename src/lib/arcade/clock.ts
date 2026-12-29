/**
 * The arcade run clock. Arcade screens report the sim tick they have reached
 * each frame; the round's timer ring reads it so the clock shows the RUN
 * (sim ticks ÷ 60) and reads 0.0 exactly when the sim ends. The phase's extra
 * slack stays invisible to the player. Render-only — never feeds the sim.
 */

import { TICK_MS } from "./engine";

let tick = 0;
let ended = false;
/** A run's loop has been set up and has not reached its first frame yet. */
let fresh = false;
const firstFrame = new Set<() => void>();

export function reportArcadeTick(current: number, over = false): void {
  tick = current;
  ended = over;
  if (!fresh) return;
  fresh = false;
  for (const fn of [...firstFrame]) fn();
}

export function resetArcadeClock(): void {
  tick = 0;
  ended = false;
  fresh = true;
}

/**
 * A live loop's time since its last frame, ms. Its first frame draws the opening and steps nothing (24 Dec 2026): GO is
 * shown on that frame (components/moments/startGate.ts), so a slow phone's wait for it is never played as ticks.
 */
export function arcadeDelta(time: number, last: number): number {
  return fresh ? 0 : time - last;
}

/** Calls `fn` on each run's first frame, inside the frame that draws it. */
export function onArcadeFirstFrame(fn: () => void): () => void {
  firstFrame.add(fn);
  return () => void firstFrame.delete(fn);
}

/** Remaining run time in ms for a run of `runMs`, from the last reported tick. */
export function arcadeMsRemaining(runMs: number): number {
  if (ended) return 0;
  return Math.max(0, runMs - tick * TICK_MS);
}

/** The run clock as the last tick left it, over or not: what a finish holds on the timer (components/roundEnd/). */
export function arcadeTimeLeft(runMs: number): number {
  return Math.max(0, runMs - tick * TICK_MS);
}

/**
 * The run ended with time still on its clock (a crash, a clear, a finished course): more than a quarter of a second of
 * `runMs` left at the last report of the end. The timer shows 0 but says no "Time's up" (TimerBar's `endedEarly`).
 */
export function arcadeEndedEarly(runMs: number): boolean {
  return ended && runMs - tick * TICK_MS > 250;
}

/** The live loop's last report says its run is over (lib/battery.ts parks its frames). */
export function arcadeClockEnded(): boolean {
  return ended;
}
