import { GOLDRUSH4_DEALS } from "../../../src/lib/duel/goldrushDealV4.server";
import { goldrush2OracleRun } from "../../goldrush2-oracle";
import { dealtWith, type Proof } from "../proof";

export const proof: Proof = {
  type: "goldrush",
  field: "goldrushRev",
  rev: 4,
  before: 3,
  count: (level) => GOLDRUSH4_DEALS[level].length,
  win: (level, n) => {
    const seed = GOLDRUSH4_DEALS[level][n]!;
    return { puzzle: dealtWith("goldrush", level, { seed }), raw: goldrush2OracleRun(seed, level, 4).raw };
  },
  holds: (level, p) => GOLDRUSH4_DEALS[level].includes(p.seed),
};
