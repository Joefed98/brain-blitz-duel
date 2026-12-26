import type { Page } from "playwright";
import { TOPSY_SWITCH_BANK } from "../../../src/lib/duel/topsySwitchBank.server";
import { readTopsySwitchEntry } from "../../../src/lib/duel/topsySwitch.server";
import type { GravityPuzzleData } from "../../../src/lib/duel/types";
import { dealt, onPageClock, swipe } from "./_patternA";
import type { Recipes } from "./recipe";

const BOARD = "[data-game-stage] [data-topsy-board]";

/** Tips each board by its shortest route, a swipe a tilt; on board `last` (from the end, 0 the final one) all but the last `left` tilts. */
export async function tip(page: Page, level: "easy" | "expert", left: (n: number) => number, last = 0) {
  const deal = await dealt<GravityPuzzleData>(page, BOARD);
  const bank = TOPSY_SWITCH_BANK[level].map(readTopsySwitchEntry);
  const key = (b: object) => JSON.stringify([(b as { walls: number[] }).walls, (b as { starts: number[] }).starts, (b as { holes: number[] }).holes]);
  const routes = deal.boards!.map((b) => bank.find((e) => key(e.board) === key(b))!.route);
  const end = routes.length - 1 - Math.min(last, routes.length - 1);
  for (const [i, route] of routes.slice(0, end + 1).entries()) {
    const tilts = i === end ? route.slice(0, route.length - left(route.length)) : route;
    for (const [n, d] of [...tilts].entries()) {
      await swipe(page, "[data-game-stage] [data-topsy-swipe]", d);
      // The marbles and walls at rest: Undo is live again (the tilt that clears a board goes on to the next instead).
      await page.waitForTimeout(60);
      if (n < route.length - 1) await page.locator('[data-game-stage] [data-topsy-dock="undo"]:enabled').waitFor({ timeout: 8000 });
    }
    // A cleared board holds a moment before the next one shows.
    if (i < end) await page.getByText(/^0 tilts$/).first().waitFor({ timeout: 8000 });
  }
  await page.mouse.move(2, 2);
}

export default {
  easy: { level: "easy", play: ({ page }) => tip(page, "easy", (n) => Math.floor(n / 2)) },
  expert: { level: "expert", play: ({ page }) => tip(page, "expert", (n) => Math.floor(n / 2), 1) },
  win: { level: "expert", play: async ({ page }) => (await onPageClock(page), tip(page, "expert", () => 0)) },
  "loss-clock": { level: "expert", play: async ({ page }) => (await onPageClock(page), tip(page, "expert", () => 1)) },
} satisfies Recipes;
