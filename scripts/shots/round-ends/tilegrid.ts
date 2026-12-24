/** Interlock: tiles picked up and laid for real. The ends use the example's own crossword; the looks a word through a crossing. */
import { isWord, wordsFrom } from "../../../src/lib/duel/dictionary.server";
import type { DriverCtx, FullPuzzle } from "../driver";
import { held } from "./cssClock";
import type { Recipes } from "./recipe";

const SCENE = '[data-word-scene="tilegrid"]';
async function lay({ page, wait }: DriverCtx, letter: string, cell: number) {
  await page.locator(`${SCENE} [data-tg-loose]`, { hasText: new RegExp(`^${letter}$`) }).first().click();
  await page.locator(`${SCENE} [data-tg-cell="${cell}"]`).click({ position: { x: 14, y: 14 } });
  await wait(90);
}
/** The dealt crossword with its last `out` tiles still in the tray. */
function placed(p: FullPuzzle, out: number): { placed: (number | null)[] } {
  const tray = p.tray as string[];
  const taken = new Set<number>();
  const cells = (p.solution as string[]).map((letter) => {
    if (!letter) return null;
    const tile = tray.findIndex((l, k) => l === letter && !taken.has(k));
    taken.add(tile);
    return tile;
  });
  for (let i = cells.length - 1, left = out; i >= 0 && left > 0; i--) if (cells[i] !== null) { cells[i] = null; left -= 1; }
  return { placed: cells };
}
/** A real deal: a word laid across the first crossing and another down through it, then a tile in the hand. */
async function cross(ctx: DriverCtx) {
  const { page, wait } = ctx;
  const size = Math.sqrt(await page.locator(`${SCENE} [data-tg-cell]`).count());
  const tray = (await page.locator(`${SCENE} [data-tg-loose]`).allInnerTexts()).map((t) => t.trim());
  const at = await page.locator(`${SCENE} [data-tg-crossing]`).first().evaluate((el) => Number((el.closest("[data-tg-cell]") ?? el).getAttribute("data-tg-cell") ?? el.getAttribute("data-tg-crossing"))).catch(() => size + 2);
  const [r, c] = [Math.floor(at / size), at % size];
  const spell = (letters: string[]) => [...new Set(wordsFrom(letters.join(""), 4, true).map((w) => w.toUpperCase()))].filter((w) => isWord(w) && w.length <= size);
  const across = spell(tray).filter((w) => w.length === 4)[0];
  if (!across) return;
  const from = Math.min(c, size - 4);
  for (const [i, ch] of [...across].entries()) await lay(ctx, ch, r * size + from + i);
  const left = [...tray];
  for (const ch of across) left.splice(left.indexOf(ch), 1);
  const joint = across[c - from]!;
  const down = spell([...left, joint]).filter((w) => w.includes(joint) && r - w.indexOf(joint) >= 0 && r - w.indexOf(joint) + w.length <= size).sort((a, b) => b.length - a.length)[0];
  if (down) for (const [i, ch] of [...down].entries()) if (i !== down.indexOf(joint)) await lay(ctx, ch, (r - down.indexOf(joint) + i) * size + c);
  await page.locator(`${SCENE} [data-tg-loose]`).first().click().catch(() => undefined);
  await wait(400);
}

export default {
  easy: { level: "easy", play: cross },
  expert: { level: "expert", play: cross },
  win: { seed: (p) => placed(p, 1), play: held(async (ctx) => {
    const cell = (ctx.puzzle.solution as string[]).findLastIndex((l) => l !== "");
    await lay(ctx, (ctx.puzzle.solution as string[])[cell]!, cell);
    await ctx.wait(400);
    await ctx.page.getByRole("button", { name: "Done", exact: true }).click();
  }) },
  "loss-clock": { seed: (p) => placed(p, 5), play: held() },
} satisfies Recipes;
