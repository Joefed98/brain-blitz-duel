/**
 * Trio's grade (Dec 2026, trioRev 1), server only: the claim log walked against the stored deal, then the scoring
 * standard's shape (shape.ts). Standalone for now: Trio is not registered, so generate.server.ts's gradeAnswer does not
 * reach it; the second half adds one line there (`if (isTrioPuzzle(puzzle)) return gradeTrioAnswer(...)`).
 *
 *  - The phone sends only claims ("log1:a.b.c@t,…"); what each found and when is the server's (`replayTrio`).
 *  - Finish: the goal's trios found before the buzzer: 150 + speed (when the goal was reached) + bonus (trios beyond the
 *    goal, and a clean-table part less TRIO_CLEAN_PER_WRONG a wrong claim).
 *  - Otherwise up to TRIO_UNFINISHED_MAX by trios found less half a trio for each wrong claim.
 */
import { paceFullByS } from "../levelPace";
import { latestTapMs, type Graded } from "../grade";
import { decodeTrioClaims, isTrioPuzzle, replayTrio, trioShortRules, trioTimeLimitMs, type TrioPuzzleData } from "../trio";
import { cleanPoints, speedPoints, standardFinish, standardUnfinished, type StandardScore } from "./shape";
import {
  TRIO_CLEAN_MAX,
  TRIO_CLEAN_PER_WRONG,
  TRIO_EXTRAS_MAX,
  TRIO_EXTRAS_ONLY_MAX,
  TRIO_SPEED_MAX,
  trioFoundCredit,
  trioFull,
  trioRule,
  trioUnfinishedCredit,
} from "./trioRules";

export interface TrioGrade {
  finished: boolean;
  score: number;
  parts: StandardScore["parts"];
  found: number;
  wrong: number;
  goal: number;
  /** The round-clock ms the goal's last trio was found (null short of the goal). */
  goalAt: number | null;
  /** Round-clock ms of each trio found, in order. */
  foundAt: number[];
  wrongAt: number[];
  /** Claims ignored because the table was locked. */
  locked: number;
  /** The extras and clean parts of the bonus (the finish's two bonus lines). */
  extrasPoints: number;
  cleanPoints: number;
  claims: { received: number; clamped: number; dropped: number; first: string | null };
  /** trioRev 2: the failed features of each wrong claim, and when the run reached 200 (null short of it). */
  failed: number[][] | null;
  fullAt: number | null;
}

/** Grades a claim-log answer; `latestMs` is the last round-clock ms a claim may carry (the round's end, or a receipt). */
export function gradeTrioLog(puzzle: TrioPuzzleData, answer: string, latestMs = trioTimeLimitMs(puzzle)): TrioGrade {
  const limit = trioTimeLimitMs(puzzle);
  const rule = trioRule(puzzle.level);
  const { claims, diag } = decodeTrioClaims(answer, latestMs);
  const replay = replayTrio(puzzle, claims);
  const found = replay.found.length;
  const wrong = replay.wrongAt.length;
  const short = trioShortRules(puzzle);
  const finished = found >= puzzle.goal;
  const goalAt = finished ? replay.found[puzzle.goal - 1]!.t : null;
  let extrasPoints = 0;
  let clean = 0;
  let s: StandardScore;
  if (finished) {
    extrasPoints = ((short ? TRIO_EXTRAS_ONLY_MAX : TRIO_EXTRAS_MAX) * Math.min(rule.extrasFullAt, found - puzzle.goal)) / rule.extrasFullAt;
    clean = short ? 0 : cleanPoints(TRIO_CLEAN_MAX, TRIO_CLEAN_PER_WRONG, wrong);
    const speed = speedPoints(TRIO_SPEED_MAX, limit - goalAt!, limit, (paceFullByS(puzzle) ?? rule.speedFullByMs / 1000) * 1000);
    s = standardFinish({ speed, bonus: extrasPoints + clean, measure: "extra trios" });
  } else {
    s = standardUnfinished(short ? trioFoundCredit(found, puzzle.goal) : trioUnfinishedCredit(found, wrong, puzzle.goal));
  }
  return {
    finished,
    score: s.score,
    parts: s.parts,
    found,
    wrong,
    goal: puzzle.goal,
    goalAt,
    foundAt: replay.found.map((f) => f.t),
    wrongAt: replay.wrongAt,
    locked: replay.outcomes.filter((o) => o === "locked").length,
    extrasPoints: Math.round(extrasPoints),
    cleanPoints: Math.round(clean),
    claims: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped, first: diag.first },
    failed: short ? replay.failed : null,
    fullAt: short && trioFull(puzzle.level, replay.found.map((f) => f.t)) ? replay.found[puzzle.goal + rule.extrasFullAt - 1]!.t : null,
  };
}

/**
 * The answer as `gradeAnswer` returns it (Graded, with the standard's parts in `extra`), for the second half's one-line
 * dispatch. `receivedMsRemaining` is the room's received-time claim (grade.ts `latestTapMs`), absent for practice.
 */
export function gradeTrioAnswer(puzzle: unknown, answer: string, receivedMsRemaining?: number): Graded {
  if (!isTrioPuzzle(puzzle)) throw new Error("not a Trio puzzle");
  const limit = trioTimeLimitMs(puzzle);
  const g = gradeTrioLog(puzzle, answer, latestTapMs(limit, receivedMsRemaining));
  return {
    answer,
    isCorrect: g.finished,
    score: g.score,
    reactionAvgMs: null,
    correctCount: g.found,
    errors: g.wrong,
    extra: {
      parts: g.parts,
      standard: 1,
      trioRev: puzzle.trioRev ?? 1,
      found: g.found,
      wrong: g.wrong,
      goal: g.goal,
      goalAt: g.goalAt,
      foundAt: g.foundAt,
      wrongAt: g.wrongAt,
      locked: g.locked,
      extrasPoints: g.extrasPoints,
      cleanPoints: g.cleanPoints,
      claims: g.claims,
      ...(g.failed ? { failed: g.failed } : {}),
    },
    // Between two 200s the earlier 200 wins; below that, the goal's time as before.
    storedMs: Math.max(0, limit - (g.fullAt ?? g.goalAt ?? limit)),
  };
}
