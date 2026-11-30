/**
 * Overcharge's feel (lane C, set 2, O1; Joe's decisions of 29 Nov 2026; presentation only). A game dealt on its
 * Overcharge stamp carries its window on its state (`oc: { from, to }`, src/lib/arcade/overcharge.ts); the arcade
 * observer (lib/fx/arcade.ts) hands each frame here, and this turns the ticks into moments:
 *
 *  - 2.4 s before (OC_WARN_TICKS, FEEL_TIMINGS): the charge haptic and the shared edge's gold glow building up;
 *  - the window (8 s): the edge's steady gold glow, the start's sound slot (shared.overchargeStart, a placeholder from
 *    lane D: silent until it has a file), and the "2× OVERCHARGE" pill with a draining bar (components/fx/
 *    OverchargePill.tsx);
 *  - its last 2.4 s (OC_END_TICKS): three slow bright–dim pulses on the edge, then off (reduced motion: three gentle
 *    steps), and at the end a soft power-down haptic and shared.overchargeEnd's slot.
 *
 * Only on a live board (live.ts, and the haptics' and the edge's own gates): never in a demo, a replay or a reveal. It
 * reads the state and never writes it.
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

/** What the pill shows: the phase and how much of the window is left (1 at its start, 0 at its end). */
export interface OcView {
  game: string;
  phase: OcPhase;
  left: number;
}
const listeners = new Set<(v: OcView) => void>();
export function onOvercharge(fn: (v: OcView) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let last: { game: string; phase: OcPhase } | null = null;

/** One drawn frame of a game's run (the arcade observer). */
export function overchargeFrame(game: string, state: object, over: boolean): void {
  const s = state as { tick?: number; oc?: { from: number; to: number } };
  if (!s.oc) {
    if (last?.game === game) end(game, false);
    return;
  }
  const tick = s.tick ?? 0;
  const phase: OcPhase = over ? "idle" : ocPhase(s.oc, tick);
  const was = last?.game === game ? last.phase : "idle";
  const left = phase === "on" || phase === "ending" ? Math.max(0, Math.min(1, (s.oc.to - tick) / (s.oc.to - s.oc.from))) : phase === "warn" ? 1 : 0;
  if (phase !== was) {
    const live = typeof document !== "undefined" && feelLive(document.querySelector("[data-game-stage]"));
    if (live) {
      if (phase === "warn") {
        feelCharge();
        edgeHold("gold", "build");
      } else if (phase === "on") {
        edgeHold("gold", "on");
        playCueSlot("shared.overchargeStart");
      } else if (phase === "ending") edgeHold("gold", "ending");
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
  if (phase !== "idle" || was !== "idle") for (const fn of listeners) fn({ game, phase, left });
}

function end(game: string, sound: boolean): void {
  if (sound) feelPowerDown();
  edgeHold("gold", "off");
  last = null;
  for (const fn of listeners) fn({ game, phase: "idle", left: 0 });
}

/** Test hook. */
export function resetOverchargeForTest(): void {
  last = null;
}
