/** Outpost's ends by real play: the deal's own proved run for the win, its first two towers alone for the lost base. */
import { decodeInputEvents } from "../../../src/lib/arcade/engine";
import { VY_BUILD } from "../../../src/lib/arcade/outpostValleys";
import { OUTPOST_VALLEYS_BANK } from "../../outpost-valleys-deal";
import type { Recipes } from "./recipe";

const run = (seed: number) => decodeInputEvents(OUTPOST_VALLEYS_BANK.solve(seed, "normal") ?? "").map((e) => ({ ...e, d: e.d ?? 0 }));
const recipes: Recipes = {
  win: { audit: (p) => ({ events: run(Number(p.seed)) }) },
  "loss-core": { audit: (p) => ({ events: run(Number(p.seed)).filter((e) => e.a === VY_BUILD).slice(0, 2) }) },
};
export default recipes;
