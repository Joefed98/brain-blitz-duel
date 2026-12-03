import { useEffect, useMemo, useRef, useState } from "react";

import { checkOverride } from "@/lib/checkOverride";
import { playCueSlot } from "@/lib/sound";
import { fireTierGlow } from "@/lib/results/tierGlow";
import { sequencePlan, tierAt, valueAt, type SequencePlan, type SequenceSurface, type TierArrival } from "@/lib/results/timings";

export interface RevealSequenceState {
  plan: SequencePlan | null;
  /** ms since the sequence started (the plan's end once done or skipped). */
  t: number;
  /** The fill and number now. */
  value: number | null;
  /** The highest tier arrived so far. */
  tier: TierArrival | null;
  landed: boolean;
  done: boolean;
}

/**
 * Plays a reveal's sequence from the one timeline table (src/lib/results/timings.ts): a clock from mount to the plan's
 * end, the value and tier at each frame, and the top tier's glow once as its mark is passed. Off (`enabled` false):
 * the settled values from the first frame. A tap anywhere skips to the end. `__DUELZ_REVEAL_BEAT_AT__` (checks only,
 * never in a production build) holds the clock at a chosen time.
 */
export function useRevealSequence(enabled: boolean, score: number | null, surface: SequenceSurface): RevealSequenceState {
  const plan = useMemo(() => (enabled && score !== null ? sequencePlan(score, surface) : null), [enabled, score, surface]);
  const [t, setT] = useState(0);
  const [done, setDone] = useState(!plan);
  const glowed = useRef(false);
  const stopGlow = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (!plan) {
      setDone(true);
      return;
    }
    setDone(false);
    glowed.current = false;
    let frame = 0;
    let over = false;
    let stung = 0;
    const start = performance.now();
    const finish = () => {
      if (over) return;
      over = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", finish, true);
      setT(plan.end);
      setDone(true);
    };
    const tick = () => {
      const held = checkOverride<number>("__DUELZ_REVEAL_BEAT_AT__");
      const now = typeof held === "number" ? held : performance.now() - start;
      // Each tier's sting as it arrives (silent until its file is set: manifest.ts shared.tier.*).
      while (stung < plan.tiers.length && now >= plan.tiers[stung]!.at) {
        playCueSlot(`shared.tier.${plan.tiers[stung]!.tier.word.toLowerCase()}`);
        stung += 1;
      }
      if (plan.top && !glowed.current && now >= plan.top.at) {
        glowed.current = true;
        stopGlow.current = fireTierGlow(plan.top.tier);
      }
      if (now >= plan.end) return finish();
      setT(now);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // A tap anywhere skips to the settled screen (the tap still reaches what it was on).
    window.addEventListener("pointerdown", finish, { capture: true, passive: true });
    return () => {
      over = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", finish, true);
    };
  }, [plan]);
  useEffect(() => () => stopGlow.current(), []);

  if (!plan || score === null) return { plan: null, t: 0, value: score, tier: null, landed: true, done: true };
  const now = done ? plan.end : t;
  return { plan, t: now, value: done ? plan.score : valueAt(plan, now), tier: tierAt(plan, now), landed: now >= plan.land, done };
}
