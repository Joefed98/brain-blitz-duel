import { STORM_V4_DEALS } from "../../../src/lib/duel/stormDealV4.server";
import { stormThreeRun } from "../../storm-oracle";
import { dealtWith, type Proof } from "../proof";

export const proof: Proof = {
  type: "storm",
  field: "stormRev",
  rev: 4,
  before: 3,
  count: (level) => STORM_V4_DEALS[level].length,
  win: (level, n) => {
    const seed = STORM_V4_DEALS[level][n]!;
    return { puzzle: dealtWith("storm", level, { seed }), raw: stormThreeRun(seed, level, 4).raw };
  },
  holds: (level, p) => STORM_V4_DEALS[level].includes(p.seed),
};
