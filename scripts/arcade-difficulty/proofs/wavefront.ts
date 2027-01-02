import { WAVEFRONT_FLEET20_DEALS } from "../../../src/lib/duel/wavefrontFleet20Deals.server";
import { readWins } from "../../wavefront20-deal";
import { dealtWith, type Proof } from "../proof";

/** wavRev 20 deals from its own list: every seed on it has a witness, a run by the player held to human limits. */
const wins = readWins();
export const proof: Proof = {
  type: "wavefront",
  field: "wavRev",
  rev: 20,
  before: 19,
  count: (level) => wins[level].length,
  win: (level, n) => ({ puzzle: dealtWith("wavefront", level, { seed: wins[level][n]!.seed }), raw: wins[level][n]!.raw }),
  holds: (level, puzzle) => WAVEFRONT_FLEET20_DEALS[level].includes(puzzle.seed) && WAVEFRONT_FLEET20_DEALS[level].length === wins[level].length,
};
