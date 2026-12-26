import type { Page } from "playwright";
import type { FillominoPuzzleData } from "../../../src/lib/duel/fillomino";
import { solveRegions } from "../../../src/lib/duel/agreed/regionsSolve";
import { cssOnPageClock, dealt, END_LEVEL } from "./_logicA";
import type { Recipes } from "./recipe";

/** The blanks numbered from the solution, number by number as a player fills them; `keep` picks which. */
async function fill(page: Page, keep: (i: number, n: number) => boolean) {
  await cssOnPageClock(page);
  const p = await dealt<FillominoPuzzleData>(page, "fillomino");
  const solution = solveRegions(p.size, p.givens, p.links ?? [], 1).solution!;
  const blanks = p.givens.flatMap((g, c) => (g ? [] : [c]));
  const cells = blanks.filter((_, i) => keep(i, blanks.length));
  const board = await page.evaluate(() => {
    const r = document.querySelector("[data-game-stage] [data-fillomino-board]")!.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  // The last blank of all goes in last, whatever its number.
  const last = cells.at(-1)!;
  for (const n of [...new Set(cells.map((c) => solution[c]!)), 0]) {
    const group = n ? cells.filter((c) => solution[c] === n && c !== last) : [last];
    if (!group.length) continue;
    await page.locator(`[data-game-stage] [data-fillomino-tool="${n || solution[last]}"]`).click();
    for (const c of group) await page.mouse.click(board.x + (((c % p.size) + 0.5) / p.size) * board.w, board.y + ((Math.floor(c / p.size) + 0.5) / p.size) * board.h);
  }
}

export default {
  easy: { level: "easy", play: ({ page }) => fill(page, (i, n) => i < n * 0.55) },
  expert: { level: "expert", play: ({ page }) => fill(page, (i, n) => i < n * 0.55) },
  win: { level: END_LEVEL, play: ({ page }) => fill(page, () => true) },
  "loss-clock": { level: END_LEVEL, play: ({ page }) => fill(page, (i, n) => i < n - 6) },
} satisfies Recipes;
