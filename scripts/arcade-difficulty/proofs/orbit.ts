import { ORBIT_PACED_LEVELS } from "../../../src/lib/arcade/orbitRace";
import { orbitCraftCourseForSeed } from "../../../src/lib/duel/orbitCraftBank.server";
import { orbitPacedCount, orbitPacedPuzzle, orbitPacedWitness } from "../../orbit-paced-deal";
import { tapAt } from "../../orbit-race-oracle";
import { logOf } from "../bands";
import type { Proof } from "../proof";

const witness = orbitPacedWitness();
export const proof: Proof = {
  type: "orbit",
  field: "orbitRev",
  rev: 22,
  before: 21,
  count: orbitPacedCount,
  win: (level, n) => {
    const puzzle = orbitPacedPuzzle(level, n);
    return { puzzle, raw: logOf(puzzle, { events: witness[level][n]!.map(tapAt) }).raw };
  },
  holds: (level, p) => JSON.stringify(p.planets) === JSON.stringify(orbitCraftCourseForSeed(p.seed, level).p) && ORBIT_PACED_LEVELS[level].target > 0,
};
