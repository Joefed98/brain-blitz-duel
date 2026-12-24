import { decodeTowerMoves } from "../../../src/lib/duel/tower";
import type { Recipes } from "./recipe";

const post = (n: number) => `[data-tower-post="${n}"]`;
type Deal = { solution: string };

export default {
  // The intro example's own shortest route, all but its last move already made; the last is tapped.
  win: {
    seed: (puzzle) => ({ towerMoves: decodeTowerMoves((puzzle as unknown as Deal).solution)!.slice(0, -1) }),
    play: async ({ page, puzzle }) => {
      const last = decodeTowerMoves((puzzle as unknown as Deal).solution)!.at(-1)!;
      await page.locator(post(last.from)).click();
      await page.locator(post(last.to)).click();
    },
  },
} satisfies Recipes;
