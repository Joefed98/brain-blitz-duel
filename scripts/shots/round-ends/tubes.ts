import { vialRulesOf } from "../../../src/lib/duel/agreed/potions";
import { vialPour, vialPourAmount, type VialBoard } from "../../../src/lib/duel/agreed/vials";
import { tubesPourLimit } from "../../../src/lib/duel/moveLimits";
import { decodeTubeMoves, tubesCapacity, tubesSolved, type TubeMove } from "../../../src/lib/duel/tubes";
import type { TubesPuzzleData } from "../../../src/lib/duel/types";
import type { Recipes } from "./recipe";

const flask = (n: number) => `[data-tubes-slot]:has([data-flask="${n}"])`;
type Deal = { solution: string };

/** Legal pours that don't sort the rack, up to the deal's limit: the board out of pours. */
function spent(puzzle: TubesPuzzleData): TubeMove[] {
  const rules = vialRulesOf(puzzle)!;
  const limit = tubesPourLimit(puzzle)!;
  const capacity = tubesCapacity(puzzle.tubes);
  const walk = (board: VialBoard, moves: TubeMove[]): TubeMove[] | null => {
    if (moves.length === limit) return moves;
    for (let from = 0; from < board.tubes.length; from++)
      for (let to = board.tubes.length - 1; to >= 0; to--) {
        if (vialPourAmount(rules, board, from, to, capacity) <= 0) continue;
        const next = vialPour(rules, board, { from, to }, capacity);
        if (tubesSolved(next.tubes, capacity)) continue;
        const found = walk(next, [...moves, { from, to }]);
        if (found) return found;
      }
    return null;
  };
  return walk({ tubes: puzzle.tubes, uses: rules.vial.uses }, []) ?? [];
}

export default {
  // The intro example's own shortest route, all but its last pour already made; the last is tapped.
  win: {
    seed: (puzzle) => ({ tubeMoves: decodeTubeMoves((puzzle as unknown as Deal).solution)!.slice(0, -1) }),
    play: async ({ page, puzzle }) => {
      const last = decodeTubeMoves((puzzle as unknown as Deal).solution)!.at(-1)!;
      await page.locator(flask(last.from)).click();
      await page.locator(flask(last.to)).click();
    },
  },
  // Out of pours on a real Easy deal; the round then runs to its clock (Undo stays open).
  "loss-pours": {
    level: "easy",
    seed: (puzzle) => ({ tubeMoves: spent(puzzle as unknown as TubesPuzzleData) }),
  },
} satisfies Recipes;
