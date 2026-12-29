import { batterySaverOn } from "@/lib/battery";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Whether the kit may move anything now: not with Reduce Motion or Battery saver, not in a hidden tab, and not in a browser
 * under automation (the checks') unless a page sets `window.__DUELZ_ALLOW_TRANSITIONS__`, the same switch as the game
 * tile's flight (components/transitions/availability.ts); it is ignored in a production build.
 */
export function motionOn(): boolean {
  if (typeof document === "undefined" || document.visibilityState === "hidden") return false;
  if (prefersReducedMotion() || batterySaverOn()) return false;
  if (navigator.webdriver !== true) return true;
  return (
    !import.meta.env.PROD &&
    Boolean((window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_TRANSITIONS__"])
  );
}
