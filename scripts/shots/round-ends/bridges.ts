import type { Page } from "playwright";
import { bridgePairs, type BridgesPuzzleData } from "../../../src/lib/duel/bridges";
import { solveBridges } from "../../../src/lib/duel/bridges.server";
import { cssOnPageClock, dealt, END_LEVEL } from "./_logicA";
import type { Recipes } from "./recipe";

/** The solution's bridges dragged island to island, `upto` of them. */
async function build(page: Page, upto: (n: number) => number) {
  await cssOnPageClock(page);
  const p = await dealt<BridgesPuzzleData>(page, "bridges");
  const pairs = bridgePairs(p.islands, p.size);
  const counts = solveBridges(p.size, p.islands, 1, p.reefs ?? []).first!;
  const spans = counts.flatMap((k, i) => Array.from({ length: k }, () => i));
  const [board] = await page.evaluate(() => {
    const r = document.querySelector("[data-game-stage] .il-board")!.getBoundingClientRect();
    return [{ x: r.x, y: r.y, w: r.width, h: r.height }];
  });
  const at = (cell: number) => ({ x: board!.x + (((cell % p.size) + 0.5) / p.size) * board!.w, y: board!.y + ((Math.floor(cell / p.size) + 0.5) / p.size) * board!.h });
  for (const i of spans.slice(0, upto(spans.length))) {
    const a = at(p.islands[pairs[i]!.a]!.cell);
    const b = at(p.islands[pairs[i]!.b]!.cell);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 2 });
    await page.mouse.move(b.x, b.y, { steps: 2 });
    await page.mouse.up();
  }
}

export default {
  easy: { level: "easy", play: ({ page }) => build(page, (n) => Math.ceil(n * 0.6)) },
  expert: { level: "expert", play: ({ page }) => build(page, (n) => Math.ceil(n * 0.6)) },
  win: { level: END_LEVEL, play: ({ page }) => build(page, (n) => n) },
  "loss-clock": { level: END_LEVEL, play: ({ page }) => build(page, (n) => n - 1) },
} satisfies Recipes;
