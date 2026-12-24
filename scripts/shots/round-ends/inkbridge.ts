/** Rainbow Bridge's ends by real play: the deal's stored run for the win, its first levels for the time-out. */
import { decodeInputEvents } from "../../../src/lib/arcade/engine";
import { inkFlexDeal } from "../../../src/lib/arcade/inkFlex";
import { play, readFlexWitnesses, witnessLevels } from "../../ink-flex-courses";
import type { Recipe, Recipes } from "./recipe";

const run = (share: number): Recipe["audit"] => (puzzle) => {
  const deal = inkFlexDeal(Number(puzzle.seed));
  const own = readFlexWitnesses().normal[deal >> 1]!;
  const all = decodeInputEvents(play("normal", witnessLevels(own, deal & 1), own.go[deal & 1])!.log);
  return { events: all.slice(0, Math.ceil(all.length * share)).map((e) => ({ ...e, d: e.d ?? 0 })) };
};
const recipes: Recipes = { win: { audit: run(1) }, "loss-clock": { audit: run(0.55) } };
export default recipes;
