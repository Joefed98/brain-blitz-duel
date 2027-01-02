import { NIGHTSHIFT_V3_DEAL } from "../../../src/lib/duel/nightshiftDealV3.server";
import { nightshiftOracleRun } from "../../nightshift-oracle";
import { dealtWith, type Proof } from "../proof";

export const proof: Proof = {
  type: "nightshift",
  field: "shiftRev",
  rev: 3,
  before: 2,
  count: (level) => NIGHTSHIFT_V3_DEAL[level].length,
  win: (level, n) => {
    const seed = NIGHTSHIFT_V3_DEAL[level][n]!;
    return { puzzle: dealtWith("nightshift", level, { seed }), raw: nightshiftOracleRun(seed, level, 3).raw };
  },
  holds: (level, p) => NIGHTSHIFT_V3_DEAL[level].includes(p.seed),
};
