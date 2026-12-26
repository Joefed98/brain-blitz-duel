/**
 * Turntable's gear-train deal (ringsRev 5, comebacks build 2, 18 Dec 2026; ringsGear.ts). Server only.
 *
 * A DEAL_LAYERS step (generate.server.ts): a Turntable puzzle on today's stamp (ringsRev 4) is replaced by a gear train
 * at the deal's level, its start seeded from the room's randomness and kept only when the exact search gives the level's
 * par. A check that pins an older era (`ringsPreGears`, or any pin that keeps ringsRev below 4) gets the rings as before.
 */
import { dealPinned } from "./dealEra";
import { RINGS_REV_PARTIAL } from "./partialCredit";
import { prePatternDec22Pinned } from "./patternDec22";
import { random } from "./random";
import { gearDeal, gearLevelOf, gearSolution, gearTrain, RINGS_REV_GEARS, RINGS_REV_TURNS } from "./ringsGear";
import type { PuzzleData } from "./types";

/** A solution turn as a number: ring × 2, + 1 for right. */
export const gearTapOf = (ring: number, dir: 1 | -1): number => ring * 2 + (dir > 0 ? 1 : 0);

export function dealRingsGears(puzzle: PuzzleData, context: { level?: string | undefined }): PuzzleData {
  if (puzzle.type !== "rings" || dealPinned("ringsPreGears") || puzzle.ringsRev !== RINGS_REV_PARTIAL) return puzzle;
  const level = gearLevelOf(context.level);
  for (;;) {
    const deal = gearDeal(level, random);
    if (!deal) continue;
    const solution = gearSolution(gearTrain(level), deal.start) ?? [];
    return {
      ...puzzle,
      pattern: 0,
      segments: [],
      ringsRev: prePatternDec22Pinned() ? RINGS_REV_GEARS : RINGS_REV_TURNS,
      start: deal.start,
      par: deal.par,
      minMoves: deal.par,
      solution: solution.map((m) => gearTapOf(m.ring, m.dir)),
    };
  }
}
