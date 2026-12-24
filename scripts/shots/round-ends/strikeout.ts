/** Strikeout: the example's words guessed and solved on its own keypad, against the server's checks. */
import type { DriverCtx } from "../driver";
import { held } from "./cssClock";
import type { Recipes } from "./recipe";

const key = ({ page }: DriverCtx, letter: string) => page.locator(`[data-word-scene="strikeout"] [data-key="${letter}"]`).click();
const row = ({ page }: DriverCtx, w: number) => page.locator(`[data-so-row="${w}"]`);
async function choose(ctx: DriverCtx, w: number) {
  if ((await row(ctx, w).getAttribute("aria-current")) !== "true") await row(ctx, w).click();
  await ctx.wait(80);
}
/** One word solved whole, its hidden letters typed. */
async function solve(ctx: DriverCtx, w: number) {
  const solveKey = ctx.page.getByRole("button", { name: "Solve", exact: true });
  await choose(ctx, w);
  await solveKey.click();
  const word = (ctx.puzzle.words as string[])[w]!;
  for (const [i, ch] of [...(ctx.puzzle.givens as string[])[w]!].entries()) if (ch === "_") await key(ctx, word[i]!);
  await solveKey.click();
}
/** Letters a word does not have, tried until `most` strikes are gone or the round is over. */
async function miss(ctx: DriverCtx, most: number) {
  const { page, wait } = ctx;
  const words = ctx.puzzle.words as string[];
  let n = 0;
  for (let w = 0; w < words.length; w++)
    for (const letter of "ZXQJKVWBYFGH") {
      if (n >= most) return;
      if (words[w]!.includes(letter)) continue;
      await choose(ctx, w);
      await key(ctx, letter);
      n += 1;
      await page.waitForFunction((k) => Number(document.querySelector("[data-scene-count] b, .so-pips b")?.textContent) <= k, 12 - n, { timeout: 8000 }).catch(() => undefined);
      await wait(60);
      if (n === 3) return miss2(ctx, w, letter, n, most);
    }
}
/** The rest of the strikes, spread over the words so no one row carries them all. */
async function miss2(ctx: DriverCtx, from: number, last: string, done: number, most: number) {
  const words = ctx.puzzle.words as string[];
  let n = done;
  for (const letter of "ZXQJKVWBYFGH")
    for (let w = 0; w < words.length; w++) {
      if (n >= most) return;
      if (words[w]!.includes(letter) || (w === from && letter <= last)) continue;
      await choose(ctx, w);
      if (await ctx.page.locator(`[data-key="${letter}"]`).isDisabled()) continue;
      await key(ctx, letter);
      n += 1;
      await ctx.wait(320);
    }
}
/** A real deal: each word's most likely letters, then a consonant picked to share. */
async function open(ctx: DriverCtx) {
  for (const [w, letter] of [[0, "E"], [1, "R"], [2, "T"], [3, "E"], [4, "S"], [2, "B"]] as const) {
    if (!(await row(ctx, w).innerText()).length) continue;
    await choose(ctx, w).catch(() => undefined);
    const k = ctx.page.locator(`[data-key="${letter}"]`);
    if (await k.isDisabled()) continue;
    await k.click();
    await ctx.wait(420);
  }
  await ctx.page.locator("[data-so-share]").click();
  for (const letter of "NLDRCMP") {
    const k = ctx.page.locator(`[data-key="${letter}"]`);
    if (await k.isDisabled()) continue;
    await k.click();
    return;
  }
}

export default {
  easy: { level: "easy", play: open },
  expert: { level: "expert", play: open },
  win: {
    play: held(async (ctx) => {
      await choose(ctx, 0);
      for (let w = 0; w < 5; w++) {
        await solve(ctx, w);
        if (w < 4) await ctx.page.locator(`[data-so-row="${w}"][data-so-row-state="solved"]`).waitFor({ timeout: 8000 });
        await ctx.wait(350);
      }
    }),
  },
  "loss-clock": { play: held(async (ctx) => { await solve(ctx, 0); await ctx.wait(700); await solve(ctx, 1); await ctx.wait(700); await miss(ctx, 3); }) },
  "loss-strikes": { play: held((ctx) => miss(ctx, 12)) },
} satisfies Recipes;
