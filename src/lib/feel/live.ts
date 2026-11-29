/**
 * Whether a feel effect may play (lane C, presentation only): only on a live round's board on screen
 * (`[data-game-stage]`, GameLayout), never in an intro demo (demoHushed), a replay (replayOnScreen), an answer reveal,
 * a tile export or a check drawing frames in Node. Replays and reveals draw the same renderers, so they stay exactly
 * as they were.
 */
import { demoHushed, replayOnScreen } from "@/lib/sound";

let forced: boolean | null = null;

/** Checks: force the answer (true / false), or null to ask the page again. */
export function forceFeelLive(next: boolean | null): void {
  forced = next;
}

/** `target` is the element or canvas the effect would play on (a 2D context's `canvas`, or an element). */
export function feelLive(target: unknown): boolean {
  if (forced !== null) return forced;
  if (typeof document === "undefined") return false;
  const el = target as { closest?: (selector: string) => Element | null } | null;
  if (!el || typeof el.closest !== "function") return false;
  try {
    if (!el.closest("[data-game-stage]")) return false;
  } catch {
    return false;
  }
  return !demoHushed() && !replayOnScreen();
}
