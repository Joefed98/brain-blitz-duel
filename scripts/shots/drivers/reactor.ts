/**
 * Screenshot driver for The Reactor (reactorRev 3). Mid-play: the keys held the way a player starts (Rods, then Rods and
 * Coolant, through the keyboard's A S D keys, which the stage maps to the same holds as the pads). The "full" reveal swaps
 * in the two-thumb player's proof of the puzzle's own seed and level (a 200 through the server replay).
 */
import type { Driver } from "../driver";
import { levelOfPuzzle } from "../../../src/lib/levels/levels";
import PROOFS from "../../fixtures/reactor3-proofs.json";
import { provedRun, proofOf } from "../../reactor2-lib";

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
    const pc = PROOFS[level].find((p) => p[0] === seed)?.[1] as number[] | undefined;
    return (pc ? proofOf(seed, level, pc, 3) : provedRun(seed, level, 400, 3)).raw;
  },
};
