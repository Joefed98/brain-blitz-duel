/**
 * Apex's round end as its drawings read it (looks build, December 2026; display only: nothing here is stored, scored or
 * replayed). Crossing the line is the win (outcomes.data.ts). An unfinished race is lost on the clock; if another
 * player's car was ahead when time ran out, the finish shows that car getting away.
 */
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import type { RacingState } from "./racing";
import { racingGhostsNow } from "./racing.renderer";

export type RacingLossCause = "clock" | "overtaken";

export function racingOutcome(s: Readonly<RacingState>): RoundOutcome {
  if (s.finishTick > 0) return { result: "win" };
  const passed = racingGhostsNow().some((g) => g.s > s.s);
  return { result: "loss", cause: passed ? "overtaken" : "clock" };
}

export interface RacingEnd {
  win: boolean;
  cause: RacingLossCause;
  /** How far the finish has run, 0…1; 1 holds its last frame (the box over it, or reduced motion). */
  p: number;
  still: boolean;
}
export function racingEnd(nowMs: number): RacingEnd | null {
  const m = roundEndNow("racing");
  if (!m) return null;
  return {
    win: m.outcome.result === "win",
    cause: m.outcome.result === "loss" ? (m.outcome.cause as RacingLossCause) : "clock",
    p: m.phase === "finish" ? roundEndProgress(m, nowMs) : 1,
    still: m.still,
  };
}
