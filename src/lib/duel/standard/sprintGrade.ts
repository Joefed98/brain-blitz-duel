/**
 * Hundred Metres' grade from an input log (Dec 2026, sprintRev 1), shared: grade.ts's case, the standard's game
 * (sprint.server.ts) and the checks all call this one function, so every path scores a log alike.
 *
 *  - The phone sends only its inputs ("run1:L1234,R1390,J2001"); the time, distance, stumbles and hurdles are the
 *    replay's (`replaySprint`).
 *  - Finish (the line crossed inside the clock): 150 + speed (the race time on the stored race's line) + bonus (a share
 *    of SPRINT_HURDLES_MAX for each hurdle cleared, and SPRINT_CLEAN_MAX less SPRINT_CLEAN_PER_SLIP a stumble or
 *    mistimed jump). The dip counts only through the race time (replaySprint takes its saving off raceMs).
 *  - Otherwise up to SPRINT_UNFINISHED_MAX by the distance run in rhythm (replaySprint's rhythmMm).
 *  - sprintRev 2: the clean points are docked for stumbles and mistimed dips (sprintSlips), and the unfinished credit
 *    counts the distance run.
 */
import {
  decodeSprintLog,
  replaySprint,
  sprintAgreed,
  sprintStride,
  sprintLegs,
  sprintSlips,
  sprintTimeLimitMs,
  type SprintPuzzleData,
  type SprintReplay,
} from "../sprint";
import { standardFinish, standardUnfinished, type StandardScore } from "./shape";
import { fullOnlyWhenEarned } from "../speedGameplay";
import {
  SPRINT_SPEED_MAX,
  sprintBonusPoints,
  sprintSpeedPoints,
  strideSpeedPoints,
  sprintUnfinishedCredit,
} from "./sprintRules";

export interface SprintGrade {
  finished: boolean;
  score: number;
  parts: StandardScore["parts"];
  /** The finish's speed and bonus before rounding, or the unfinished credit (the standard's own inputs). */
  speed: number;
  bonus: number;
  credit: number;
  replay: SprintReplay;
  /** What the server did to the log (inputs received, repaired, dropped). */
  inputs: { received: number; clamped: number; dropped: number; first: string | null };
}

/** Grades an input log; `latestMs` is the last round-clock ms an input may carry (the round's end, or a receipt). */
export function gradeSprintLog(
  puzzle: SprintPuzzleData,
  answer: string,
  latestMs = sprintTimeLimitMs(puzzle),
): SprintGrade {
  const { inputs, diag } = decodeSprintLog(answer, latestMs);
  const replay = replaySprint(puzzle, inputs);
  const finished = replay.raceMs !== null;
  const speedLine = sprintStride(puzzle) ? strideSpeedPoints : sprintSpeedPoints;
  const raw = finished ? speedLine(replay.raceMs!, puzzle.speedFullMs, puzzle.speedZeroMs) : 0;
  // sprintRev 2: all of the speed only for a time that earned it (never rounded up to 200).
  const speed = sprintAgreed(puzzle) ? fullOnlyWhenEarned(raw, SPRINT_SPEED_MAX) : raw;
  const bonus = finished
    ? sprintBonusPoints(replay.cleared, puzzle.hurdles.length, sprintSlips(puzzle, replay))
    : 0;
  const credit = finished
    ? 0
    : sprintUnfinishedCredit(sprintAgreed(puzzle) ? replay.distanceMm : replay.rhythmMm);
  const s: StandardScore = finished
    ? standardFinish({ speed, bonus, measure: "clean" })
    : standardUnfinished(credit);
  return {
    finished,
    score: s.score,
    parts: s.parts,
    speed,
    bonus,
    credit,
    replay,
    inputs: {
      received: diag.received,
      clamped: diag.clamped,
      dropped: diag.dropped,
      first: diag.first,
    },
  };
}

/** The facts the breakdown stores (the reveal, the summaries and the checks read them). */
export function sprintFacts(puzzle: SprintPuzzleData, g: SprintGrade): Record<string, unknown> {
  const r = g.replay;
  return {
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
    // Display only (the reveal's picture and 10 m bars; no stamp): the rhythm trail, where each slip came, each 10 m's run.
    trail: r.trail,
    slipsMm: r.slipsMm,
    ...(r.takeoffs ? { takeoffs: r.takeoffs } : {}),
    legs: sprintLegs(puzzle, r),
    inputs: g.inputs,
  };
}
