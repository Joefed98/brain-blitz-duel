/**
 * Iron Wall beside its signed pictures, by real play: the deal's proof run survives all five waves; the loss is the same
 * hands put down part way, so the tanks come through the wall.
 */
import { bastionLadderLevelOf } from "../../../src/lib/arcade/bastionTank";
import { bastionValleyGames } from "../../../src/lib/arcade/bastionValley";
import { PROOF_HANDS, VALLEY_SKILLS, valleyRun } from "../../bastion-valley-oracle";
import { type Deal, endOf, midPlay } from "./arcadeLog";
import type { Recipes } from "./recipe";

const proof = (d: Deal) => valleyRun(d.seed, bastionLadderLevelOf(d.level), PROOF_HANDS).events;
const good = (d: Deal) => valleyRun(d.seed, bastionLadderLevelOf(d.level), VALLEY_SKILLS.good).events;

/** The latest place to stop at which the base still falls. */
function broken(d: Deal) {
  const level = bastionLadderLevelOf(d.level), game = bastionValleyGames[level], all = proof(d);
  for (let until = 2400; until >= 0; until -= 200) {
    const kept = all.filter((e) => e.t <= until), at = new Map(kept.map((e) => [e.t, e]));
    let s = game.init(d.seed);
    for (let t = 1; t < 9000 && !game.isOver(s); t++) s = game.step(s, at.get(t) ?? null);
    if (s.health <= 0) return kept;
  }
  throw new Error(`the base never falls on deal ${d.seed}`);
}

const recipes: Recipes = { easy: midPlay("easy", 9, good), expert: midPlay("expert", 14, good), win: endOf(proof), "loss-breach": endOf(broken) };
export default recipes;
