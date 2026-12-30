/**
 * The round-end clock the Retro part A looks share (docs/build-dec-2026/README.md): seconds into a game's own finish, how
 * long its last frame has been held, and the RUN BANKED band's place and moment. Display only.
 */
import type { PuzzleType } from "@/lib/duel/types";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { roundEndNow, roundEndProgress, type RoundEndMoment } from "@/lib/roundEnd/moment";
import { BANKED_GOLD, BANKED_RED, clamp, easeOut, lerp, runBanked, type Ctx } from "./retroGlow.renderer";

export interface EndClock {
  end: RoundEndMoment;
  won: boolean;
  cause: string;
  /** Seconds into the finish, then its whole length. */
  t: number;
  /** Seconds its last frame has been held (long settled once the box is in, or under reduced motion). */
  rest: number;
  /** 0 until the box arrives, then 1. */
  boxed: number;
  /** Ms into the marquee. */
  age: number;
}

/** A saved answer draws the held finish without reading or starting a live
 * clock. It stops before the marquee and the separate performance box. */
export function endClock(type: PuzzleType, over: boolean, seconds: number, saved?: RoundOutcome): EndClock | null {
  if (!over) return null;
  const end: RoundEndMoment | null = saved
    ? { type, phase: "finish", outcome: saved, ms: seconds * 1000, startedAt: 0, still: true }
    : roundEndNow(type);
  if (!end) return null;
  const now = typeof performance === "undefined" ? 0 : performance.now();
  const since = Math.max(0, now - end.startedAt);
  const finish = end.phase === "finish";
  return {
    end,
    won: end.outcome.result === "win",
    cause: end.outcome.result === "loss" ? end.outcome.cause : "",
    t: finish ? roundEndProgress(end, now) * seconds : seconds,
    rest: end.still || end.phase === "box" ? 9 : finish ? 0 : since / 1000,
    boxed: end.phase === "box" ? (end.still ? 1 : easeOut(since / 260)) : 0,
    age: end.phase === "marquee" ? since : 9_999,
  };
}

/**
 * RUN BANKED: at `y` for the marquee, then standing just over the box, which is centred in the play area. As the box comes
 * in, the board under the band drops to 82% (the signed box pictures), so call this after everything else is drawn.
 */
export function banked(ctx: Ctx, W: number, H: number, clock: EndClock, y: number): void {
  if (clock.end.phase === "finish") return;
  // The band and the box are sizes in screen pixels, so both are placed in them, whatever this canvas is scaled by.
  const k = ctx.canvas?.clientWidth / W || 1;
  const tall = H * k;
  const over = (tall / 2 - lerp(199, 211, clamp((tall - 615) / 160))) / k;
  if (clock.boxed > 0) {
    ctx.fillStyle = `rgba(4,3,14,${0.18 * clock.boxed})`;
    ctx.fillRect(0, over + 16 / k, W, H);
  }
  runBanked(ctx, W / 2, lerp(y, over, clock.boxed), clock.age, clock.won ? BANKED_GOLD : BANKED_RED, 1 / k);
}
