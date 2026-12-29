/**
 * Apex's round end as its drawings read it (looks build, December 2026; display only: nothing here is stored, scored or
 * replayed). Crossing the line is the win (outcomes.data.ts). An unfinished race is "overtaken" when the car went off the
 * tarmac or into the tyres (racingSetback: the sim holds no rivals, so this is its only lost place), else the clock.
 */
import { racingSetback } from "@/lib/roundEnd/setbacks";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { RACING_REV_6, type RacingState } from "./racing";

export type RacingLossCause = "clock" | "overtaken";

/** Null for a deal older than racingRev 6: the finish was not made for it, so it keeps its own end. */
export function racingOutcome(s: Readonly<RacingState>): RoundOutcome | null {
  if (s.rev < RACING_REV_6) return null;
  return s.finishTick > 0 ? { result: "win" } : { result: "loss", cause: racingSetback(s) };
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
