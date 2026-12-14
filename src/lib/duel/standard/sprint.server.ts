/**
 * Hundred Metres' grade (Dec 2026, sprintRev 1), server only: the input log walked against the stored race, then the
 * scoring standard's shape (shape.ts). Standalone for now: Hundred Metres is not registered, so generate.server.ts's
 * gradeAnswer does not reach it; the second half adds one line there (`if (isSprintPuzzle(puzzle)) return
 * gradeSprintAnswer(...)`).
 *
 *  - The phone sends only its inputs ("run1:L1234,R1390,J2001"); the time, distance, stumbles and hurdles are the
 *    server's (`replaySprint`).
 *  - Finish (the line crossed inside the clock): 150 + speed (the race time on the stored race's line) + bonus (a share
 *    of SPRINT_HURDLES_MAX for each hurdle cleared, and SPRINT_CLEAN_MAX less SPRINT_CLEAN_PER_SLIP a stumble or
 *    mistimed jump).
 *    The dip at the line counts only through the race time (replaySprint takes its saving off raceMs): no part of its own.
 *  - Otherwise up to SPRINT_UNFINISHED_MAX by the distance run in rhythm (replaySprint's rhythmMm).
 */
import { latestTapMs, type Graded } from "../grade";
import { decodeSprintLog, isSprintPuzzle, replaySprint, sprintTimeLimitMs, type SprintPuzzleData, type SprintReplay } from "../sprint";
import { standardFinish, standardUnfinished, type StandardScore } from "./shape";
import { sprintBonusPoints, sprintSpeedPoints, sprintUnfinishedCredit } from "./sprintRules";

export interface SprintGrade {
  finished: boolean;
  score: number;
  parts: StandardScore["parts"];
  replay: SprintReplay;
  /** What the server did to the log (inputs received, repaired, dropped). */
  inputs: { received: number; clamped: number; dropped: number; first: string | null };
}

/** Grades an input log; `latestMs` is the last round-clock ms an input may carry (the round's end, or a receipt). */
export function gradeSprintLog(puzzle: SprintPuzzleData, answer: string, latestMs = sprintTimeLimitMs(puzzle)): SprintGrade {
  const { inputs, diag } = decodeSprintLog(answer, latestMs);
  const replay = replaySprint(puzzle, inputs);
  const finished = replay.raceMs !== null;
  const s: StandardScore = finished
    ? standardFinish({
        speed: sprintSpeedPoints(replay.raceMs!, puzzle.speedFullMs, puzzle.speedZeroMs),
        bonus: sprintBonusPoints(replay.cleared, puzzle.hurdles.length, replay.stumbles + replay.mistimed),
        measure: "clean",
      })
    : standardUnfinished(sprintUnfinishedCredit(replay.rhythmMm));
  return { finished, score: s.score, parts: s.parts, replay, inputs: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped, first: diag.first } };
}

/**
 * The answer as `gradeAnswer` returns it (Graded, with the standard's parts in `extra`), for the second half's one-line
 * dispatch. `receivedMsRemaining` is the room's received-time claim (grade.ts `latestTapMs`), absent for practice.
 */
export function gradeSprintAnswer(puzzle: unknown, answer: string, receivedMsRemaining?: number): Graded {
  if (!isSprintPuzzle(puzzle)) throw new Error("not a Hundred Metres puzzle");
  const limit = sprintTimeLimitMs(puzzle);
  const g = gradeSprintLog(puzzle, answer, latestTapMs(limit, receivedMsRemaining));
  const r = g.replay;
  return {
    answer,
    isCorrect: g.finished,
    score: g.score,
    reactionAvgMs: null,
    correctCount: r.cleared,
    errors: r.stumbles + r.mistimed,
    extra: {
      parts: g.parts,
      standard: 1,
      sprintRev: puzzle.sprintRev ?? 1,
      ...(puzzle.level ? { level: puzzle.level } : {}),
      raceMs: r.raceMs,
      distanceMm: r.distanceMm,
      rhythmMm: r.rhythmMm,
      stumbles: r.stumbles,
      mistimed: r.mistimed,
      knocks: r.knocks,
      dipSavedMs: r.dip ? r.dip.savedMs : null,
      dipAtMm: r.dip ? r.dip.atMm : null,
      badDips: r.badDips,
      cleared: r.cleared,
      hurdles: r.hurdles,
      splits: r.splits,
      topSpeed: r.topSpeed,
      steps: r.steps,
      early: r.early,
      inputs: g.inputs,
    },
    storedMs: r.raceMs !== null ? Math.max(0, limit - (puzzle.goMs + r.raceMs)) : 0,
  };
}
