/**
 * Screenshot driver for The Reactor (reactorRev 1). Mid-play: the keys held the way a player starts (Rods, then Rods and
 * Coolant, through the keyboard's A S D keys, which the stage maps to the same holds as the pads). The "full" reveal swaps
 * in the witness's run on the puzzle's own seed and level (a 200 through the server replay).
 */
import type { Driver } from "../driver";
import { rcWitnessRun } from "../../../src/lib/arcade/reactor";
import { levelOfPuzzle } from "../../../src/lib/levels/levels";
import { reactorRaw } from "../../arcade-standard/reactor";

export const reactorDriver: Driver = {
  board: "[data-game-arena='canvas'] canvas",
  partial: async (ctx) => {
    await ctx.wait(3800);
    await ctx.page.keyboard.down("a");
    await ctx.wait(900);
    await ctx.page.keyboard.down("s");
    await ctx.wait(1200);
  },
  answer: (puzzle) => {
    const seed = puzzle.seed as number;
    const level = levelOfPuzzle(puzzle) ?? "normal";
    return reactorRaw(seed, level, rcWitnessRun(seed, level).events);
  },
};
