/**
 * Overcharge's feel (lane C, set 2, O1; Joe's decisions of 29 Nov 2026; presentation only). A game dealt on its
 * Overcharge stamp carries its window on its state (`oc: { from, to }`, src/lib/arcade/overcharge.ts); the arcade
 * observer (lib/fx/arcade.ts) hands each frame here, and this turns the ticks into moments:
 *
 *  - 2.4 s before (OC_WARN_TICKS, FEEL_TIMINGS): the charge haptic and the shared edge's gold glow building up, with the
 *    build-up's sound (moment.overcharge.build);
 *  - the window (8 s): the edge's steady gold glow and the start's sound slot (shared.overchargeStart, lane D's), then a
 *    tick as each new second of the header's "Double points · Ns" shows (moment.overcharge.tick);
 *  - its last 2.4 s (OC_END_TICKS): three slow bright–dim pulses on the edge (moment.overcharge.ending), then off
 *    (reduced motion: three gentle steps), and at the end a soft power-down haptic and shared.overchargeEnd's slot.
 *
 * Only on a live board (live.ts, and the haptics' and the edge's own gates): never in a demo, a replay or a reveal. It
 * reads the state and never writes it.
 *
 * No in-game pill (Joe, 29 Nov 2026: it covered play in all three games). Instead the state is exposed read-only for
 * lane A's header: `overchargeView()` / `subscribeOvercharge(fn)` here, and `useOvercharge()` (./useOvercharge.ts), each
 * giving `{ active, build, msLeft }` (OverchargeView below), updated from the same frames and ticks as the edge.
 */
import { FEEL_TIMINGS, msToTicks } from "./timings";
import { playCueSlot } from "@/lib/sound";
import { edgeHold } from "./edge";
import { feelCharge, feelPowerDown } from "./feelHaptics";
import { feelLive } from "./live";

/** 1.5 s of build-up before the window, and its last 1.5 s ending. */
/** The build-up before the window and the end pulses inside its end, ticks (FEEL_TIMINGS.overcharge, lib/feel/timings.ts). */
export const OC_WARN_TICKS = msToTicks(FEEL_TIMINGS.overcharge.buildMs);
export const OC_END_TICKS = msToTicks(FEEL_TIMINGS.overcharge.endMs);

export type OcPhase = "idle" | "warn" | "on" | "ending";

/** The phase at `tick` for a window (the arithmetic every moment follows). */
export function ocPhase(window: { from: number; to: number } | undefined, tick: number): OcPhase {
  if (!window) return "idle";
  if (tick > window.to) return "idle";
  if (tick > window.to - OC_END_TICKS) return "ending";
  if (tick > window.from) return "on";
  if (tick > window.from - OC_WARN_TICKS) return "warn";
  return "idle";
}

/**
 * Overcharge as lane A's header reads it (read-only):
 *  - `build`: the build-up before the window (the gold edge rising); `msLeft` is the time until the window opens;
 *  - `active`: the 8 s window, its end pulses included; `msLeft` is the time left in it;
 *  - neither: `msLeft` 0.
 * `msLeft` is whole tenths of a second (a multiple of 100), so a reader renders at most ten times a second. Always the
 * idle view in an intro demo, a replay, a reveal or off a live game stage.
 */
export interface OverchargeView {
  active: boolean;
  build: boolean;
  msLeft: number;
}
export const OVERCHARGE_IDLE: OverchargeView = Object.freeze({ active: false, build: false, msLeft: 0 });
let view: OverchargeView = OVERCHARGE_IDLE;
const subscribers = new Set<() => void>();
/** The current view (the same object until it changes). */
export function overchargeView(): OverchargeView {
  return view;
}
/** Calls `fn` whenever the view changes; returns the unsubscribe. */
export function subscribeOvercharge(fn: () => void): () => void {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}
function setView(next: OverchargeView): void {
  if (next.active === view.active && next.build === view.build && next.msLeft === view.msLeft) return;
  view = next.active || next.build ? next : OVERCHARGE_IDLE;
  for (const fn of subscribers) fn();
}
/** With no game frame for this long (the stage gone mid-window, a hidden tab), the view goes idle. */
export const OVERCHARGE_STALE_MS = 1000;
let stale: ReturnType<typeof setTimeout> | null = null;
function keepFresh(): void {
  if (stale) clearTimeout(stale);
  stale = view === OVERCHARGE_IDLE ? null : setTimeout(() => setView(OVERCHARGE_IDLE), OVERCHARGE_STALE_MS);
}
const tenths = (ticks: number) => Math.max(0, Math.ceil((ticks * 1000) / 60 / 100) * 100);

