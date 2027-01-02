/** Rainbow Bridge's ends by real play (inkRev 22): the dealt seed's stored run for the win, its first drops for the time-out. */
import { readFeelWitness, unpackEvents } from "../../feel-deal-lib";
import { INK_PLUCK_WITNESS } from "../../ink-pluck-deal";
import type { Recipe, Recipes } from "./recipe";

const run = (share: number): Recipe["audit"] => (puzzle) => {
  const all = unpackEvents(readFeelWitness(INK_PLUCK_WITNESS).normal.find((w) => w.seed === Number(puzzle.seed))!.log);
  return { events: all.slice(0, Math.ceil(all.length * share)).map((e) => ({ ...e, d: e.d ?? 0 })) };
};
const recipes: Recipes = { win: { audit: run(1) }, "loss-clock": { audit: run(0.55) } };
export default recipes;
