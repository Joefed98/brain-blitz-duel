import type { Page } from "playwright";
import { findTrios, trioClaim, trioDealOf, trioDims, trioStart } from "../../../src/lib/duel/trio";
import { centre, dealt, end } from "./_patternB";
import type { Recipes } from "./recipe";

/** `claims` trios picked tile by tile, then `more` tiles of the next left picked. */
async function claim(page: Page, claims: number, more = 0): Promise<void> {
  const deal = trioDealOf(await dealt(page))!, dims = trioDims(deal);
  let at = trioStart(deal);
  const tap = async (slot: number) => {
    const c = await centre(page, `[data-trio-card="${slot}"]`);
    await page.mouse.click(c.x, c.y);
  };
  for (let n = 0; n < claims; n++) {
    const trio = findTrios(at.table, dims)[0];
    if (!trio) return;
    for (const slot of trio) await tap(slot);
    at = trioClaim(at, trio, dims)!;
    await page.waitForTimeout(60);
  }
  for (const slot of findTrios(at.table, dims)[0]?.slice(0, more) ?? []) await tap(slot);
}

export default {
  easy: { level: "easy", play: ({ page }) => claim(page, 4, 2) },
  expert: { level: "expert", play: ({ page }) => claim(page, 6, 2) },
  // The goal is ten; two extras, and the clock ends it.
  win: end(({ page }) => claim(page, 12)),
  "loss-clock": end(({ page }) => claim(page, 7)),
} satisfies Recipes;
