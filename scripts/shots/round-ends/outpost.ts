/** Outpost's ends by real play: the deal's own proved run for the win, its first two towers alone for the lost core. */
import { decodeInputEvents } from "../../../src/lib/arcade/engine";
import { OP_BUILD } from "../../../src/lib/arcade/outpost";
import { OUTPOST_CROSSING_BANK } from "../../outpost-crossing-deal";
import type { Recipes } from "./recipe";

const run = (seed: number) => decodeInputEvents(OUTPOST_CROSSING_BANK.solve(seed, "normal") ?? "").map((e) => ({ ...e, d: e.d ?? 0 }));
const recipes: Recipes = {
  win: { audit: (p) => ({ events: run(Number(p.seed)) }) },
  "loss-core": { audit: (p) => ({ events: run(Number(p.seed)).filter((e) => e.a === OP_BUILD).slice(0, 2) }) },
};
export default recipes;
