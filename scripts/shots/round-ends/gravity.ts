import type { Page } from "playwright";
import { TOPSY_SWITCH_BANK } from "../../../src/lib/duel/topsySwitchBank.server";
import { readTopsySwitchEntry } from "../../../src/lib/duel/topsySwitch.server";
import type { GravityPuzzleData } from "../../../src/lib/duel/types";
import { dealt, onPageClock } from "./_patternA";
import type { Recipes } from "./recipe";

const BOARD = "[data-game-stage] [data-topsy-board]";
const STEP = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;

/** Tips each board by its shortest route, a swipe a tilt; on board `last` (from the end, 0 the final one) all but the last `left` tilts. */
async function tip(page: Page, level: "easy" | "expert", left: (n: number) => number, last = 0) {
  const deal = await dealt<GravityPuzzleData>(page, BOARD);
  const bank = TOPSY_SWITCH_BANK[level].map(readTopsySwitchEntry);
  const key = (b: object) => JSON.stringify([(b as { walls: number[] }).walls, (b as { starts: number[] }).starts, (b as { holes: number[] }).holes]);
  const routes = deal.boards!.map((b) => bank.find((e) => key(e.board) === key(b))!.route);
  const end = routes.length - 1 - Math.min(last, routes.length - 1);
  for (const [i, route] of routes.slice(0, end + 1).entries()) {
    const tilts = i === end ? route.slice(0, route.length - left(route.length)) : route;
    for (const d of tilts) {
      const box = (await page.locator("[data-game-stage] [data-topsy-swipe]").boundingBox())!;
      const [dx, dy] = STEP[d as keyof typeof STEP], x = box.x + box.width / 2, y = box.y + box.height / 2;
      await page.mouse.move(x - dx * 50, y - dy * 50);
      await page.mouse.down();
      await page.mouse.move(x + dx * 50, y + dy * 50, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(520);
    }
    // A cleared board holds a moment before the next one shows.
    if (i < end) await page.waitForTimeout(1300);
  }
  await page.mouse.move(2, 2);
}

export default {
  easy: { level: "easy", play: ({ page }) => tip(page, "easy", (n) => Math.floor(n / 2)) },
  expert: { level: "expert", play: ({ page }) => tip(page, "expert", (n) => Math.floor(n / 2), 1) },
  win: { level: "easy", play: async ({ page }) => (await onPageClock(page), tip(page, "easy", () => 0)) },
  "loss-clock": { level: "easy", play: async ({ page }) => (await onPageClock(page), tip(page, "easy", () => 1)) },
} satisfies Recipes;
