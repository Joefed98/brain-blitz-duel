/**
 * Hit-stop (lane C, PR C1, 29 Nov 2026; Joe: visual only, big moments only). On a big moment the picture holds still
 * for a few frames, then carries on from where the game now is. The game never pauses: the sim, the clock and the
 * player's inputs run on underneath, so nothing about play, a score or a replay changes. Under reduced motion there is
 * no hold; with reduced effects (a slow phone, the battery saver) it is shorter.
 */
export type HitStop = "big" | "huge";

/** How long the picture holds, ms (full effects). */
export const HIT_STOP_MS: Readonly<Record<HitStop, number>> = { big: 70, huge: 110 };
/** With reduced effects or the battery saver: this share of the full hold. */
export const HIT_STOP_LITE_SHARE = 0.5;
/** Two holds never come closer than this (a burst of moments holds once). */
export const HIT_STOP_GAP_MS = 450;
/** A page-element hold (Ascend): the piece freezes at its pop's peak this long. */
export const HIT_STOP_DOM_MS = 70;

/** The hold for a moment: 0 under reduced motion, shorter on reduced effects. */
export function hitStopMs(size: HitStop, options: { still: boolean; lite: boolean }): number {
  if (options.still) return 0;
  const ms = HIT_STOP_MS[size];
  return options.lite ? Math.round(ms * HIT_STOP_LITE_SHARE) : ms;
}

/** A hold may start at `now` when the last one started at `last` (the gap rule). */
export function hitStopMayStart(now: number, last: number): boolean {
  return now - last >= HIT_STOP_GAP_MS;
}
