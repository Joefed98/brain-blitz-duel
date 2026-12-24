/**
 * Top Bins' round end as its drawings read it (looks build, December 2026; display only: nothing here is stored, scored
 * or replayed). The win and loss reading is Joe's (24 Dec 2026): a kicks game with no finish line is won at 150 or
 * more; a loss shows the clock if a kick was left untaken, else whatever last kept the ball out.
 */
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_OUT_UNTAKEN, fk8Score, type Fk8State } from "./freekickV8";

/** The score a scoring-only game is won at. */
export const FK8_WIN_SCORE = 150;
export type Fk8LossCause = "clock" | "save" | "woodwork";

export function fk8Outcome(s: Readonly<Fk8State>): RoundOutcome {
  if (fk8Score(s as Fk8State) >= FK8_WIN_SCORE) return { result: "win" };
  let cause: Fk8LossCause = "clock";
  for (const o of s.outs) {
    if (o < 0 || o === FK8_OUT_UNTAKEN) return { result: "loss", cause: "clock" };
    if (o !== FK8_OUT_GOAL) cause = o === FK8_OUT_SAVED ? "save" : "woodwork";
  }
  return { result: "loss", cause };
}

export interface Fk8End {
  win: boolean;
  cause: Fk8LossCause;
  /** How far the finish has run, 0…1; 1 holds its last frame (the box over it, or reduced motion). */
  p: number;
  still: boolean;
}

/** The finish as it stands, or null while the round is played (and where nothing has asked for one). */
export function fk8End(nowMs: number): Fk8End | null {
  const m = roundEndNow("freekick");
  if (!m) return null;
  return {
    win: m.outcome.result === "win",
    cause: m.outcome.result === "loss" ? (m.outcome.cause as Fk8LossCause) : "clock",
    p: m.phase === "finish" ? roundEndProgress(m, nowMs) : 1,
    still: m.still,
  };
}
