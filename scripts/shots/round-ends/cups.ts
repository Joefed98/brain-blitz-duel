/** Three Cups for the compare tool: each shuffle followed, in real time (the server times the run by its own clock). */
import { CUPS_INTRO_MS, CUPS_RESULT_MS, cupsAnswerOf, cupsOpenMs, type CupsPuzzleData } from "../../../src/lib/duel/cups";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

/** Plays every shuffle, the last `wrong` of them to the cup beside; picks 700 ms after the cups are open. */
const play = (wrong: number, leave = 0) => async ({ page, puzzle, wait }: DriverCtx) => {
  const deal = puzzle as CupsPuzzleData;
  let gap = CUPS_INTRO_MS;
  const n = deal.rounds.length - leave;
  for (let i = 0; i < n; i++) {
    const r = deal.rounds[i]!;
    await wait(gap + cupsOpenMs(0, r) + 700);
    const right = cupsAnswerOf(r);
    const slot = i >= n - wrong ? (right + 1) % r.cups : right;
    await page.evaluate((s) => document.querySelector(`[data-game-stage] [data-cups-cup="${s}"]`)?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })), slot);
    gap = CUPS_RESULT_MS;
  }
};

export default { win: { play: play(0) }, "loss-answer": { play: play(3) } } satisfies Recipes;
