/**
 * Downhill's round end as its drawings read it (downhillRev 3; looks build, December 2026; display only: nothing here is
 * stored, scored or replayed). Crossing the finish line is the win (outcomes.data.ts). A run the clock ends is lost: on
 * a penalty when a missed gate was the last thing to set him back, else on the clock.
 */
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import type { DownhillState } from "./downhill";

/** `slower` (a rival's better time) is drawn, and never dealt: the run does not know another player's time. */
export type DownhillLossCause = "clock" | "penalty" | "slower";

export function downhillOutcome(s: Readonly<DownhillState>): RoundOutcome {
  if (s.ended === 1) return { result: "win" };
  // The moments that set a skier back: 2 a missed gate, 3 a pole, 5 the fence.
  const last = [...s.pops].reverse().find((p) => p.k === 2 || p.k === 3 || p.k === 5);
  return { result: "loss", cause: s.missed > 0 && last?.k === 2 ? "penalty" : "clock" };
}

/** How long each finish runs (ms). */
export const DOWNHILL3_FINISH_MS = { win: 3400, clock: 3000, penalty: 3200, slower: 3200 } as const;
/** Metres he runs on after the line, or the buzzer, before he stands. */
export const MTN_STOP = { win: 3, loss: 2.2 } as const;
/** Where he is `t` seconds after the end: hard on his edges, so the line stays in the picture under him. */
export function mtnEndPlace(s0: number, x0: number, finishS: number, won: boolean, t: number): { s: number; x: number; v: number } {
  const run = won ? MTN_STOP.win : MTN_STOP.loss, tau = 0.3, k = Math.exp(-Math.max(0, t) / tau);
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
  return DOWNHILL3_FINISH_MS[o.result === "win" ? "win" : (o.cause as DownhillLossCause)];
}
