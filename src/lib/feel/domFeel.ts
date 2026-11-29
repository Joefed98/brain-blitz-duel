/**
 * The page-element pilots' feel (lane C, PR C1, 29 Nov 2026; presentation only): on a combo in a pilot game (Ascend),
 * a burst of streak sparks from the piece. No hold: a round's play never looks frozen (Joe's review, 29 Nov 2026).
 * The game's clock, inputs and answer are untouched. Full and lite variants only: reduced motion and the celebrations
 * switch's calm variant get none. Only on a live board (live.ts).
 */
import { breakCombo, setCombo } from "./combo";
import { installChargeHaptics } from "./feelHaptics";
import { feelLive } from "./live";
import { domPilotOf } from "./pilot";

/** Streak sparks on a pilot combo (full; lite takes half). */
export const DOM_COMBO_STREAKS = 6;

/** How many streaks a pilot combo draws in this variant (none outside full and lite). */
export function domComboStreaks(variant: "full" | "lite" | "reduced" | "calm"): number {
  if (variant === "full") return DOM_COMBO_STREAKS;
  if (variant === "lite") return Math.ceil(DOM_COMBO_STREAKS / 2);
  return 0;
}

/**
 * Plays the pilot feel for a combo on `el`: `burst` draws the streaks through the kit's own particle layer (its
 * budget). Returns the streaks drawn, or null outside a live pilot board.
 */
export function domComboFeel(
  el: Element,
  variant: "full" | "lite" | "reduced" | "calm",
  burst: (el: Element, n: number) => void,
  count = 1,
): number | null {
  const game = domPilotOf(el);
  if (!game || !feelLive(el)) return null;
  // The combo the milestone callouts and the charging frame follow (PR C2; combo.ts), and its charge ramp (PR C3).
  installChargeHaptics();
  setCombo(game, count);
  const n = domComboStreaks(variant);
  if (n > 0) burst(el, n);
  return n;
}

/** A wrong move on a page-element pilot's board breaks its combo (the charge drains). */
export function domWrongFeel(el: Element): void {
  const game = domPilotOf(el);
  if (game && feelLive(el)) breakCombo(game);
}
