/** Matchmaker for the compare tool: past the opening look, then pair after pair with real taps, in real time. */
import type { PairPuzzleData } from "../../../src/lib/duel/types";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const play = (leave: number) => async ({ page, puzzle, wait }: DriverCtx) => {
  const d = puzzle as PairPuzzleData;
  const at = new Map<string, number[]>();
  d.cards.forEach((c, i) => at.set(`${c.shape}-${c.colour}`, [...(at.get(`${c.shape}-${c.colour}`) ?? []), i]));
  const pairs = [...at.values()];
  await wait((d.play?.previewMs ?? 0) + 600);
  for (const i of pairs.slice(0, pairs.length - leave).flat()) {
    await page.evaluate((n) => document.querySelectorAll("[data-game-stage] [data-pair-card]")[n]!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })), i);
    await wait(260);
  }
};

export default { win: { play: play(0) }, "loss-clock": { play: play(1) } } satisfies Recipes;
