/**
 * Vertigo beside its signed pictures, by real play: the reference racer's own run crosses the gate; the loss over the edge
 * is the same run with nobody steering from part way, so the ball goes over at each bend until the clock runs out.
 *
 * "loss-clock" has no recipe because no round reaches it: a ball that never falls always crosses in time (the longest way
 * with no boost takes 2,428 of the 2,700 ticks on expert), so its picture is asked for and the sheet says so.
 */
import { vgLevelOf } from "../../../src/lib/arcade/vertigo";
import { vgRaceRun } from "../../../src/lib/arcade/vertigoRaceLine";
import { type Deal, endOf, midPlay } from "./arcadeLog";
import type { Recipes } from "./recipe";

const run = (d: Deal) => vgRaceRun(d.seed, vgLevelOf(d.level)).events;
const letGo = (d: Deal) => run(d).filter((e) => e.t < 800);

const recipes: Recipes = { easy: midPlay("easy", 9, run), expert: midPlay("expert", 14, run), win: endOf(run), "loss-edge": endOf(letGo) };
export default recipes;
