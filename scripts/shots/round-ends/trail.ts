import type { Recipes } from "./recipe";

type Deal = { solution: number[] };

export default {
  // The intro example's own path, all but its last square already drawn; the last is tapped.
  win: {
    seed: (puzzle) => ({ trailPath: (puzzle as unknown as Deal).solution.slice(0, -1) }),
    play: async ({ page, puzzle }) => {
      const goal = (puzzle as unknown as Deal).solution.at(-1)!;
      await page.locator(`[data-puzzle-play] [data-trail-cell="${goal}"]`).click({ force: true });
    },
  },
} satisfies Recipes;
