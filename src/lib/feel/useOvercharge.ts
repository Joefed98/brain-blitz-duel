import { useSyncExternalStore } from "react";

import { OVERCHARGE_IDLE, overchargeView, subscribeOvercharge, type OverchargeView } from "./overcharge";

/**
 * Overcharge's state for lane A's header (lane C, Joe's decision of 29 Nov 2026: no in-game pill; the header shows it),
 * read-only: `{ active, build, msLeft }` (lib/feel/overcharge.ts OverchargeView).
 *  - `build`: the build-up before the window; `msLeft` the time until it opens.
 *  - `active`: the 8 s window (its end pulses included); `msLeft` the time left in it.
 *  - otherwise `{ active: false, build: false, msLeft: 0 }`, and always so in an intro demo, a replay, a reveal or off a
 *    live game stage.
 * `msLeft` moves in tenths of a second, so the header renders at most ten times a second; the same object comes back
 * until something changes.
 */
export function useOvercharge(): OverchargeView {
  return useSyncExternalStore(subscribeOvercharge, overchargeView, () => OVERCHARGE_IDLE);
}

export type { OverchargeView };
