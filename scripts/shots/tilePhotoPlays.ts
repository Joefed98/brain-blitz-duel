/**
 * Plays of the tile photographs' own (tile-photos.ts), for a game whose looks recipe (round-ends/<id>.ts) has no mid-play or
 * stops at a moment that does not show the game at a glance. Real inputs on a real deal, as in recipe.ts.
 */
import type { PuzzleType } from "../../src/lib/duel/types";
import type { Recipe } from "./round-ends/recipe";
import type { PairPuzzleData } from "../../src/lib/duel/types";

export const PHOTO_PLAYS: Partial<Record<PuzzleType, Recipe>> = {
  /** Past the opening look: four pairs found in the rows the tile shows, one card turned, the rest face down. */
  pairmatch: {
    async play({ page, puzzle, wait }) {
      const d = puzzle as PairPuzzleData;
      const at = new Map<string, number[]>();
      d.cards.forEach((c, i) => at.set(`${c.shape}-${c.colour}`, [...(at.get(`${c.shape}-${c.colour}`) ?? []), i]));
      const pairs = [...at.values()].sort((a, b) => Math.max(...a) - Math.max(...b));
      await wait((d.play?.previewMs ?? 0) + 600);
      for (const i of [...pairs.slice(0, 4).flat(), pairs[5]![0]!]) {
        await page.evaluate((n) => document.querySelectorAll("[data-game-stage] [data-pair-card]")[n]!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })), i);
        await wait(260);
      }
    },
  },
};
