import { BREAKER18_DEALS } from "../../../src/lib/duel/breakerDealV18.server";
import { breaker18Oracle } from "../../breaker18-oracle";
import { dealtWith, type Proof } from "../proof";

/** brkRev 18 deals from its own list: the planner, held to a player's limits, scores 200 on every seed of it. */
export const proof: Proof = {
  type: "breaker",
  field: "brkRev",
  rev: 18,
  before: 17,
  count: (level) => BREAKER18_DEALS[level].length,
  win: (level, n) => {
    const seed = BREAKER18_DEALS[level][n]!;
    return { puzzle: dealtWith("breaker", level, { seed }), raw: breaker18Oracle(seed, level).raw };
  },
  holds: (level, puzzle) => BREAKER18_DEALS[level].includes(puzzle.seed),
};
