import { useEffect } from "react";

import { FX_EVENT, type FxEvent } from "@/lib/fx";
import { comboLevel } from "@/lib/feel/combo";
import { feelHeartbeat } from "@/lib/feel/feelHaptics";
import { feelLive } from "@/lib/feel/live";
import { edgeFlash } from "@/lib/feel/edge";
import { labelSeconds, pilotOnScreen, SURGE_FLASH_MS, SURGE_FROM_S, SURGE_PULSE_MS, surgeBeat, surgeBeatStrength } from "@/lib/feel/surge";

/**
 * The last ten seconds' Surge (lane C, PR C4, Joe's decisions of 29 Nov 2026; presentation only), mounted by FxLayer
 * beside it. Feel only: the timer and its red pulse are lane A's.
 *
 *  - At the 10 s mark (the timer's own onTimerWarning10 effect event) one strong gold flash on the screen edge
 *    (`edgeFlash("gold")`, lib/feel/edge.ts: the one shared edge, PR C6; never the full-screen surge during play).
 *  - Then each time lane A's timer moves to its next second (its spoken label changes, on the render that restarts its
 *    red pulse) the edge beats once in red (`edgeFlash("red", "beat")`, peaking 18 % in as the timer's pulse does), and
 *    from 5 s the heartbeat haptic keeps time (twice a second over the last three).
 *  - It doesn't fight the combo's charge: while the edge is charged (C2) the beat is in the charge's cyan.
 *  - Reduced motion: the shared edge's soft tint and still glow (ScreenEdge); the haptic stays.
 *
 * A pilot's live round only (lib/feel/surge.ts pilotOnScreen, lib/feel/live.ts); no markup at all otherwise.
 */
export function SurgePulse() {
  useEffect(() => {
    let watch: MutationObserver | null = null;
    let last: number | null = null;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const stop = () => {
      watch?.disconnect();
      watch = null;
      last = null;
      timers.forEach(clearTimeout);
      timers.clear();
    };
    const onSecond = (seconds: number | null) => {
      if (seconds === null || seconds === last) return;
      last = seconds;
      const b = surgeBeat(seconds);
      if (!b.pulse) {
        if (seconds < 1) stop();
        return;
      }
      // The first second (10 s left) is the gold edge flash; the red beat takes over from the next.
      if (seconds === SURGE_FROM_S) edgeFlash("gold", "flash", SURGE_FLASH_MS);
      // The beats build a step a second (Joe, 2 Dec 2026): faint at 9 s left, strongest at 1 s.
      else edgeFlash(comboLevel() > 0 ? "cyan" : "red", "beat", undefined, surgeBeatStrength(seconds));
      // The heartbeat on the beat (and half a second later over the last three).
      for (let i = 0; i < b.beats; i++) {
        const t = setTimeout(() => {
          timers.delete(t);
          feelHeartbeat();
        }, i * (SURGE_PULSE_MS / 2));
        timers.add(t);
      }
    };
    const start = () => {
      const stage = document.querySelector("[data-game-stage]");
      if (!pilotOnScreen() || !feelLive(stage)) return;
      const timer = document.querySelector<HTMLElement>('[role="timer"]');
      if (!timer) return;
      watch?.disconnect();
      watch = new MutationObserver(() => onSecond(labelSeconds(timer.getAttribute("aria-label"))));
      watch.observe(timer, { attributes: true, attributeFilter: ["aria-label"] });
      onSecond(labelSeconds(timer.getAttribute("aria-label")));
    };
    const onFx = (event: Event) => {
      const hook = (event as CustomEvent<FxEvent>).detail?.hook;
      if (hook === "onTimerWarning10") start();
      else if (hook === "onTimeUp" || hook === "onComplete") stop();
    };
    window.addEventListener(FX_EVENT, onFx);
    return () => {
      window.removeEventListener(FX_EVENT, onFx);
      stop();
    };
  }, []);
  return null;
}
