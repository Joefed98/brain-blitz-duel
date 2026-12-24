import type { Page } from "playwright";
import { gearDealOf, gearSolution, gearTrain } from "../../../src/lib/duel/ringsGear";
import type { RingsPuzzleData } from "../../../src/lib/duel/types";
import { centre, dealt, end } from "./_patternB";
import type { Recipes } from "./recipe";

/** The shortest solution, `left` turns short: tap a wheel, then its arrow. */
async function turn(page: Page, left: (n: number) => number): Promise<void> {
  const deal = gearDealOf(await dealt<RingsPuzzleData>(page))!, all = gearSolution(gearTrain(deal.level), deal.start)!;
  let picked = -1;
  for (const { ring, dir } of all.slice(0, all.length - left(all.length))) {
    if (ring !== picked) {
      const at = await centre(page, `[data-rg-ring="${ring}"]`);
      await page.mouse.click(at.x, at.y);
      picked = ring;
    }
    await page.getByRole("button", { name: dir > 0 ? "Turn right" : "Turn left", exact: true }).click();
    await page.waitForTimeout(450);
  }
}

export default {
  easy: { level: "easy", play: ({ page }) => turn(page, (n) => Math.ceil(n / 2)) },
  expert: { level: "expert", play: ({ page }) => turn(page, (n) => Math.ceil(n / 2)) },
  win: end(({ page }) => turn(page, () => 0)),
  "loss-clock": end(({ page }) => turn(page, () => 1)),
} satisfies Recipes;
