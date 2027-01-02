import { BURST_FUSION19_DEALS } from "../../../src/lib/duel/burstFusion19Deals.server";
import { readWins } from "../../burst19-deal";
import { dealtWith, type Proof } from "../proof";

/** burstRev 19 deals from its own list: every seed on it has a witness, a run by the planner held to human limits. */
const wins = readWins();
export const proof: Proof = {
  type: "burst",
  field: "burstRev",
  rev: 19,
  before: 18,
  count: (level) => wins[level].length,
  win: (level, n) => ({ puzzle: dealtWith("burst", level, { seed: wins[level][n]!.seed }), raw: wins[level][n]!.raw }),
  holds: (level, puzzle) => BURST_FUSION19_DEALS[level].includes(puzzle.seed) && BURST_FUSION19_DEALS[level].length === wins[level].length,
};
