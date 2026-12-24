import type { Recipes } from "./recipe";

type Deal = { solution: number[]; size: number; height?: number };
const tents = (puzzle: unknown) => (puzzle as Deal).solution;

export default {
  // The intro example with every tent but the last already up; the last is tapped.
  win: {
    seed: (puzzle) => {
      const { size, height } = puzzle as unknown as Deal;
      const marks = new Array<number>(size * (height ?? size)).fill(0);
      for (const cell of tents(puzzle).slice(0, -1)) marks[cell] = 1;
      return { tentsMarks: marks, tentsMoves: tents(puzzle).length - 1 };
    },
    play: async ({ page, puzzle }) => {
      await page.locator(`[data-tent-cell="${tents(puzzle).at(-1)}"]`).click();
    },
  },
} satisfies Recipes;
