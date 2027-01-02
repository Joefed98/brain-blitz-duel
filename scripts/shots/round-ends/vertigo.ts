/**
 * Vertigo beside its signed pictures, by real play: the reference racer's own run crosses the gate; the loss over the edge
 * is the same run with nobody steering from part way, so the ball goes over at each bend until the clock runs out.
 *
 * "loss-clock" has no recipe: it is a loss with no fall at all. No round before vertigoRev 4 reaches it (a ball that never falls
 * always crosses in time); on the rolling race a very slow, very careful one could, but no computer player here is that.
 */
import { vgLevelOf } from "../../../src/lib/arcade/vertigo";
import { vgRaceRun } from "../../../src/lib/arcade/vertigoRaceLine";
import { vertigoRollProof } from "../../vertigo-roll-line";
import { type Deal, endOf, midPlay } from "./arcadeLog";
import type { Recipes } from "./recipe";

const run = (d: Deal) => ((d as { vertigoRev?: number }).vertigoRev ?? 1) >= 4 ? vertigoRollProof(d.seed, d.level, (d as { vertigoRev?: number }).vertigoRev).events : vgRaceRun(d.seed, vgLevelOf(d.level)).events;
const letGo = (d: Deal) => run(d).filter((e) => e.t < 800);

const recipes: Recipes = { easy: midPlay("easy", 9, run), expert: midPlay("expert", 14, run), win: endOf(run), "loss-edge": endOf(letGo) };
export default recipes;
