/** Common Ground for the compare tool: the shared picture tapped, pair after pair, in real time. */
import { commonSymbol, type CommonGroundPuzzleData } from "../../../src/lib/duel/commonGround";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const pairs = (leave: number) => async ({ page, puzzle, wait }: DriverCtx) => {
  const d = puzzle as CommonGroundPuzzleData;
  for (let i = 0; i < d.fullAt - leave; i++) {
    await wait(560);
    await page.evaluate(([c, n]) => document.querySelector(`[data-game-stage] [data-card="${c}"] [data-symbol="${n}"]`)?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })), [i, commonSymbol(d.cards[i]!, d.cards[i + 1]!)] as const);
  }
};

export default { win: { play: pairs(0) }, "loss-clock": { play: pairs(1) } } satisfies Recipes;
