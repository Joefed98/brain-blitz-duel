/**
 * Roofbound beside its signed pictures, by real play: the reference runner's own run clears all forty gates; the loss is the
 * same run with nobody jumping from part way, so he clips the spikes at gate after gate until the last (under 150 points).
 */
import { caveSolve } from "../../flip-cave-oracle";
import { caveLevelOf } from "../../../src/lib/arcade/flipCave";
import { type Deal, endOf, midPlay } from "./arcadeLog";
import type { Recipes } from "./recipe";

const run = (d: Deal) => caveSolve(d.seed, caveLevelOf(d.level))!.events;
const letGo = (d: Deal) => run(d).filter((e) => e.t < 1500);

const recipes: Recipes = { easy: midPlay("easy", 9, run), expert: midPlay("expert", 14, run), win: endOf(run), "loss-clock": endOf(letGo) };
export default recipes;
