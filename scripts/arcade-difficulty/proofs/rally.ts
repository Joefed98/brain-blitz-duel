import { RALLY_REV_BUILD } from "../../../src/lib/arcade/rallyAttack";
import { RALLY_BUILD_LEVELS } from "../../../src/lib/arcade/rallyAttackTuning";
import { RALLY_ATTACK_DEALS } from "../../../src/lib/duel/rallyAttackDeals.server";
import { readWins18 } from "../../rally18-deal";
import { dealtWith, type Proof } from "../proof";

const wins = readWins18();
/** rallyRev 18: rallyRev 17's proved seeds, each with a run to 200 inside a person's limits (rally18-deal.ts) on rallyRev 18's levels. */
export const proof: Proof = {
  type: "rally",
  field: "rallyRev",
  rev: RALLY_REV_BUILD,
  before: 17,
  count: (level) => RALLY_ATTACK_DEALS[level].length,
  win: (level, n) => {
    const seed = RALLY_ATTACK_DEALS[level][n]!;
    return { puzzle: dealtWith("rally", level, { seed }), raw: wins[level].find((w) => w.seed === seed)?.raw ?? "" };
  },
  holds: (level, puzzle) => RALLY_ATTACK_DEALS[level].includes(puzzle.seed),
  levels: RALLY_BUILD_LEVELS,
};
