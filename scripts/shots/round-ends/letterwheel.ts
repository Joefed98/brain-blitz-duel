/** Roundabout: the last words traced on the wheel for real. */
import type { DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";

const filled = (p: FullPuzzle, n: number) => ({ lwFilled: (p.words as string[]).slice(0, n), lwLog: (p.words as string[]).slice(0, n) });

export async function trace({ page, puzzle, wait }: DriverCtx, word: string) {
  const letters = [...(puzzle.letters as string)];
  const used: number[] = [];
  for (const ch of word) used.push(letters.findIndex((l, i) => l === ch && !used.includes(i)));
  const discs = await page.locator("[data-lw-wheel] .letter-shuffle-tile").all();
  for (const [k, i] of used.entries()) {
    const b = (await discs[i]!.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 5 });
    if (!k) await page.mouse.down();
  }
  await page.mouse.up();
  await wait(900);
}

export default {
  easy: { seed: (p) => filled(p, 6) },
  win: { seed: (p) => filled(p, p.words.length - 1), play: (ctx) => trace(ctx, ctx.puzzle.words.at(-1)) },
  "loss-clock": { seed: (p) => filled(p, 8), play: (ctx) => trace(ctx, ctx.puzzle.words[8]) },
} satisfies Recipes;
