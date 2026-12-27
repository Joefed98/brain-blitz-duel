/** Rainbow Bridge's ends by real play: the deal's stored run for the win, its first levels for the time-out. */
import { inkAnchorDeal } from "../../../src/lib/arcade/inkAnchors";
import { anchorWitnessEvents } from "../../ink-anchor-courses";
import type { Recipe, Recipes } from "./recipe";

const run = (share: number): Recipe["audit"] => (puzzle) => {
  const all = anchorWitnessEvents("normal", inkAnchorDeal(Number(puzzle.seed)));
  return { events: all.slice(0, Math.ceil(all.length * share)).map((e) => ({ ...e, d: e.d ?? 0 })) };
};
const recipes: Recipes = { win: { audit: run(1) }, "loss-clock": { audit: run(0.55) } };
export default recipes;
