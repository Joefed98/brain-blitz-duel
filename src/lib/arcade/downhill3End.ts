/**
 * Downhill's round end as its drawings read it (downhillRev 3; looks build, December 2026; display only: nothing here is
 * stored, scored or replayed). Crossing the finish line is the win (outcomes.data.ts). A run the clock ends is lost to
 * whatever set him back last (downhillSetback): a missed gate, a split behind par, or the clock when neither happened.
 */
import { downhillSetback } from "@/lib/roundEnd/downhillSetback";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { DOWNHILL_REV_V3, type DownhillState } from "./downhill";

export type DownhillLossCause = "clock" | "penalty" | "slower";

/** Null for a deal older than downhillRev 3: the finish was not made for it, so it keeps its own end. */
export function downhillOutcome(s: Readonly<DownhillState>): RoundOutcome | null {
  if (s.rev < DOWNHILL_REV_V3) return null;
  return s.ended === 1 ? { result: "win" } : { result: "loss", cause: downhillSetback(s) };
}

/** How long each finish runs (ms). */
export const DOWNHILL3_FINISH_MS = { win: 3400, clock: 3000, penalty: 3200, slower: 3200 } as const;
/** Metres he runs on after the line, or the buzzer, before he stands. */
export const MTN_STOP = { win: 1.5, loss: 2.2 } as const;
/** Where he is `t` seconds after the end: hard on his edges, so the line stays in the picture under him. */
export function mtnEndPlace(s0: number, x0: number, finishS: number, won: boolean, t: number): { s: number; x: number; v: number } {
  const run = won ? MTN_STOP.win : MTN_STOP.loss, tau = won ? 0.25 : finishS - s0 < 12 ? 0.48 : 0.3, k = Math.exp(-Math.max(0, t) / tau);
  return { s: (won ? finishS : s0) + run * (1 - k), x: x0, v: (run / tau) * k };
}

export interface DownhillEnd {
  win: boolean;
  cause: DownhillLossCause;
  /** How far the finish has run, 0…1; 1 holds its last frame (the box over it, or reduced motion). */
  p: number;
  still: boolean;
}
export function downhillEnd(nowMs: number): DownhillEnd | null {
  const m = roundEndNow("downhill");
  if (!m) return null;
  return {
    win: m.outcome.result === "win",
    cause: m.outcome.result === "loss" ? (m.outcome.cause as DownhillLossCause) : "clock",
    p: m.phase === "finish" ? roundEndProgress(m, nowMs) : 1,
    still: m.still,
  };
}

/** The dimming both of Downhill's views lay over a loss: dark at the edges, clear on him. */
export function shadeRound(ctx: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, k: number): void {
  const g = ctx.createRadialGradient(x, y, w * 0.12, x, y, w * 1.15);
  g.addColorStop(0, `rgba(10,16,40,${(0.06 * k).toFixed(3)})`); // design-lint-ignore: game art (the loss's shade)
  g.addColorStop(0.4, `rgba(10,16,40,${(0.42 * k).toFixed(3)})`); // design-lint-ignore: game art (the loss's shade)
  g.addColorStop(1, `rgba(8,12,32,${(0.68 * k).toFixed(3)})`); // design-lint-ignore: game art (the loss's shade)
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** The finish's own length for a run that has ended, in either view. */
export function downhill3HoldMs(s: Readonly<DownhillState>): number {
  const o = downhillOutcome(s);
  return DOWNHILL3_FINISH_MS[o?.result === "loss" ? (o.cause as DownhillLossCause) : "win"];
}
