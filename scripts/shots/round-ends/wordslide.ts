/** Slider: real swipes. The ends play the fixed example (its line of slides is known); the looks a real deal at the level. */
import { isWord } from "../../../src/lib/duel/dictionary.server";
import { wordSlideLine } from "../word-answers";
import type { DriverCtx } from "../driver";
import { held } from "./cssClock";
import type { Recipes } from "./recipe";

const CELLS = '[data-word-scene="wordslide"] [data-cell]';
type Slide = readonly [axis: "r" | "c", index: number, dir: 1 | -1];

async function swipe({ page, wait }: DriverCtx, n: number, [axis, index, dir]: Slide) {
  const cell = axis === "r" ? index * n + 1 : n + index;
  const b = (await page.locator(CELLS).nth(cell).boundingBox())!;
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + (axis === "r" ? 44 * dir : 0), y + (axis === "c" ? 44 * dir : 0), { steps: 3 });
  await page.mouse.up();
  await wait(260);
}
const read = ({ page }: DriverCtx) => page.locator(CELLS).allInnerTexts().then((t) => t.map((l) => l.trim()));
const slid = (g: string[], n: number, [axis, i, dir]: Slide) => {
  const at = (k: number) => (axis === "r" ? i * n + k : k * n + i);
  const out = [...g];
  for (let k = 0; k < n; k++) out[at((k + dir + n) % n)] = g[at(k)]!;
  return out;
};

/** The shortest slides (up to `deep`) that make some row a word, then that row's padlock; a few slides where none is near. */
async function oneWord(ctx: DriverCtx, deep: number) {
  const start = await read(ctx);
  const n = Math.sqrt(start.length);
  const moves: Slide[] = Array.from({ length: n }, (_, i) => i).flatMap((i) => (["r", "c"] as const).flatMap((a) => ([1, -1] as const).map((d) => [a, i, d] as const)));
  const wordRow = (g: string[]) => Array.from({ length: n }, (_, r) => r).findIndex((r) => isWord(g.slice(r * n, r * n + n).join("")));
  let layer: { g: string[]; path: Slide[] }[] = [{ g: start, path: [] }];
  let hit = null as (typeof layer)[number] | null;
  for (let d = 0; d <= deep && !hit; d++) {
    hit = layer.find((s) => wordRow(s.g) >= 0) ?? null;
    if (!hit && d < deep) layer = layer.flatMap((s) => moves.map((m) => ({ g: slid(s.g, n, m), path: [...s.path, m] })));
  }
  for (const m of hit?.path ?? ([["r", 1, 1], ["c", 0, 1], ["r", 3, -1]] as const)) await swipe(ctx, n, m);
  if (!hit) return;
  await ctx.wait(700);
  await ctx.page.locator(`[data-slide-lock="${wordRow(hit.g)}"]`).click();
}

export default {
  easy: { level: "easy", play: (ctx) => oneWord(ctx, 3) },
  expert: { level: "expert", play: (ctx) => oneWord(ctx, 2) },
  win: {
    seed: (p) => ({ slideTokens: wordSlideLine(p).slice(0, -1) }),
    play: held(async (ctx) => {
      const [, axis, index, dir] = /^([rc])(\d)([+-])$/.exec(wordSlideLine(ctx.puzzle).at(-1)!)!;
      await swipe(ctx, 5, [axis as "r" | "c", Number(index), dir === "+" ? 1 : -1]);
    }),
  },
  // Two slides short of the end: some rows are words, some are not, and the clock runs out.
  "loss-clock": { seed: (p) => ({ slideTokens: wordSlideLine(p).slice(0, -2) }), play: held() },
} satisfies Recipes;
