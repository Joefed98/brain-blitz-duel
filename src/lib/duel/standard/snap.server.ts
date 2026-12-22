/**
 * Snap's grade (Dec 2026, snapRev 1), server only: the tap log walked against the stored deal, then the scoring
 * standard's shape (shape.ts). Standalone for now: Snap is not registered, so generate.server.ts's gradeAnswer does not
 * reach it; the second half adds one line there (`if (isSnapPuzzle(puzzle)) return gradeSnapAnswer(...)`).
 *
 *  - The phone sends only tap times ("log1:t,t,t"); reaction, misses and wrong taps are the server's (`replaySnap`).
 *  - Finish: at most SNAP_FINISH_MAX_MISSES matches missed and SNAP_FINISH_MAX_WRONG wrong taps: 150 + speed (the
 *    average reaction, a miss counting as SNAP_SPEED_ZERO_MS) + a clean bonus (less SNAP_CLEAN_PER_WRONG a wrong tap).
 *  - Otherwise up to SNAP_UNFINISHED_MAX by matches caught less wrong taps.
 */
import { latestTapMs, type Graded } from "../grade";
import { decodeTapTimes } from "../tapLog";
import { SNAP_REV_AGREED, isSnapPuzzle, replaySnap, snapMatches, snapRunEndMs, snapTimeLimitMs, type SnapPuzzleData } from "../snap";
import { cleanPoints, standardFinish, standardUnfinished, type StandardScore } from "./shape";
import {
  SNAP_CLEAN_MAX,
  SNAP_CLEAN_PER_WRONG,
  SNAP_FINISH_MAX_MISSES,
  SNAP_FINISH_MAX_WRONG,
  SNAP_SPEED_ZERO_MS,
  snapAgreedSpeedPoints,
  snapSpeedPoints,
  snapUnfinishedCredit,
} from "./snapRules";

export interface SnapGrade {
  finished: boolean;
  score: number;
  parts: StandardScore["parts"];
  caught: number;
  misses: number;
  wrong: number;
  total: number;
  /** Average reaction of the caught matches, ms (null when none). */
  avgReactionMs: number | null;
  /** The average the speed points use (misses counted as SNAP_SPEED_ZERO_MS). */
  speedAvgMs: number;
  /** Per card index: the reaction of a caught match, -1 for a missed match, null for a card that is no match. */
  perCard: (number | null)[];
  /** The round-clock ms of each wrong tap. */
  wrongAt: number[];
  /** What the server did to the log (taps received, repaired, dropped). */
  taps: { received: number; clamped: number; dropped: number; first: string | null };
}

/** Grades a tap-log answer; `latestMs` is the last round-clock ms a tap may carry (the round's end, or a receipt). */
export function gradeSnapLog(puzzle: SnapPuzzleData, answer: string, latestMs = snapTimeLimitMs(puzzle)): SnapGrade {
  const { times, diag } = decodeTapTimes(answer, latestMs);
  const replay = replaySnap(puzzle, times);
  const { caught, misses, wrong, total } = replay;
  const avgReactionMs = caught ? Math.round(replay.reactions.reduce((a, b) => a + b, 0) / caught) : null;
  const speedAvgMs = total ? (replay.reactions.reduce((a, b) => a + b, 0) + misses * SNAP_SPEED_ZERO_MS) / total : SNAP_SPEED_ZERO_MS;
  const finished = total > 0 && misses <= SNAP_FINISH_MAX_MISSES && wrong <= SNAP_FINISH_MAX_WRONG;
  // snapRev 2: full speed at 450 ms, held to the share of the matches caught.
  const speed = (puzzle.snapRev ?? 1) >= SNAP_REV_AGREED ? snapAgreedSpeedPoints(speedAvgMs, caught, total) : snapSpeedPoints(speedAvgMs);
  const s: StandardScore = finished
    ? standardFinish({ speed, bonus: cleanPoints(SNAP_CLEAN_MAX, SNAP_CLEAN_PER_WRONG, wrong), measure: "clean" })
    : standardUnfinished(snapUnfinishedCredit(caught, wrong, total));
  const match = snapMatches(puzzle);
  // A caught match's reaction, -1 for a match nobody caught, null for a card that is no match.
  const perCard: (number | null)[] = puzzle.cards.map((_, k) => {
    const c = replay.caughtAt[k];
    if (c !== null && c !== undefined) return c - puzzle.at[k]!;
    return match[k] ? -1 : null;
  });
  const wrongAt: number[] = [];
  replay.outcomes.forEach((o, i) => {
    if (o === "wrong") wrongAt.push(times[i]!);
  });
  return { finished, score: s.score, parts: s.parts, caught, misses, wrong, total, avgReactionMs, speedAvgMs, perCard, wrongAt, taps: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped, first: diag.first } };
}

/**
 * The answer as `gradeAnswer` returns it (Graded, with the standard's parts in `extra`), for the second half's one-line
 * dispatch. `msLeftAtReceipt` is the room's received-time claim (grade.ts `latestTapMs`), absent for practice.
 */
export function gradeSnapAnswer(puzzle: unknown, answer: string, receivedMsRemaining?: number): Graded {
  if (!isSnapPuzzle(puzzle)) throw new Error("not a Snap puzzle");
  const limit = snapTimeLimitMs(puzzle);
  const g = gradeSnapLog(puzzle, answer, latestTapMs(limit, receivedMsRemaining));
  return {
    answer,
    isCorrect: g.finished,
    score: g.score,
    reactionAvgMs: g.avgReactionMs,
    correctCount: g.caught,
    errors: g.wrong,
    extra: {
      parts: g.parts,
      standard: 1,
      snapRev: puzzle.snapRev ?? 1,
      caught: g.caught,
      misses: g.misses,
      wrong: g.wrong,
      total: g.total,
      perCard: g.perCard,
      wrongAt: g.wrongAt,
      taps: g.taps,
    },
    storedMs: Math.max(0, limit - snapRunEndMs(puzzle)),
  };
}
