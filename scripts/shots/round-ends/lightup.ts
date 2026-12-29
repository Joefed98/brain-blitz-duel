import type { Page } from "playwright";
import { countLightUpSolutions, lampCell, lampFacing, type LightUpBoard } from "../../../src/lib/duel/lightUp";
import { dealt, ending, tap } from "./_logicB";
import type { Recipes } from "./recipe";

/** The solution's lamps from the top, placed by tapping (a corner lamp turns a quarter a tap), all but the last `left`. */
async function light(page: Page, left: (n: number) => number) {
  const board = await dealt<LightUpBoard>(page, "[data-lb='lightup']");
  let lamps: number[] = [];
  countLightUpSolutions(board, 1, (found) => (lamps = found));
  lamps = [...lamps].sort((a, b) => lampCell(a) - lampCell(b));
  for (const lamp of lamps.slice(0, lamps.length - left(lamps.length))) await tap(page, `[data-lb='lightup'] [data-cell="${lampCell(lamp)}"]`, lampFacing(lamp) >= 0 ? lampFacing(lamp) + 1 : 1);
}

export default {
  easy: { level: "easy", play: ({ page }) => light(page, (n) => Math.ceil(n / 2)) },
  expert: { level: "expert", play: ({ page }) => light(page, (n) => Math.ceil(n / 2)) },
  win: { level: "easy", play: ending((page) => light(page, () => 0)) },
  "loss-clock": { level: "easy", play: ending((page) => light(page, () => 2)) },
} satisfies Recipes;
