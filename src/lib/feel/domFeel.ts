/**
 * The page-element pilots' feel (lane C, PR C1, 29 Nov 2026; presentation only): on a combo in a pilot game (Ascend),
 * a burst of streak sparks and, from the second step, a hit-stop: the piece holds at the peak of its pop and the play
 * area's other animations pause for HIT_STOP_DOM_MS, then everything carries on. The game's clock, inputs and answer
 * are untouched (nothing here reads or writes them). Full and lite variants only: reduced motion and the celebrations
 * switch's calm variant get neither. Only on a live board (live.ts).
 */
import { HIT_STOP_DOM_MS, HIT_STOP_LITE_SHARE } from "./hitStop";
import { feelLive } from "./live";
import { DOM_PILOT_AREAS, domPilotOf } from "./pilot";

/** Streak sparks on a pilot combo (full; lite takes half). */
export const DOM_COMBO_STREAKS = 6;
/** The first combo step that holds (Ascend: the second run of five quick taps). */
export const DOM_HIT_STOP_FROM = 2;
/** The share of the pop's length where the piece holds (its peak, the kit's combo keyframe at 0.4). */
export const DOM_HOLD_AT = 0.4;

export interface DomFeelPlan {
  streaks: number;
  holdMs: number;
}

/** What a pilot combo of `count` plays in this variant (none outside full and lite). */
export function domComboPlan(count: number, variant: "full" | "lite" | "reduced" | "calm"): DomFeelPlan {
  if (variant !== "full" && variant !== "lite") return { streaks: 0, holdMs: 0 };
  const lite = variant === "lite";
  return {
    streaks: lite ? Math.ceil(DOM_COMBO_STREAKS / 2) : DOM_COMBO_STREAKS,
    holdMs: count >= DOM_HIT_STOP_FROM ? Math.round(HIT_STOP_DOM_MS * (lite ? HIT_STOP_LITE_SHARE : 1)) : 0,
  };
}

let lastHold = -Infinity;

/**
 * Plays the pilot feel for a combo the kit just started on `el` (its animation `pop`). `burst` draws the streaks
 * through the kit's own particle layer (its budget). Returns the plan played, or null outside a live pilot board.
 */
export function domComboFeel(
  el: HTMLElement,
  pop: Animation | undefined,
  count: number,
  variant: "full" | "lite" | "reduced" | "calm",
  burst: (el: Element, n: number) => void,
): DomFeelPlan | null {
  const game = domPilotOf(el);
  if (!game || !feelLive(el)) return null;
  const plan = domComboPlan(count, variant);
  if (plan.streaks > 0) burst(el, plan.streaks);
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (plan.holdMs > 0 && pop && now - lastHold >= 450) {
    lastHold = now;
    const area = el.closest(DOM_PILOT_AREAS[game]!);
    hold(pop, area, plan.holdMs);
  }
  return plan;
}

function hold(pop: Animation, area: Element | null, ms: number): void {
  const timing = pop.effect?.getComputedTiming?.();
  const duration = typeof timing?.duration === "number" ? timing.duration : 0;
  const delay = typeof timing?.delay === "number" ? timing.delay : 0;
  const paused: Animation[] = [];
  const start = () => {
    try {
      pop.currentTime = delay + duration * DOM_HOLD_AT;
      pop.pause();
      paused.push(pop);
      for (const a of (area as Element & { getAnimations?: (o?: { subtree: boolean }) => Animation[] } | null)?.getAnimations?.({ subtree: true }) ?? []) {
        if (a !== pop && a.playState === "running") {
          a.pause();
          paused.push(a);
        }
      }
    } catch {
      /* a nicety: never let it break anything */
    }
  };
  const release = () => {
    for (const a of paused) {
      try {
        if (a.playState === "paused") a.play();
      } catch {
        /* finished or cancelled meanwhile */
      }
    }
  };
  // The pop reaches its peak after DOM_HOLD_AT of its length; the hold starts there.
  window.setTimeout(() => {
    start();
    window.setTimeout(release, ms);
  }, Math.max(0, delay + duration * DOM_HOLD_AT));
}

/** Test hook: forget the gap. */
export function resetDomFeelForTest(): void {
  lastHold = -Infinity;
}
