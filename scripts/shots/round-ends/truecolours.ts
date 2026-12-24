/**
 * True Colours beside its signed pictures, by real play: each card's answer grabbed on the round's clock (the win), or all
 * but three of them, the last one let go (the loss by the clock) or grabbed wrongly (the loss by an answer).
 */
import { TC_FIRST_MS, TC_FLIP_MS, TC_AGREED_MISS_MS, tcAnswers, trueColoursRule, type TrueColoursPuzzleData } from "../../../src/lib/duel/trueColours";

import type { DriverCtx } from "../driver";
import type { Recipe, Recipes } from "./recipe";
import { cssOnTheHeldClock, letItEnd, letTimeCatchUp, stageDeal } from "./stageDeal";

const REACT_MS = 640;
/** The taps for a round: "ok" grabs the answer, "late" lets the card go, "wrong" grabs another. */
function taps(p: TrueColoursPuzzleData, how: (i: number) => "ok" | "late" | "wrong"): { i: number; at: number }[] {
  const L = trueColoursRule(p);
  let start = TC_FIRST_MS;
  return p.cards.flatMap((c, k) => {
    const answer = tcAnswers(c.items, L.n).set[0]!;
    const what = how(k);
    const at = start + (what === "late" ? L.windowMs : REACT_MS);
    start = at + (what === "ok" ? TC_FLIP_MS : TC_AGREED_MISS_MS);
    return what === "late" ? [] : [{ i: what === "ok" ? answer : (answer + 1) % L.n, at }];
  });
}
const card = (page: DriverCtx["page"]) => page.locator("[data-true-colours-stage]");

const run = (how: (i: number) => "ok" | "late" | "wrong"): Recipe => ({
  level: "expert",
  play: async ({ page }) => {
    const list = taps(await stageDeal<TrueColoursPuzzleData>(page, "[data-true-colours-stage]"), how);
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 400);
    await cssOnTheHeldClock(page);
    await letTimeCatchUp(page, list.at(-1)!.at);
    for (let i = 0; i < 400 && (await card(page).getAttribute("data-tc-face")) !== "up"; i++) await page.clock.runFor(20);
    let at = TC_FIRST_MS;
    for (const tap of list) {
      if (tap.at > at) await page.clock.runFor(tap.at - at);
      at = Math.max(at, tap.at);
      await page.locator(`[data-tc-token="${tap.i}"]`).dispatchEvent("pointerdown");
    }
    for (let s = 0; s < 80 && !(await card(page).getAttribute("data-result")); s++) await page.clock.runFor(100);
    await letItEnd(page);
  },
});

/** Mid-play, in real time: a few cards found, then the next one waiting for its answer. */
const mid = (found: number, level: NonNullable<Recipe["level"]>): Recipe => ({
  level,
  play: async ({ page }) => {
    const p = await stageDeal<TrueColoursPuzzleData>(page, "[data-true-colours-stage]");
    for (let k = 0; k < found; k++) {
      await page.locator(`[data-tc-card="${k}"][data-tc-face="up"]`).waitFor({ timeout: 15_000 });
      await page.waitForTimeout(260);
      await page.locator(`[data-tc-token="${tcAnswers(p.cards[k]!.items, trueColoursRule(p).n).set[0]}"]`).dispatchEvent("pointerdown");
    }
    await page.locator(`[data-tc-card="${found}"][data-tc-face="up"]`).waitFor({ timeout: 15_000 });
  },
});

const recipes: Recipes = {
  easy: mid(4, "easy"),
  expert: mid(14, "expert"),
  win: run(() => "ok"),
  "loss-clock": run((i) => (i === 6 || i === 11 || i === 19 ? "late" : "ok")),
  "loss-answer": run((i) => (i === 6 || i === 11 ? "late" : i === 19 ? "wrong" : "ok")),
};
export default recipes;
