import type { Page } from "playwright";
import { allCodebreakerCodes, codebreakerMarks, type CodebreakerPuzzleData } from "../../../src/lib/duel/codebreaker";
import { cssOnPageClock, dealt, END_LEVEL } from "./_logicA";
import type { Recipes } from "./recipe";

const same = (a: readonly number[], b: readonly number[]) => a.join() === b.join();

/** The checked rows as the board shows them. */
const checked = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll("[data-game-stage] [data-cb-row]"))
      .filter((r) => ["free", "try"].includes(r.getAttribute("data-kind")!))
      .map((r) => ({
        pegs: Array.from(r.querySelectorAll("[data-cb-peg]"), (p) => Number(p.getAttribute("data-cb-peg"))),
        beads: r.querySelectorAll('[data-cb-mark="exact"]').length,
        rings: r.querySelectorAll('[data-cb-mark="placed"]').length,
      })),
  );

async function place(page: Page, pegs: readonly number[]) {
  for (const c of pegs) await page.locator(`[data-game-stage] [data-cb-key="${c}"]`).click();
}

/** Rows checked through the page: only codes the marks still allow (`crack`), or only codes they rule out. */
export async function rows(page: Page, most: number, crack: boolean) {
  await cssOnPageClock(page);
  const p = await dealt<CodebreakerPuzzleData>(page, "codebreaker");
  const all = allCodebreakerCodes(p.pegs, p.colours, p.repeats);
  for (let n = 0; n < Math.min(most, p.tries); n++) {
    const seen = await checked(page);
    const fits = (code: number[]) => seen.every((r) => ((m) => m.beads === r.beads && m.rings === r.rings)(codebreakerMarks(code, r.pegs)));
    const open = all.filter((c) => !seen.some((r) => same(r.pegs, c)));
    const could = open.filter(fits);
    const pool = crack ? could : open.filter((c) => !fits(c));
    const guess = pool[Math.floor(pool.length * 0.37)] ?? open[0]!;
    await place(page, guess);
    await page.locator("[data-game-stage] [data-cb-check]").click();
    await page.waitForFunction((k) => Number(document.querySelector("[data-cb-stage]")?.getAttribute("data-cb-marks") ?? 99) > k || document.querySelector("[data-cb-finish]"), n, { timeout: 8000 });
    // Cracked: every mark is a bead (a lucky guess ends the round before the finish is on the page).
    if ((await checked(page)).at(-1)!.beads === p.pegs) return;
    if (await page.locator("[data-cb-finish]").count()) return;
  }
}

/** Two rows checked (codes the marks rule out, so never the answer), the next one part way. */
async function half(page: Page) {
  await rows(page, 2, false);
  await place(page, [0, 1]);
  await page.locator('[data-game-stage] [data-cb-note="2"]').click();
}

export default {
  easy: { level: "easy", play: ({ page }) => half(page) },
  expert: { level: "expert", play: ({ page }) => half(page) },
  win: { level: END_LEVEL, play: ({ page }) => rows(page, 99, true) },
  "loss-tries": { level: END_LEVEL, play: ({ page }) => rows(page, 99, false) },
  "loss-clock": { level: END_LEVEL, play: ({ page }) => rows(page, 3, false) },
} satisfies Recipes;
