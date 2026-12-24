/**
 * Three Cups' grade (Dec 2026, cupsRev 1), server only: the pick log walked against the stored run, then the scoring
 * standard's shape (shape.ts). gradeAnswer reaches it through the standard (stamps.ts `cupsRev`, games.server.ts
 * CUPS_STANDARD_GAMES by name): grade.ts's own "cups" case reads the facts, `CUPS_STANDARD_GAMES.cups` scores them on
 * the same `gradeCupsLog` the checks use. `gradeCupsAnswer` is the same grade on its own, for the checks and tools.
 *
 *  - The phone sends only its picks ("cups1:2@4100,0@9030"); right, wrong and missed are the server's (`replayCups`).
 *  - Finish (every round settled, wrong + missed within the run's allowedErrors): 150 + speed (the time left at the
 *    last round, full by cupsFullByMs) + clean picks (cupsRules.ts).
 *  - Otherwise up to 130 by right picks less wrong ones.
 */
import { TIME_CLAIM_TOLERANCE_MS, latestTapMs, type Graded } from "../grade";
import { cupsFullByMs, cupsTimeLimitMs, decodeCupsLog, isCupsPuzzle, replayCups, type CupsPuzzleData, type CupsReplay } from "../cups";
import type { PuzzleType } from "../types";
import { cupsDecidingMs, cupsPlay, cupsSettledTo, scoreCupsPlay } from "../attentionPlay/threeCups";
import type { StandardGame } from "./grade.server";
import { speedPoints, standardFinish, standardUnfinished, type StandardScore } from "./shape";
import { CUPS_SPEED_MAX, cupsBonusPoints, cupsUnfinishedCredit } from "./cupsRules";

export interface CupsGrade {
  finished: boolean;
  score: number;
  parts: StandardScore["parts"];
  replay: CupsReplay;
  /** What the server did to the log (picks received, repaired, dropped). */
  inputs: { received: number; clamped: number; dropped: number; first: string | null };
}

/**
 * Grades a pick log; `latestMs` is the last round-clock ms a pick may carry (the round's end, or a receipt) and
 * `sentMsLeft` the time left the answer was sent with (none: the whole round is walked).
 */
export function gradeCupsLog(puzzle: CupsPuzzleData, answer: string, latestMs = cupsTimeLimitMs(puzzle), sentMsLeft = 0): CupsGrade {
  const limit = cupsTimeLimitMs(puzzle);
  const { picks, diag } = decodeCupsLog(answer, latestMs);
  const replay = replayCups(puzzle, picks, cupsSettledTo(puzzle, { limitMs: limit, msRemaining: sentMsLeft, graceMs: TIME_CLAIM_TOLERANCE_MS, latestMs, lastPickMs: picks.at(-1)?.t ?? 0 }));
  const inputs = { received: diag.received, clamped: diag.clamped, dropped: diag.dropped, first: diag.first };
  const play = cupsPlay(puzzle);
  if (play) return { ...scoreCupsPlay(puzzle, play, replay), replay, inputs };
  const errors = replay.wrong + replay.missed;
  const finished = replay.complete && errors <= puzzle.allowedErrors;
  const s: StandardScore = finished
    ? standardFinish({
        speed: speedPoints(CUPS_SPEED_MAX, limit - (replay.endMs ?? limit), limit, cupsFullByMs(puzzle)),
        bonus: cupsBonusPoints(errors),
        measure: "clean",
      })
    : standardUnfinished(cupsUnfinishedCredit(replay.correct, replay.wrong, puzzle.rounds.length));
  return { finished, score: s.score, parts: s.parts, replay, inputs };
}

/**
 * The answer as `gradeAnswer` returns it (Graded, with the standard's parts in `extra`), for the second half's one-line
 * dispatch. `receivedMsRemaining` is the room's received-time claim (grade.ts `latestTapMs`), absent for practice.
 */
export function gradeCupsAnswer(puzzle: unknown, answer: string, receivedMsRemaining?: number): Graded {
  if (!isCupsPuzzle(puzzle)) throw new Error("not a Three Cups puzzle");
  const limit = cupsTimeLimitMs(puzzle);
  const g = gradeCupsLog(puzzle, answer, latestTapMs(limit, receivedMsRemaining));
  const r = g.replay;
  return {
    answer,
    isCorrect: g.finished,
    score: g.score,
    reactionAvgMs: null,
    correctCount: r.correct,
    errors: r.wrong + r.missed,
    extra: {
      parts: g.parts,
      standard: 1,
      cupsRev: puzzle.cupsRev ?? 1,
      ...(puzzle.level ? { level: puzzle.level } : {}),
      rounds: puzzle.rounds.length,
      played: r.rounds.length,
      correct: r.correct,
      wrong: r.wrong,
      missed: r.missed,
      stray: r.stray,
      /** Each round settled: the cups, the pick (null: missed), the right slot and the pick's time after the cups stopped. */
      picks: r.rounds.map((x, i) => ({ cups: puzzle.rounds[i]!.cups, pick: x.pick, answer: x.answer, ms: x.pickMs === null ? null : x.pickMs - x.openMs })),
      inputs: g.inputs,
    },
    storedMs: g.finished && r.endMs !== null ? Math.max(0, limit - r.endMs) : 0,
  };
}

/** The pick-by-pick facts the reveal reads (each round: the cups, the pick, the right slot, the pick's time after the cups stopped). */
function cupsFacts(puzzle: CupsPuzzleData, g: CupsGrade): Record<string, unknown> {
  const r = g.replay;
  return {
    cupsRev: puzzle.cupsRev ?? 1,
    ...(puzzle.level ? { level: puzzle.level } : {}),
    rounds: puzzle.rounds.length,
    played: r.rounds.length,
    correct: r.correct,
    wrong: r.wrong,
    missed: r.missed,
    stray: r.stray,
    ...(cupsPlay(puzzle) ? { decidingMs: cupsDecidingMs(r) } : {}),
    picks: r.rounds.map((x, i) => ({ cups: puzzle.rounds[i]!.cups, pick: x.pick, answer: x.answer, ms: x.pickMs === null ? null : x.pickMs - x.openMs })),
    inputs: g.inputs,
  };
}

/**
 * Three Cups on the scoring standard (born on it, cupsRev 1): imported by name from games.server.ts. The score is
 * exactly `gradeCupsLog`'s, on the standard's receipt cut (`latestMs`).
 */
export const CUPS_STANDARD_GAMES: Partial<Record<PuzzleType, StandardGame>> = {
  cups: {
    grade: (input) => {
      if (!isCupsPuzzle(input.puzzle)) return { finished: false, credit: 0 };
      const puzzle = input.puzzle;
      const g = gradeCupsLog(puzzle, input.answer, input.latestMs, input.sentMsLeft);
      const facts = cupsFacts(puzzle, g);
      if (g.finished && g.parts.kind === "finish") return { finished: true, speed: g.parts.speed ?? 0, bonus: g.parts.efficiency ?? 0, measure: g.parts.measure ?? "clean", facts };
      return { finished: false, credit: g.score, facts };
    },
  },
};
