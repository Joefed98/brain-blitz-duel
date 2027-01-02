/**
 * Roofbound beside its signed pictures, by real play (flipRev 19, the lava sprint): the cave's proved best run gets him home; the loss is the same run with the
 * hands taken off part way, so he stumbles on alone until the clock runs out.
 */
import { frLevelOf } from "../../../src/lib/arcade/flipRaceLevels";
import { bestRun } from "../../flip-race/best";
import { type Deal, endOf, midPlay } from "./arcadeLog";
import type { Recipes } from "./recipe";

const run = (d: Deal) => bestRun(frLevelOf(d.level), d.seed);
const letGo = (d: Deal) => run(d).filter((e) => e.t < 1500);

const recipes: Recipes = { easy: midPlay("easy", 9, run), expert: midPlay("expert", 14, run), win: endOf(run), "loss-clock": endOf(letGo) };
export default recipes;
