/**
 * Snap beside its signed pictures, by real play: every match is tapped as its card turns (the win), or five are let go,
 * the last one for good (the losses). Mid-play catches the first few.
 */
import { snapDealOf, snapMatches } from "../../../src/lib/duel/snap";

import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";
import { cssOnTheHeldClock, letItEnd, letTimeCatchUp } from "./stageDeal";

const REACT_MS = 260;

/** Taps the matches kept, on the page's own clock from the first card's turn. */
const run = (keep: (n: number) => boolean) => async ({ page, puzzle }: DriverCtx) => {
  const deal = snapDealOf(puzzle)!;
  const match = snapMatches(deal);
  const times = deal.at.filter((_, k) => match[k]).filter((_, n) => keep(n)).map((t) => t - deal.at[0]! + REACT_MS);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 400);
  await cssOnTheHeldClock(page);
  await letTimeCatchUp(page, times.at(-1)! + deal.at[0]!);
  await page.evaluate((at) => {
    let start = 0;
    let next = 0;
    const step = () => {
      if (!start && document.querySelector(".snl-table .snl-rank")) start = Date.now();
      while (start && next < at.length && Date.now() - start >= at[next]!) {
        next++;
        window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
      }
      if (next < at.length) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, times);
  for (let s = 0; s < 80 && !(await page.locator("[data-snap-outcome=win], [data-snap-outcome=loss]").count()); s++) await page.clock.runFor(1000);
  await letItEnd(page);
};
const MISSED = [3, 7, 11, 14, 20];
const loss = { play: run((n) => !MISSED.includes(n)) };

const recipes: Recipes = { win: { play: run(() => true) }, "loss-clock": loss, "loss-answer": loss };
export default recipes;
