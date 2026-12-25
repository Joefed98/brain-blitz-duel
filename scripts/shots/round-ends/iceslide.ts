import type { Page } from "playwright";
import { ICESLIDE_LEVEL_BANKS } from "../../../src/lib/duel/iceSlideLevelBank.server";
import { readSaveBoard } from "../../../src/lib/duel/iceSlideLevels.server";
import { ICESLIDE_SAVE_BANK } from "../../../src/lib/duel/iceSlideSaveBank.server";
import type { SlidePuzzleData } from "../../../src/lib/duel/types";
import { banked, dealt, onPageClock, swipe } from "./_patternA";
import type { Recipes } from "./recipe";

/** The board's own route, a swipe a slide, all but the last `left`. */
export async function slide(page: Page, level: "easy" | "normal" | "expert", left: (n: number) => number) {
  const deal = await dealt<SlidePuzzleData>(page, "[data-game-stage] [data-skid-board]");
  const boards: Partial<SlidePuzzleData>[] = level === "easy" ? ICESLIDE_LEVEL_BANKS.easy : ICESLIDE_SAVE_BANK[level].map((e) => readSaveBoard(e, level));
  const route = banked(boards, deal, ["walls", "start", "exit"]).solution!;
  const slides = route.slice(0, route.length - left(route.length));
  for (const [i, dir] of [...slides].entries()) {
    await swipe(page, "[data-game-stage] .skid-space", dir);
    // The ball at rest: Undo is live again (the last slide home ends the round instead).
    if (i < route.length - 1) await page.locator('[data-game-stage] [data-skid-dock="undo"]:enabled').waitFor({ timeout: 6000 });
    await page.waitForTimeout(80);
  }
  await page.mouse.move(2, 2);
}

export default {
  easy: { level: "easy", play: ({ page }) => slide(page, "easy", (n) => Math.floor(n / 2)) },
  expert: { level: "expert", play: ({ page }) => slide(page, "expert", (n) => Math.floor(n / 2)) },
  win: { level: "medium", play: async ({ page }) => (await onPageClock(page), slide(page, "normal", () => 0)) },
  "loss-clock": { level: "medium", play: async ({ page }) => (await onPageClock(page), slide(page, "normal", () => 1)) },
} satisfies Recipes;
