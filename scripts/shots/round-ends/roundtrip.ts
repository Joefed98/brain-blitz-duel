import type { Page } from "playwright";
import { heldKarp, roundTripCosts, type RoundTripPuzzleData } from "../../../src/lib/duel/roundTrip";
import { dealt, ending } from "./_logicB";
import type { Recipes } from "./recipe";

/** The shortest tour drawn with one drag from the start town, for `legs` of its legs; `finish` presses Finish. */
export async function drive(page: Page, legs: (towns: number) => number, finish = false) {
  const p = await dealt<RoundTripPuzzleData>(page, "[data-lb='roundtrip']");
  const { tour } = heldKarp(roundTripCosts(p));
  const from = tour.indexOf(0);
  const order = [...tour.slice(from), ...tour.slice(0, from)].filter((t, i, all) => all.indexOf(t) === i);
  const at = async (town: number) => {
    const b = (await page.locator(`[data-round-trip-stage] [data-town="${town}"] circle`).first().boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  // The finger holds the van's handle below it, so a drag runs under each town (roundTrip.tsx).
  const start = await at(0);
  await page.mouse.move(start.x, start.y + 40);
  await page.mouse.down();
  await page.mouse.move(start.x + 25, start.y + 86);
  for (const town of [...order.slice(1), 0].slice(0, legs(order.length))) {
    const b = await at(town);
    await page.mouse.move(b.x, b.y + 46);
    await page.waitForTimeout(40);
  }
  await page.mouse.up();
  await page.waitForTimeout(250);
  if (finish) await page.locator("[data-lb-controls] button").last().click();
}

export default {
  easy: { level: "easy", play: ({ page }) => drive(page, () => 3) },
  expert: { level: "expert", play: ({ page }) => drive(page, () => 6) },
  // The game tile (photoSpecs.ts): the round trip all but closed.
  tile: { level: "easy", play: ({ page }) => drive(page, (n) => n - 1) },
  win: { level: "easy", play: ending((page) => drive(page, (n) => n, true)) },
  "loss-clock": { level: "easy", play: ending((page) => drive(page, (n) => n - 2)) },
} satisfies Recipes;
