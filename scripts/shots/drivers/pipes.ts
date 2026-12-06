import { rotateMask, tileOpenings } from "../../../src/lib/duel/logic";
import { usesPatternNov15 } from "../../../src/lib/duel/patternNov15";
import type { PipeTile } from "../../../src/lib/duel/types";
import type { Driver, FullPuzzle } from "../driver";

/*
 * Pipeline: the server grades the tap log (stage state `pipeTaps`, replayed on the dealt tiles), not the board on
 * screen, so every seed carries the log that turns the deal into the seeded board, each tile by its fewest turns (par):
 * k clockwise taps, or on pipesRev 5 (two-way) one anticlockwise turn ("-cell") for three.
 */

/** Clockwise quarter turns from the dealt tile to its solved side-set (the first that matches, as par counts). */
function turnsToSolve(full: FullPuzzle, cell: number): number {
  const start = tileOpenings(full.tiles[cell] as PipeTile);
  const want = (full.solution[cell] ?? start) & 15;
  for (let t = 0; t < 4; t++) if (rotateMask(start, t) === want) return t;
  return 0;
}

/** The fewest-turn log entries for one tile: a cell for clockwise, -(cell + 1) for anticlockwise (the stage's form). */
function plan(full: FullPuzzle, cell: number): number[] {
  const t = turnsToSolve(full, cell);
  if (t === 3 && usesPatternNov15(full, "pipes")) return [-cell - 1];
  return Array.from({ length: t }, () => cell);
}

/** The last tile, turned by one clockwise tap in the solve: the first whose fewest turns include a clockwise one. */
function lastTile(full: FullPuzzle): number {
  for (let cell = 0; cell < full.tiles.length; cell++) if (plan(full, cell).some((v) => v >= 0)) return cell;
  return 0;
}

export const driver: Driver = {
  board: ".pipes-play-board",
  seedMid: (full) => {
    const solved = (cell: number) => cell % 2 === 0;
    return {
      pipeSides: full.tiles.map((tile: PipeTile, cell: number) => (solved(cell) ? full.solution[cell] : tileOpenings(tile))),
      pipeTaps: full.tiles.flatMap((_: PipeTile, cell: number) => (solved(cell) ? plan(full, cell) : [])),
    };
  },
  seedNearSolved: (full) => {
    const last = lastTile(full);
    const taps = full.tiles.flatMap((_: PipeTile, cell: number) => plan(full, cell));
    // One clockwise tap on the last tile is left for the solve.
    taps.splice(taps.lastIndexOf(last), 1);
    return {
      pipeSides: full.solution.map((sides: number, cell: number) => (cell === last ? rotateMask(sides, -1) : sides)),
      pipeTaps: taps,
    };
  },
  solve: async ({ page, puzzle }) => {
    await page.getByRole("button", { name: `Pipe tile ${lastTile(puzzle) + 1}`, exact: true }).first().click();
  },
};
