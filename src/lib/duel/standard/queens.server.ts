/**
 * Queens on the puzzle scoring standard (working name; 11 Dec 2026), server only. Born on the standard at `queensRev` 1,
 * on the grid puzzles' row (gridRules.ts, docs/scoring-standard.md "New grid puzzles born on the standard"): a finish is
 * 150 + up to 40 for speed (full by the level's `levelFullByS`) + a clean bonus of 10, 2.5 less for each distinct wrong
 * queen the board ever held (read from the draft timeline; no timeline, no clean bonus). Unfinished is up to 120 by
 * (queens on the solution − queens off it) ÷ the solution's queens, never below 0, plus up to 10 for how early.
 *
 * The grade is the shared grid grader's exactly: the same `gridNetPlaced`, GRID_SHARE_POINTS, GRID_EARLY_POINTS,
 * speedPoints, cleanPoints and the same distinct-wrong-items history. `QUEENS_GRID_GAME` and `QUEENS_GRID_RULE` are the
 * two entries the second half adds to grid.server.ts's `GAMES` and gridRules.ts's `GRID_STANDARD` (with "queens" in
 * GridStandardType), after which `queensStandardGame` here is replaced by `gridGame("queens")`. Until Queens is a
 * PuzzleType, `gradeQueens` runs the standard's own pipeline (grade.server.ts gradeStandard) for it, step for step.
 */
import type { Graded } from "../grade";
import { queensProgress, queensSolved, queensWrongKeys, type QueensPuzzleData } from "../queens";
import { STANDARD_UNFINISHED_CAP, cleanPoints, earlyPoints, speedPoints, standardFinish, standardUnfinished, type StandardScore } from "./shape";
import { decodeTimeline, partTimes, splitTimeline, type TimedDraft } from "./timeline";
import { GRID_EARLY_POINTS, GRID_SHARE_POINTS, gridNetPlaced, type GridStandardRule } from "./gridRules";

/** The grid row Queens joins (its "full by" comes from each deal's `levelFullByS`; this one is Normal's). */
export const QUEENS_GRID_RULE: GridStandardRule = { speed: 40, fullByS: 40, bonus: 10, per: 2.5, word: "clean board" };

/** Queens' entry for grid.server.ts's GAMES: progress and the wrong items' keys. */
export const QUEENS_GRID_GAME = {
  progress: (p: QueensPuzzleData, a: string) => queensProgress(p, a),
  wrongKeys: (p: QueensPuzzleData, a: string) => queensWrongKeys(p, a),
};

/** Network allowance between a player's tap and the server receiving it (grade.ts TIME_CLAIM_TOLERANCE_MS). */
const TIME_CLAIM_TOLERANCE_MS = 1_500;

function latestTapMs(timeLimitMs: number, receivedMsRemaining?: number): number {
  if (receivedMsRemaining === undefined || !Number.isFinite(receivedMsRemaining)) return timeLimitMs;
  return Math.min(timeLimitMs, Math.round(timeLimitMs - receivedMsRemaining) + TIME_CLAIM_TOLERANCE_MS);
}

/** Distinct wrong queens across every draft of the timeline (null without one: history unknown). */
function everWrong(puzzle: QueensPuzzleData, drafts: readonly TimedDraft[] | null): number | null {
  if (!drafts) return null;
  const seen = new Set<string>();
  for (const d of drafts) for (const k of queensWrongKeys(puzzle, d.draft)) seen.add(k);
  return seen.size;
}

export interface QueensGrade extends Graded {
  extra: Record<string, unknown>;
}

/**
 * The full standard grade of a Queens answer (the timeline may ride on it, as the stage wrapper sends it). `msLeft` is
 * the trusted time left (the room's or practice's receipt rule, applied by the caller); `receivedMsRemaining` the
 * server's own receipt figure, which bounds the timeline's times.
 */
export function gradeQueens(args: {
  puzzle: QueensPuzzleData;
  answer: string;
  msLeft: number;
  receivedMsRemaining?: number;
}): QueensGrade {
  const { puzzle } = args;
  const { body, timeline } = splitTimeline(String(args.answer ?? ""));
  const limitMs = puzzle.timeLimitMs;
  const msLeft = Math.max(0, Math.min(limitMs, Number.isFinite(args.msLeft) ? args.msLeft : 0));
  const latestMs = latestTapMs(limitMs, args.receivedMsRemaining);
  const drafts = decodeTimeline(timeline, body, latestMs);
  const solved = queensSolved(puzzle, body);
  const g = queensProgress(puzzle, body);
  let s: StandardScore;
  let facts: Record<string, unknown>;
  if (solved) {
    const mistakes = everWrong(puzzle, drafts);
    const speed = speedPoints(QUEENS_GRID_RULE.speed, msLeft, limitMs, (puzzle.levelFullByS ?? QUEENS_GRID_RULE.fullByS) * 1000);
    const bonus = mistakes === null ? 0 : cleanPoints(QUEENS_GRID_RULE.bonus, QUEENS_GRID_RULE.per, mistakes);
    s = standardFinish({ speed, bonus, measure: "clean" });
    facts = { mistakes };
  } else if (!(g.total > 0)) {
    s = standardUnfinished(0);
    facts = { right: g.right, wrong: g.wrong };
  } else {
    const net = gridNetPlaced(g.right, g.wrong);
    const count = Math.min(g.total, net);
    let early = 0;
    if (drafts && count > 0) {
      const counts = drafts.map((d) => {
        const p = queensProgress(puzzle, d.draft);
        return { t: d.t, parts: gridNetPlaced(p.right, p.wrong) };
      });
      early = earlyPoints(GRID_EARLY_POINTS / g.total, partTimes(counts, count), limitMs);
    }
    const credit = (GRID_SHARE_POINTS * net) / g.total + early;
    s = standardUnfinished(Math.min(STANDARD_UNFINISHED_CAP, credit));
    facts = { right: g.right, wrong: g.wrong, total: g.total };
  }
  return {
    answer: body,
    isCorrect: solved,
    score: s.score,
    reactionAvgMs: null,
    correctCount: g.right,
    errors: g.wrong,
    storedMs: solved ? msLeft : 0,
    extra: { ...facts, parts: s.parts, standard: 1, ...(drafts ? { timeline: drafts.length } : {}) },
  };
}
