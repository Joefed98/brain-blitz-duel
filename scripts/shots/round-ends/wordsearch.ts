/** Lookout: the example's words dragged out for real; the win then reads the message (word gaps set, Check). */
import type { DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";
import { gapsOf } from "../../../src/lib/duel/wordPlay/lookout";

type Placement = { word: string; cells: number[] };
const found = (p: FullPuzzle, n: number) => {
  const words = (p.placements as Placement[]).slice(0, n);
  return { wsSelections: words.map((w) => w.cells), wsFound: words };
};

export async function drag({ page, wait }: DriverCtx, cells: number[]) {
  const all = page.locator('[data-look="lookout"] [data-ws-cell]');
  const at = async (i: number) => (await all.nth(i).boundingBox())!;
  const [a, b] = [await at(cells[0]!), await at(cells.at(-1)!)];
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
  await page.mouse.up();
  await wait(700);
}

export default {
  easy: { seed: (p) => found(p, 3) },
  win: {
    seed: (p) => found(p, (p.placements as Placement[]).length - 1),
    play: async (ctx) => {
      await drag(ctx, (ctx.puzzle.placements as Placement[]).at(-1)!.cells);
      await ctx.page.locator("[data-ws-message]").waitFor();
      for (const gap of gapsOf(ctx.puzzle.messages[0] as string)) await ctx.page.locator(`[data-ws-gap="${gap}"]`).first().click();
      await ctx.wait(300);
      await ctx.page.locator("[data-ws-check]").click();
    },
  },
  "loss-clock": { seed: (p) => found(p, 3), play: (ctx) => drag(ctx, (ctx.puzzle.placements as Placement[])[3]!.cells) },
} satisfies Recipes;
