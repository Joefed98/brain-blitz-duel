import type { Page } from "playwright";
import { bluePick, blueLayout } from "../../../src/components/puzzles/pattern/looks/blueprintLook";
import { blueprintFewest, type BlueprintPuzzleData } from "../../../src/lib/duel/blueprint";
import { dealt, onPageClock, tap } from "./_patternA";
import type { Recipes } from "./recipe";

const BOARD = "[data-game-stage] [data-blu-board]";

/** The fewest-cube stack the public views allow, dropped a tap a cube from the back, all but the last `left` cubes; `check` presses Check. */
export async function build(page: Page, left: number, check: boolean) {
  const deal = await dealt<BlueprintPuzzleData>(page, BOARD);
  const goal = blueprintFewest(deal.front, deal.side, deal.top, deal.n)!.stack;
  const box = (await page.locator(BOARD).boundingBox())!;
  const X = blueLayout(deal.n, deal.hm, deal.views, box.width, box.height);
  const mine = goal.map(() => 0);
  const drops = goal.flatMap((h, c) => new Array<number>(h).fill(c));
  for (const c of drops.slice(0, drops.length - left)) {
    // The middle of the part of the column a thumb can still see.
    const seen: [number, number][] = [];
    for (let y = X.cardY + X.cardH + 6; y < X.h; y += 3) for (let x = 0; x < X.w; x += 3) if (bluePick(X, 0, mine, x, y) === c) seen.push([x, y]);
    const mid = seen.reduce(([a, b], [x, y]) => [a + x / seen.length, b + y / seen.length], [0, 0]);
    const [x, y] = seen.reduce((a, b) => (Math.hypot(b[0] - mid[0], b[1] - mid[1]) < Math.hypot(a[0] - mid[0], a[1] - mid[1]) ? b : a));
    await page.mouse.click(box.x + x, box.y + y);
    await page.waitForTimeout(60);
    mine[c]!++;
  }
  await page.waitForTimeout(450);
  if (check) await tap(page, "[data-game-stage] [data-blu-check]");
  // A resting mouse would light the button it is on.
  await page.mouse.move(2, 2);
}

export default {
  easy: { level: "easy", play: ({ page }) => build(page, 2, true) },
  expert: { level: "expert", play: ({ page }) => build(page, 3, true) },
  win: { level: "easy", play: async ({ page }) => (await onPageClock(page), build(page, 0, true)) },
  "loss-clock": { level: "easy", play: async ({ page }) => (await onPageClock(page), build(page, 1, true)) },
} satisfies Recipes;
