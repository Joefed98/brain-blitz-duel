import type { Recipes } from "./recipe";

type Deal = { solution: number[]; givens: number[] };

export default {
  // Every empty square filled in from the example's own answer, a tap on the square and a tap on the key.
  win: {
    play: async ({ page, puzzle }) => {
      const { solution, givens } = puzzle as unknown as Deal;
      for (const [cell, digit] of solution.entries()) {
        if (givens[cell]) continue;
        await page.locator(`[data-killer-cell="${cell}"]`).click();
        await page.locator(".killer-pad .killer-key").nth(digit - 1).click();
      }
    },
  },
} satisfies Recipes;
