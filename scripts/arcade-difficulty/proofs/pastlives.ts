import { pastDealtV3 } from "../../../src/lib/duel/pastlives.server";
import { pastOracleRun } from "../../pastlives-oracle";
import { dealtWith, type Proof } from "../proof";

export const proof: Proof = {
  type: "pastlives",
  field: "pastRev",
  rev: 3,
  before: 2,
  count: (level) => pastDealtV3(level).length,
  win: (level, n) => {
    const seed = pastDealtV3(level)[n]!;
    return { puzzle: dealtWith("pastlives", level, { seed }), raw: pastOracleRun(seed, level, 6, 3).answer };
  },
  holds: (level, p) => pastDealtV3(level).includes(p.seed),
};
