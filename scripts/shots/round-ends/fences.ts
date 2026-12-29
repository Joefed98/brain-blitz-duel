import type { Page } from "playwright";
import { edgeDots, type FencesPuzzleData } from "../../../src/lib/duel/fences";
import { solveFencesTied } from "../../../src/lib/duel/fences.server";
import { centres, cssOnPageClock, dealt, END_LEVEL } from "./_logicA";
import type { Recipes } from "./recipe";

/** The loop's sides tapped, those `keep` picks. */
async function draw(page: Page, keep: (i: number, n: number) => boolean) {
  await cssOnPageClock(page);
  const p = await dealt<FencesPuzzleData>(page, "fences");
  const loop = Array.from(solveFencesTied(p.size, p.clues, p.ties ?? [], 1).first!).flatMap((line, edge) => (line === 1 ? [edge] : []));
  const pegs = await centres(page, "[data-game-stage] [data-dot] .ll-peg-rim");
  for (const edge of loop.filter((_, i) => keep(i, loop.length))) {
    const [a, b] = edgeDots(p.size, edge);
    await page.mouse.click((pegs[a]!.x + pegs[b]!.x) / 2, (pegs[a]!.y + pegs[b]!.y) / 2);
  }
}

export default {
  easy: { level: "easy", play: ({ page }) => draw(page, (i) => i % 5 < 3) },
  expert: { level: "expert", play: ({ page }) => draw(page, (i) => i % 5 < 3) },
  win: { level: END_LEVEL, play: ({ page }) => draw(page, () => true) },
  "loss-clock": { level: END_LEVEL, play: ({ page }) => draw(page, (i) => i % 9 !== 4) },
} satisfies Recipes;
