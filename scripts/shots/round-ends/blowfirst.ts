/**
 * Who Blows First by real play: every bomb cut on its last beat (the win), or the thumb taken off part way so the lamps go
 * out one blast at a time (the losses). Mid-play is the patient player some beats in.
 */
import { blowDealOf, type BlowTap } from "../../../src/lib/duel/blowFirst";
import { patientRun } from "../../../src/lib/duel/blowFirst.server";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";
import { cssOnTheHeldClock, letItEnd, letTimeCatchUp, stageDeal } from "./stageDeal";

/** Presses the sockets on the round's own clock: the phase's start is read off the running stage. */
async function press(page: DriverCtx["page"], taps: readonly BlowTap[]): Promise<void> {
  await page.evaluate((log) => {
    type Fiber = { memoizedProps?: { phaseStartedAt?: number }; return?: Fiber };
    const el = document.querySelector("[data-blow-rack]") as unknown as Record<string, Fiber>;
    let at: Fiber | undefined = el[Object.keys(el).find((k) => k.startsWith("__reactFiber$"))!];
    while (at && typeof at.memoizedProps?.phaseStartedAt !== "number") at = at.return;
    const start = at!.memoizedProps!.phaseStartedAt!;
    let next = 0;
    const step = () => {
      while (next < log.length && Date.now() - start >= log[next]!.t) window.dispatchEvent(new KeyboardEvent("keydown", { key: String(log[next++]!.socket + 1) }));
      if (next < log.length) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, taps);
}
const run = (keep: number) => async ({ page, puzzle }: DriverCtx) => {
  const deal = blowDealOf(puzzle)!;
  const taps = patientRun(deal).taps.slice(0, Math.round(deal.bombs.length * keep));
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 400);
  await cssOnTheHeldClock(page);
  await letTimeCatchUp(page, taps.at(-1)!.t);
  await press(page, taps);
  for (let s = 0; s < 95 && !(await page.locator("[data-blow-outcome=win], [data-blow-outcome=loss]").count()); s++) await page.clock.runFor(1000);
  await letItEnd(page);
};
const playing = (level: "easy" | "expert", seconds: number) => ({
  level,
  play: async ({ page, wait }: DriverCtx) => {
    const deal = await stageDeal<Parameters<typeof patientRun>[0]>(page, "[data-blow-rack]");
    await press(page, patientRun(deal).taps);
    await wait(seconds * 1000);
  },
});

const recipes: Recipes = { easy: playing("easy", 19.4), expert: playing("expert", 30.4), win: { play: run(1) }, "loss-answer": { play: run(0.55) } };
export default recipes;
