/** Gemstone's ends by real play: the deal's own proved run for the win, its first half for the time-out (under 150). */
import { decodeInputEvents, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { GEM_BANK } from "../../gemstone-queue-deal";
import type { Recipe, Recipes } from "./recipe";

const run = (share: number): Recipe["audit"] => (puzzle) => {
  const all: ArcadeInputEvent[] = decodeInputEvents(GEM_BANK.solve(Number(puzzle.seed), "normal") ?? "");
  return { events: all.slice(0, Math.ceil(all.length * share)).map((e) => ({ ...e, d: e.d ?? 0 })) };
};
const recipes: Recipes = { win: { audit: run(1) }, "loss-clock": { audit: run(0.45) } };
export default recipes;
