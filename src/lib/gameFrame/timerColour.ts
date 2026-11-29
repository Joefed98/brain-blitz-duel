/**
 * The game timer's colour (stage 2a PR 1, 29 Nov 2026; DESIGN.md "The game timer"). A pure function of the clock, so the
 * header's bar, ring and chip, the arena's side panel and the checks all read one rule:
 *
 *  - the round's last 10 seconds are always step 5 (red, pulsing; steady under reduced motion);
 *  - before them, the round minus those 10 seconds is split into four equal quarters, steps 1 to 4;
 *  - a round of 10 seconds or less is step 5 throughout.
 *
 * The colour steps and never blends. Presentation only: nothing here reaches a clock, a grade or a sound.
 */
export const TIMER_FINAL_MS = 10_000;

export type TimerStep = 1 | 2 | 3 | 4 | 5;

/** Each step's design token (src/design/tokens.css), the timer's own five. */
export const TIMER_STEP_TOKEN: Readonly<Record<TimerStep, string>> = {
  1: "--jz-timer-1",
  2: "--jz-timer-2",
  3: "--jz-timer-3",
  4: "--jz-timer-4",
  5: "--jz-timer-5",
};

/** The step for `remainingMs` left of a `totalMs` round (integer maths: a boundary is never off by a rounding). */
export function timerStep(remainingMs: number, totalMs: number): TimerStep {
  const remaining = Number.isFinite(remainingMs) ? Math.max(0, remainingMs) : 0;
  if (remaining <= TIMER_FINAL_MS) return 5;
  const total = Number.isFinite(totalMs) ? totalMs : remaining;
  const span = total - TIMER_FINAL_MS;
  if (span <= 0) return 5;
  const elapsed = Math.min(span, Math.max(0, total - remaining));
  return (Math.min(3, Math.floor((elapsed * 4) / span)) + 1) as TimerStep;
}