let last: { game: string; phase: OcPhase } | null = null;
/** The whole second the header line "Double points · Ns" last showed (lane D's tick, N002); -1 outside the window. */
let tickedSecond = -1;
/** The game's `ocExtra` as the last frame showed it (-1: none seen yet), for the doubled-point sparkle (N003). */
let seenExtra = -1;

/** One drawn frame of a game's run (the arcade observer). */
export function overchargeFrame(game: string, state: object, over: boolean): void {
  const s = state as { tick?: number; oc?: { from: number; to: number } };
  if (!s.oc) {
    if (last?.game === game) end(game, false);
    return;
  }
  const ocExtra = (state as { ocExtra?: number }).ocExtra ?? 0;
  const tick = s.tick ?? 0;
  const phase: OcPhase = over ? "idle" : ocPhase(s.oc, tick);
  const was = last?.game === game ? last.phase : "idle";
  // Only on a live board (never a demo, a replay or a reveal); asked only while a window is near or open, or changing.
  const live = (phase !== "idle" || phase !== was) && typeof document !== "undefined" && feelLive(document.querySelector("[data-game-stage]"));
  // The header's view.
  if (!live || phase === "idle") setView(OVERCHARGE_IDLE);
  else if (phase === "warn") setView({ active: false, build: true, msLeft: tenths(s.oc.from - tick) });
  else setView({ active: true, build: false, msLeft: tenths(s.oc.to - tick) });
  keepFresh();
  // The header line ticks down in whole seconds (overchargeLine): one tick as each new second shows while the window is on (lane D, N002;
  // none as it opens, where the start sound plays, and none in its ending, where the pulses' sound plays).
  if (live && phase === "on") {
    const second = Math.max(1, Math.ceil((s.oc.to - tick) / 60));
    if (was === "on" && second !== tickedSecond) playCueSlot("moment.overcharge.tick");
    tickedSecond = second;
  } else tickedSecond = -1;
  // A point counted twice (Joe's decision of 6 Dec 2026, N003; flagged: he wants a better take): the game's `ocExtra` rose
  // since the last frame drawn inside the window, so the extra unit shows as a sparkle over the game's own hit sound.
  // Only while the window is on or ending (the extra only counts then) and never on a game's first frame.
  if (live && (phase === "on" || phase === "ending") && seenExtra >= 0 && ocExtra > seenExtra) playCueSlot("moment.overcharge.doubled");
  seenExtra = ocExtra;
  if (phase !== was) {
    if (live) {
      if (phase === "warn") {
        feelCharge();
        edgeHold("gold", "build");
        playCueSlot("moment.overcharge.build");
      } else if (phase === "on") {
        edgeHold("gold", "on");
        playCueSlot("shared.overchargeStart");
      } else if (phase === "ending") {
        edgeHold("gold", "ending");
        playCueSlot("moment.overcharge.ending");
      }
      else if (phase === "idle") {
        if (was === "ending" || was === "on") {
          feelPowerDown();
          playCueSlot("shared.overchargeEnd");
        }
        edgeHold("gold", "off");
      }
    } else if (phase === "idle") edgeHold("gold", "off");
    last = { game, phase };
  }
}

function end(_game: string, sound: boolean): void {
  tickedSecond = -1;
  seenExtra = -1;
  if (sound) feelPowerDown();
  edgeHold("gold", "off");
  last = null;
  setView(OVERCHARGE_IDLE);
  keepFresh();
}

/** Test hook. */
export function resetOverchargeForTest(): void {
  last = null;
  tickedSecond = -1;
  seenExtra = -1;
  setView(OVERCHARGE_IDLE);
}
