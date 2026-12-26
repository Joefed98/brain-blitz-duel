/** Crowns' deal and grade on queensRev 2 (agreed/queens.ts), server only. */
import type { Graded } from "../grade";
import { QUEENS_LEVEL_RULES, queensProgress, queensSolved, type QueensLevel, type QueensPuzzleData } from "../queens";
import { generateQueens, queensForcedStarts } from "../queens.server";
import { saltSeed } from "../seededRng";
import { cleanPoints, speedPoints } from "../standard/shape";
import { agreedFinish, agreedUnfinished, type AgreedRun } from "./shell.server";
import { QUEENS_AGREED, QUEENS_REV_AGREED, queensConflictPlacements } from "./queens";

/** The most seeds Hard draws for a board with few forced starts before keeping the fewest it met. */
const HARD_DRAWS = 24;

export function dealQueensAgreed(seed: number, level: QueensLevel = "normal"): QueensPuzzleData {
  let best = generateQueens(seed, level);
  if (level === "hard") {
    let forced = queensForcedStarts(best.size, best.perLine, best.regions);
    for (let i = 1; i < HARD_DRAWS && forced > QUEENS_AGREED.hardForcedStarts; i++) {
      const next = generateQueens(saltSeed(seed, `queens:hard:${i}`), level);
      const f = queensForcedStarts(next.size, next.perLine, next.regions);
      if (f < forced) [best, forced] = [next, f];
    }
  }
  return { ...best, queensRev: QUEENS_REV_AGREED };
}

export function gradeQueensAgreed(run: AgreedRun<QueensPuzzleData>): Graded {
  const { puzzle, body, drafts } = run;
  const g = queensProgress(puzzle, body);
  const counts = { correctCount: g.right, errors: g.wrong };
  const conflicts = drafts ? queensConflictPlacements(puzzle, drafts) : null;
  if (queensSolved(puzzle, body)) {
    const fullBy = (puzzle.levelFullByS ?? QUEENS_LEVEL_RULES.normal.fullByS) * 1000;
    return agreedFinish(run, {
      speed: speedPoints(QUEENS_AGREED.speed, run.msLeft, run.limitMs, fullBy),
      // Without the round's drafts the history is unknown: no clean bonus, as on queensRev 1.
      bonus: conflicts === null ? 0 : cleanPoints(QUEENS_AGREED.clean, QUEENS_AGREED.perConflict, conflicts),
      measure: "clean",
      ...counts,
      facts: { mistakes: conflicts, right: g.right, wrong: g.wrong, total: g.total },
    });
  }
  const share = g.total > 0 ? Math.max(0, g.right - g.wrong) / g.total : 0;
  return agreedUnfinished(run, { credit: QUEENS_AGREED.unfinished * share, ...counts, facts: { mistakes: conflicts, right: g.right, wrong: g.wrong, total: g.total } });
}
