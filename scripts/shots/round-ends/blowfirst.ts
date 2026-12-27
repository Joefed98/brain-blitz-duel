/**
 * Who Blows First by real play: every bomb cut on its last beat (the win), or the thumb taken off part way so the lamps go
 * out one blast at a time (the losses). Mid-play is the patient player some beats in, with a call open.
 */
import { blowBeatAt, blowDealOf, type BlowTap } from "../../../src/lib/duel/blowFirst";
import { callMoments, patientRun } from "../../../src/lib/duel/blowFirst.server";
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
  const taps = patientRun(deal).taps.slice(0, Math.round(patientRun(deal).taps.length * keep));
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 400);
  await cssOnTheHeldClock(page);
  await letTimeCatchUp(page, taps.at(-1)!.t);
  await press(page, taps);
  for (let s = 0; s < 95 && !(await page.locator("[data-blow-outcome=win], [data-blow-outcome=loss]").count()); s++) await page.clock.runFor(1000);
  await letItEnd(page);
};
/** Mid-play: the patient player up to the run's third call, which is left open (both bombs ringed, the question up). */
const playing = (level: "easy" | "expert") => ({
  level,
  play: async ({ page, wait }: DriverCtx) => {
    const deal = await stageDeal<Parameters<typeof patientRun>[0]>(page, "[data-blow-rack]");
    const from = blowBeatAt(callMoments(deal)[2]!.beat);
    await press(page, patientRun(deal).taps.filter((tap) => tap.t < from));
    // Bombs cut before it: the third call, not an earlier one.
    const before = patientRun(deal).state.events.filter((e) => e.kind === "safe" && e.t < from).length;
    // The tool looks 1.5 s after this, so it stops the moment the call opens.
    for (let i = 0; i < 400; i++) {
      const third = await page.evaluate((n) => document.querySelectorAll("[data-call=open]").length === 2 && Number(document.querySelector(".blw-togo b")?.textContent) <= n, deal.bombs.length - before);
      if (third) return;
      await wait(120);
    }
  },
});

const recipes: Recipes = { easy: playing("easy"), expert: playing("expert"), win: { play: run(1) }, "loss-answer": { play: run(0.55) } };
export default recipes;
