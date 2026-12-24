/**
 * Orbit beside its signed pictures, by real play: a dealt course's own proof reaches the sun; the loss is the same taps
 * stopped part way, so the craft circles until the clock runs out.
 */
import { orbitStartForPuzzle, type OrbitPuzzleData } from "../../../src/lib/arcade/orbitRev3";
import type { OrbitRaceState } from "../../../src/lib/arcade/orbitRace";
import { ORBIT_CRAFT_EXTRAS } from "../../../src/lib/duel/orbitCraftBank.server";
import { craftRow, orbitCraftPuzzle, orbitCraftWitness } from "../../orbit-craft-deal";
import { racePlan, tapAt } from "../../orbit-race-oracle";
import { type Deal, endOf, midPlay } from "./arcadeLog";
import type { Recipes } from "./recipe";

/** The bank's own proof where the deal is one of its courses, else one worked out here. */
function taps(deal: Deal): number[] {
  const puzzle = deal as unknown as OrbitPuzzleData, same = JSON.stringify(puzzle.planets), witness = orbitCraftWitness();
  for (const level of ["easy", "normal", "hard", "expert"] as const)
    for (const [n, x] of ORBIT_CRAFT_EXTRAS[level].entries())
      if (witness[level][n] && JSON.stringify(orbitCraftPuzzle(craftRow(n, level, x), level).planets) === same) return witness[level][n]!;
  const plan = racePlan(orbitStartForPuzzle(puzzle)!() as unknown as OrbitRaceState);
  if (!plan) throw new Error(`no way through deal ${deal.seed}`);
  return plan.taps;
}
const proof = (d: Deal) => taps(d).map(tapAt);
/** A bit over half way up the course, as signed. */
const stopped = (d: Deal) => {
  const all = proof(d);
  return all.slice(0, Math.round(all.length * 0.55));
};

const recipes: Recipes = { easy: midPlay("easy", 11, proof), expert: midPlay("expert", 17, proof), win: endOf(proof), "loss-clock": endOf(stopped) };
export default recipes;
