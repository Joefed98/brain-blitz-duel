/**
 * Nucleus: a real deal at a level (the fixed example is an older stamp), its words found here and tapped on the discs.
 * No recipe gets stuck: draining sampled rings shortest word first never left one below its target with nothing to make.
 */
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";
import { isWord, wordsFrom } from "../../../src/lib/duel/dictionary.server";

/** Taps words out, best first by `order`, until the target is met, `most` words are in, or no word can be paid for. */
export async function play({ page, wait }: DriverCtx, order: (a: string, b: string) => number, most = 60) {
  const discs = page.locator('[data-look="nucleus"] [data-wordsmith-tile]');
  const read = () =>
    discs.evaluateAll((all) =>
      all.map((el) => {
        const label = el.getAttribute("aria-label")!;
        return { index: Number(el.getAttribute("data-wordsmith-tile")), letter: /(?:letter|Letter) (\w)/.exec(label)![1]!, left: /centre/i.test(label) ? 99 : Number(/(\d) charges? left/.exec(label)?.[1] ?? 0) };
      }),
    );
  const dealt = await read();
  const centre = dealt.find((t) => t.left === 99)!.letter;
  const words = [...new Set(wordsFrom(dealt.map((t) => t.letter).join(""), 4, true).map((w) => w.toUpperCase()))].filter((w) => w.includes(centre) && w.length < 9 && isWord(w)).sort(order);
  let played = 0;
  for (const word of words) {
    if (played >= most || (await page.locator('[data-look="nucleus"] [data-fin]').count()) || (await page.getByRole("button", { name: "Bank", exact: true }).count())) return;
    const tiles = await read();
    const used: number[] = [];
    for (const ch of word) {
      const t = tiles.filter((x) => x.letter === ch && x.left > 0 && !used.includes(x.index)).sort((a, b) => b.left - a.left)[0];
      if (t) used.push(t.index);
    }
    if (used.length < word.length) continue;
    for (const i of used) await page.locator(`[data-wordsmith-tile="${i}"]`).first().click();
    await page.getByRole("button", { name: "Enter", exact: true }).click();
    played += 1;
    await wait(450);
    if (await page.locator('[data-look="nucleus"] [data-fin]').count()) return;
    const clear = page.getByRole("button", { name: "Clear", exact: true });
    if (await clear.isEnabled().catch(() => false)) await clear.click();
  }
}
const long = (a: string, b: string) => b.length - a.length;

export default {
  easy: { level: "easy", play: (ctx) => play(ctx, long, 2) },
  expert: { level: "expert", play: (ctx) => play(ctx, long, 2) },
  win: { level: "easy", play: (ctx) => play(ctx, long) },
  "loss-clock": { level: "easy", play: (ctx) => play(ctx, long, 2) },
} satisfies Recipes;
