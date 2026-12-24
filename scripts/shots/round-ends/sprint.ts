/**
 * Hundred Metres beside its signed pictures, by real play: a kit's own steps, jumps and dip as key presses on the round's
 * clock. The win runs clean through the tape; the loss is a runner who is short of it at the buzzer. Mid-play stops before
 * a hurdle, with its strip in the lane.
 */
import { sprintDealOf } from "../../../src/lib/duel/sprint";
import type { PuzzleData } from "../../../src/lib/duel/types";
import { sprintKitInputs, type SprintKitLevel } from "../../sprint-kits";

import type { DriverCtx } from "../driver";
import type { Recipe, Recipes } from "./recipe";
import { cssOnTheHeldClock, letItEnd, letTimeCatchUp, stageDeal } from "./stageDeal";

const KEYS = { L: "f", R: "j", J: " ", D: "ArrowDown" } as const;

type Hook = { __duelzSprintNow?: () => number };
const now = (page: DriverCtx["page"]) => page.evaluate(() => (window as unknown as Hook).__duelzSprintNow?.() ?? -99_999);

/** The whole race on the round's held clock, each key on its exact ms. */
const race = (kit: SprintKitLevel) => async ({ page, puzzle }: DriverCtx) => {
  const inputs = sprintKitInputs(sprintDealOf(puzzle)!, kit, 4242);
  const over = page.locator("[data-sprint-end=win], [data-sprint-end=loss]");
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 400);
  await cssOnTheHeldClock(page);
  await letTimeCatchUp(page, inputs.at(-1)!.t);
  for (let i = 0; i < 100 && (await now(page)) < -90_000; i++) await page.clock.runFor(50);
  let at = await now(page);
  for (const { k, t } of inputs) {
    if (t > at) await page.clock.runFor(Math.round(t - at));
    at = Math.max(at, t);
    await page.evaluate((key) => void window.dispatchEvent(new KeyboardEvent("keydown", { key })), KEYS[k]);
  }
  for (let s = 0; s < 120 && !(await over.count()); s++) await page.clock.runFor(100);
  await letItEnd(page);
};

/** Mid-play, in real time: the race runs on, and the picture is asked for as he comes up to a hurdle near half way. */
const mid = (level: NonNullable<Recipe["level"]>): Recipe => ({
  level,
  play: async ({ page }) => {
    const inputs = sprintKitInputs(sprintDealOf(await stageDeal<PuzzleData>(page, "[data-sprint-stage]"))!, "great", 4242);
    const jumps = inputs.filter((x) => x.k === "J");
    await page.evaluate((list) => {
      let next = 0;
      const step = () => {
        const t = (window as unknown as Hook).__duelzSprintNow?.() ?? -1;
        while (next < list.length && t >= list[next]!.t) window.dispatchEvent(new KeyboardEvent("keydown", { key: list[next++]!.key }));
        if (next < list.length) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, inputs.map(({ k, t }) => ({ key: KEYS[k], t })));
    // The tool waits 1.5 s more before it takes the picture.
    const shot = jumps[Math.floor(jumps.length / 2)]!.t - 450 - 1500;
    for (let i = 0; i < 600 && (await now(page)) < shot; i++) await page.waitForTimeout(40);
  },
});

const recipes: Recipes = { easy: mid("easy"), expert: mid("expert"), win: { play: race("great") }, "loss-clock": { play: race("weak") } };
export default recipes;
