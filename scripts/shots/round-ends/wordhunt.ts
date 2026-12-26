/** Forage: real words tapped out on the grid and submitted, against the server's own word check. */
import { solveBoard } from "../../../src/lib/duel/wordHunt.server";
import type { DriverCtx } from "../driver";
import { held } from "./cssClock";
import type { Recipes } from "./recipe";

const SCENE = '[data-word-scene="wordhunt"]';
async function forage(ctx: DriverCtx, most: number, hand: boolean) {
  const { page, wait } = ctx;
  const cells = page.locator(`${SCENE} [data-cell]`);
  const grid = (await cells.allInnerTexts()).map((t) => t.trim().charAt(0));
  const lit = new Set<number>();
  // Each next word is the one that lights the most new tiles.
  const words = solveBoard(grid, null, 4).filter((w) => w.word.length <= 8);
  const next = () => words.sort((a, b) => b.path.filter((c) => !lit.has(c)).length - a.path.filter((c) => !lit.has(c)).length || b.points - a.points).shift();
  const over = () => page.locator(`${SCENE}[data-end]`).count();
  for (let k = 0; k < most; k++) {
    const word = next();
    if (!word || (await over())) return;
    for (const cell of word.path) await cells.nth(cell).click();
    await page.locator("[data-fg-submit]").click();
    word.path.forEach((c) => lit.add(c));
    await wait(420);
  }
  const held = hand ? next() : null;
  if (held) for (const cell of held.path.slice(0, 5)) await cells.nth(cell).click();
}

export default {
  easy: { level: "easy", play: (ctx) => forage(ctx, 3, true) },
  expert: { level: "expert", play: (ctx) => forage(ctx, 3, true) },
  win: { play: held((ctx) => forage(ctx, 40, false)) },
  "loss-clock": { play: held((ctx) => forage(ctx, 2, true)) },
} satisfies Recipes;
