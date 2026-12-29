import type { Page } from "playwright";
import { slipClue, slipText, type SafeSlip } from "../../../src/lib/duel/logicDec22/safeRules";
import { safeShapeOf, safeSolutions } from "../../../src/lib/duel/safe";
import type { SafePuzzleData } from "../../../src/lib/duel/types";
import { dealt, ending } from "./_logicB";
import type { Recipes } from "./recipe";

/** Opens sealed clues until the card leaves one code (or `most` of them), and reads the clues off the card. */
async function openClues(page: Page, most = 99) {
  const p = await dealt<SafePuzzleData & { slips?: SafeSlip[] }>(page, "[data-lb='safe']");
  const shape = safeShapeOf(p);
  const clues = [...p.clues];
  for (let opened = 0; opened < most && (await page.locator("[data-sf-wait]").count()); opened++) {
    const next = page.locator("button[data-sc-slip]:enabled").first();
    const i = Number(await next.getAttribute("data-sc-slip"));
    await next.click();
    const open = page.locator(`[data-sc-slip="${i}"][data-known]`);
    await open.waitFor({ timeout: 8000 });
    const label = (await open.getAttribute("aria-label"))!;
    const slip = p.slips![i]!;
    const value = Array.from({ length: shape.max * 3 + 1 }, (_, n) => n - shape.max).find((v) => label.includes(`: ${slipText(slip, v)},`))!;
    clues.push(slipClue(slip, value));
    await page.waitForTimeout(200);
  }
  return { shape, code: safeSolutions(clues, 1, shape)[0]! };
}

async function turn(page: Page, to: readonly number[]) {
  for (const [dial, digit] of to.entries())
    for (let k = 0; k < digit; k++) await page.locator(`[data-sc-dial="${dial}"]`).locator("xpath=..").getByLabel("Up", { exact: true }).click({ delay: 5 });
}

async function mid(page: Page) {
  const { code } = await openClues(page, 1);
  await turn(page, code.slice(0, 2));
}

export default {
  easy: { level: "easy", play: ({ page }) => mid(page) },
  expert: { level: "expert", play: ({ page }) => mid(page) },
  win: {
    level: "easy",
    play: ending(async (page) => {
      const { code } = await openClues(page);
      await turn(page, code);
      await page.locator("[data-lb-controls] button").last().click();
    }),
  },
  "loss-clock": {
    level: "easy",
    play: ending(async (page) => {
      const { code } = await openClues(page);
      await turn(page, code.slice(0, -1));
    }),
  },
} satisfies Recipes;
