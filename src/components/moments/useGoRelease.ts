import { useEffect } from "react";

import { serverNow } from "@/lib/duel/clock";
import { INTRO_MS } from "@/lib/duel/types";
import { releaseGo } from "./goRelease";

/** The intro ending this close to GO (ms) still gets its GO as the round takes over (as RoundIntro's GO strike). */
export const GO_RELEASE_GRACE_MS = 600;

/**
 * Releases GO at the countdown's end (lane B, 29 Nov 2026). Timed as RoundIntro's GO strike and haptic: a timer to
 * `INTRO_MS` on the shared clock (read at the effect, not from the screen's tick), and if the intro unmounts just before it (the round took over a moment early) the
 * release still happens. `final` (the room's last round, PR 4) gives the same GO a bigger bolt burst; no round has a full-screen surge. It only observes the clock: the round's start is untouched and nothing here delays it.
 */
export function useGoRelease(counting: boolean, startedAt: number, on: boolean, final = false): void {
  useEffect(() => {
    if (!counting || !on) return;
    // The shared clock itself, not the screen's last tick (which can be up to a tick old): GO lands on INTRO_MS.
    const delay = Math.max(0, INTRO_MS - Math.max(0, serverNow() - startedAt));
    const at = Date.now() + delay;
    let fired = false;
    const fire = () => {
      if (fired) return;
      fired = true;
      releaseGo({ final });
    };
    const timer = window.setTimeout(fire, delay);
    return () => {
      window.clearTimeout(timer);
      if (at - Date.now() < GO_RELEASE_GRACE_MS) fire();
    };
  }, [counting, startedAt, on, final]);
}
