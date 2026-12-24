/**
 * The round-end clock the Retro part A looks share (docs/build-dec-2026/README.md): seconds into a game's own finish, how
 * long its last frame has been held, and the RUN BANKED band's place and moment. Display only.
 */
import type { PuzzleType } from "@/lib/duel/types";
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

/** Null while the run is on, or where nothing has registered this game's end. */
export function endClock(type: PuzzleType, over: boolean, seconds: number): EndClock | null {
  const end = over ? roundEndNow(type) : null;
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

/** RUN BANKED: at `y` for the marquee, then standing just over the box, which is centred in the play area. */
export function banked(ctx: Ctx, W: number, H: number, clock: EndClock, y: number, u: number): void {
  if (clock.end.phase === "finish") return;
  const over = H / 2 - lerp(192, 211, clamp((H - 615) / 160)) * u;
  runBanked(ctx, W / 2, lerp(y, over, clock.boxed), clock.age, clock.won ? BANKED_GOLD : BANKED_RED, u);
}
