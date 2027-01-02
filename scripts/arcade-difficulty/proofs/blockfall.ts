import { BLOCKFALL6_DEALS } from "../../../src/lib/duel/blockfallDealV6.server";
import { blockzone6OracleRun } from "../../blockzone6-oracle";
import { dealtWith, type Proof } from "../proof";

export const proof: Proof = {
  type: "blockfall",
  field: "blockfallRev",
  rev: 7,
  before: 6,
  count: (level) => BLOCKFALL6_DEALS[level].length,
  win: (level, n) => {
    const seed = BLOCKFALL6_DEALS[level][n]!;
    // A wider look ahead where the narrow one tops out (four of Expert's).
    for (const width of [4, 6]) {
      const run = blockzone6OracleRun(seed, level, width, 2, 7);
      if (run.result.score === 200) return { puzzle: dealtWith("blockfall", level, { seed }), raw: run.raw };
    }
    return { puzzle: dealtWith("blockfall", level, { seed }), raw: blockzone6OracleRun(seed, level, 8, 2, 7).raw };
  },
  holds: (level, p) => BLOCKFALL6_DEALS[level].includes(p.seed),
};
