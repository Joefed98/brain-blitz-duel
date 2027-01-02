/**
 * Slipstream's round end as its drawings read it (slipstreamRev 2; looks build, December 2026; display only: nothing
 * here is stored, scored or replayed). A win is 150 or more (outcomes.data.ts), which every finished race scores, in any
 * place; one nobody rode scores 0, and he rolls in behind the rest: outsprinted. So is a race the clock ends when a rival
 * he had passed was back in front at the end; else it is the clock's.
 */
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { scoreOutcome, type RoundOutcome } from "@/lib/roundEnd/types";
import { SLIPSTREAM_REV_2, slipstreamScore, type SlipstreamState } from "./slipstream";

export type SlipstreamLossCause = "clock" | "outsprinted";

/** Null for a deal older than slipstreamRev 2: the finish was not made for it, so it keeps its own end. */
export function slipstreamOutcome(s: Readonly<SlipstreamState>): RoundOutcome | null {
  if (s.rev < SLIPSTREAM_REV_2) return null;
  return scoreOutcome(slipstreamScore(s as SlipstreamState), s.ended === 1 || s.passed & ~s.beaten ? "outsprinted" : "clock");
}

/** How long each finish runs (ms). */
export const SLIPSTREAM2_FINISH_MS = { win: 3400, clock: 3000, outsprinted: 3400 } as const;

export interface SlipstreamEnd {
  win: boolean;
  cause: SlipstreamLossCause;
  /** How far the finish has run, 0…1; 1 holds its last frame (the box over it, or reduced motion). */
  p: number;
  still: boolean;
}
export function slipstreamEnd(nowMs: number): SlipstreamEnd | null {
  const m = roundEndNow("slipstream");
  if (!m) return null;
  return {
    win: m.outcome.result === "win",
    cause: m.outcome.result === "loss" ? (m.outcome.cause as SlipstreamLossCause) : "clock",
    p: m.phase === "finish" ? roundEndProgress(m, nowMs) : 1,
    still: m.still,
  };
}

/**
 * The photo finish: `t` seconds after the end he has rolled this far on (m), the line still under his back wheel, and
 * the pack has raced on this many ticks of its own ride.
 */
export function slipstreamEndRun(win: boolean, cause: SlipstreamLossCause, t: number): { on: number; ticks: number } {
  const ease = (tau: number) => 1 - Math.exp(-Math.max(0, t) / tau);
  return { on: (win || cause === "outsprinted" ? 0.9 : 0.8) * ease(0.32), ticks: win ? 5 * ease(0.24) : 60 * ease(cause === "outsprinted" ? 1.08 : 0.75) };
}

/** The finish's own length for a race that has ended, in either view. */
export function slipstream2HoldMs(s: Readonly<SlipstreamState>): number {
  const o = slipstreamOutcome(s);
  return SLIPSTREAM2_FINISH_MS[o?.result === "loss" ? (o.cause as SlipstreamLossCause) : "win"];
}

/** The dimming both views lay over a loss: dusk at the edges, light left on him. */
export function slipstreamShade(ctx: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, k: number): void {
  const g = ctx.createRadialGradient(x, y, w * 0.1, x, y, w * 1.3);
  g.addColorStop(0, `rgba(10,16,40,${(0.05 * k).toFixed(3)})`); // design-lint-ignore: game art (the loss's shade)
  g.addColorStop(0.35, `rgba(10,16,40,${(0.4 * k).toFixed(3)})`); // design-lint-ignore: game art (the loss's shade)
  g.addColorStop(1, `rgba(8,12,32,${(0.7 * k).toFixed(3)})`); // design-lint-ignore: game art (the loss's shade)
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/**
 * The one thing drawn over the race: a slim bar of what is left in his legs, with a white notch where a sprint from here
 * to the line would leave nothing (once that is on the bar at all). Cyan, and amber when there is no longer enough for it. `k` fades it at the end.
 */
export function slipstreamEnergyBar(ctx: CanvasRenderingContext2D, w: number, h: number, energy: number, need: number, k = 1): void {
  if (k <= 0) return;
  const x = 16, W = w - 32, y = h - 29, H = 9, e = Math.max(0, Math.min(1, energy)), ok = need > 1 || energy >= need;
  const pill = (px: number, py: number, pw: number, ph: number, r: number) => {
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, r);
  };
  ctx.save();
  ctx.globalAlpha = k;
  pill(x - 1.5, y - 1.5, W + 3, H + 3, 6);
  ctx.fillStyle = "rgba(8,14,34,.4)"; // design-lint-ignore: game art (the energy bar)
  ctx.fill();
  pill(x, y, W, H, 4.5);
  ctx.fillStyle = "rgba(8,14,34,.62)"; // design-lint-ignore: game art (the energy bar)
  ctx.fill();
  if (e > 0.004) {
    ctx.save();
    ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + H);
    g.addColorStop(0, ok ? "#8ff3ff" : "#ffd98a"); // design-lint-ignore: game art (the energy bar)
    g.addColorStop(1, ok ? "#19b4e6" : "#f0a52a"); // design-lint-ignore: game art (the energy bar)
    ctx.fillStyle = g;
    pill(x, y, W * e, H, 4.5);
    ctx.fill();
    ctx.restore();
  }
  if (need > 0 && need <= 1) {
    pill(x + W * need - 3.5, y - 7.5, 7, 24, 3.5);
    ctx.fillStyle = "rgba(8,14,34,.55)"; // design-lint-ignore: game art (the notch's edge)
    ctx.fill();
    pill(x + W * need - 2, y - 6, 4, 21, 2);
    ctx.fillStyle = "#ffffff"; // design-lint-ignore: game art (the notch)
    ctx.fill();
  }
  ctx.restore();
}
