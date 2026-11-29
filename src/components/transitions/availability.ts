/**
 * Whether the game tile's flight may run here, and in which form (Lane D, stage 11, PR 5b; docs/transitions.md).
 *
 *  - Not without `document.startViewTransition`, not in a hidden tab, and not in a browser under automation (the checks')
 *    unless a page sets `window.__DUELZ_ALLOW_TRANSITIONS__` (ignored in a production build): the swap then just happens,
 *    exactly as it did before.
 *  - Calm: reduced motion or Battery saver. The flight becomes a plain, short crossfade; nothing flies.
 */
import { batterySaverOn } from "@/lib/battery";
import { prefersReducedMotion } from "@/lib/motion";

/** A browser under automation, unless the page allows transitions (never readable in a production build). */
function automated(): boolean {
  try {
    if (typeof navigator === "undefined" || navigator.webdriver !== true) return false;
    if (import.meta.env.PROD) return true;
    return !(window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_TRANSITIONS__"];
  } catch {
    return false;
  }
}

/** Whether this browser, right now, may run a transition at all. */
export function transitionsAvailable(): boolean {
  return (
    typeof document !== "undefined" &&
    typeof document.startViewTransition === "function" &&
    document.visibilityState !== "hidden" &&
    !automated()
  );
}

/** Calm: reduced motion or Battery saver. */
export function transitionCalm(): boolean {
  return prefersReducedMotion() || batterySaverOn();
}
