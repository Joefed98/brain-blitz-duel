/**
 * A broken game log in a rated match made from 25 Dec 2026 (`logRev: 1` on every puzzle; Joe, 25 Dec 2026): the player
 * who sent it scores 0 for that game and the match settles as normal, with the flag kept against them
 * (moderation.rated_flags). It used to freeze the match for everyone, so a losing player could stop the winner's rating
 * from moving by sending one.
 *
 * A log is broken when the server's own replay says so (`extra.flagged`): inputs it had to repair, a claimed score or a
 * checkpoint that isn't the replay's. An answer with no run in it (the round's time ran out before the game started on
 * the phone) is not a broken log: it is no run, and scores 0 with no flag.
 *
 * Grading only, and only on a stamped puzzle (the stamp sits in the puzzle's private half, secrets.ts: a phone never
 * needs it). A match made before the stamp keeps its grades and its freeze (src/lib/rated/match.ts), and every other
 * room, Practice, the Daily, challenges and tournaments never carry it.
 */
import { isEmptyRunAnswer } from "@/lib/arcade/sportsKit";

import type { Graded } from "./resultShape";
import type { PuzzleData } from "./types";

export const LOG_REV = 1;

/** Stamps a new rated match's puzzle with the rule. */
export function stampLogRev<T extends PuzzleData>(puzzle: T): T {
  return { ...puzzle, logRev: LOG_REV };
}

/** The puzzle without the rule: a friend challenge made from a rated match copies its puzzles, and isn't rated. */
export function dropLogRev<T extends PuzzleData>(puzzle: T): T {
  if (!puzzleUsesLogRev(puzzle)) return puzzle;
  const copy: T & { logRev?: unknown } = { ...puzzle };
  delete copy.logRev;
  return copy;
}

export function puzzleUsesLogRev(puzzle: unknown): boolean {
  return (puzzle as { logRev?: unknown } | null | undefined)?.logRev === LOG_REV;
}

type Extra = Record<string, unknown> | null | undefined;

/** A stored grade the rule scored 0 for a broken log: it is flagged, and it holds up nobody's rating. */
export function scoredZeroForLog(extra: Extra): boolean {
  return extra?.["flagged"] === true && extra["brokenLog"] === LOG_REV;
}

/** A stored grade for an answer with no run in it, which the replay alone would have flagged: never an opponent's run. */
export function gradedNoRun(extra: Extra): boolean {
  return extra?.["noRun"] === LOG_REV;
}

/**
 * The grade under the rule: as it was for an honest log, 0 for a broken one or for none. What the replay made of a
 * broken log is kept beside the flag for the review, and nothing else of it is stored: no parts that add up to a score
 * the player didn't get.
 */
export function gradeUnderLogRule(answer: string, grade: Graded): Graded {
  const extra = grade.extra;
  if (extra?.["flagged"] !== true) return grade;
  const zero = { ...grade, score: 0, isCorrect: false, correctCount: null, errors: null, storedMs: 0 };
  if (isEmptyRunAnswer(answer)) return { ...zero, extra: { flagged: false, noRun: LOG_REV } };
  const kept = Object.fromEntries(["reason", "flagReason", "desyncTick", "endedSeconds", "diag"].filter((k) => extra[k] !== undefined).map((k) => [k, extra[k]]));
  return { ...zero, extra: { ...kept, flagged: true, brokenLog: LOG_REV, replayScore: grade.score } };
}
