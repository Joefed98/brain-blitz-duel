/**
 * The Pattern games' agreed gameplay (22 Dec 2026, patternDec22.ts), server only: the last deal step of the games that
 * re-deal a finished puzzle (the others decide the stamp in their own generator). One line a game.
 */
import type { GenerateContext } from "./generate.server";
import { dealBlockJoins } from "./blockJoins.server";
import { dealFlowLanes } from "./flowLevels.server";
import { dealIceSlideSave } from "./iceSlideLevels.server";
import { dealLaserGlass } from "./laserLevels.server";
import { prePatternDec22Pinned } from "./patternDec22";
import { dealPipesValve } from "./pipesValve.server";
import { dealPushPlates } from "./pushPlates.server";
import { dealTopsySwitch } from "./topsySwitch.server";
import type { PuzzleData } from "./types";
import { dealUnblockJoint } from "./unblock.server";

export function dealPatternDec22(puzzle: PuzzleData, context: GenerateContext): PuzzleData {
  if (prePatternDec22Pinned()) return puzzle;
  const level = context?.level;
  const seed = context?.bankSeed;
  if (puzzle.type === "unblock" && puzzle.unblockRev === 5) return dealUnblockJoint(puzzle, level, seed);
  if (puzzle.type === "flow" && puzzle.flowRev === 4) return dealFlowLanes(puzzle, level, seed);
  if (puzzle.type === "laser" && puzzle.laserRev === 4) return dealLaserGlass(puzzle, level, seed);
  if (puzzle.type === "blockparty" && puzzle.blockRev === 4) return dealBlockJoins(puzzle, level, seed);
  if (puzzle.type === "pipes" && puzzle.pipesRev === 5) return dealPipesValve(puzzle, level, seed);
  if (puzzle.type === "push" && puzzle.pushRev === 4) return dealPushPlates(puzzle, level, seed);
  if (puzzle.type === "iceslide" && puzzle.slideRev === 5) return dealIceSlideSave(puzzle, level, seed);
  if (puzzle.type === "gravity" && (puzzle.gravityRev === 8 || puzzle.gravityRev === 9)) return dealTopsySwitch(puzzle, level, seed);
  return puzzle;
}
