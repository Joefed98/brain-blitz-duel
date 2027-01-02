import { SLIPSTREAM4_DEALS } from "../../../src/lib/duel/slipstreamDealV4.server";
import { slipstream4Win } from "../../slipstream4-oracle";
import { dealtWith, type Proof } from "../proof";

export const proof: Proof = {
  type: "slipstream",
  field: "slipstreamRev",
  rev: 4,
  before: 3,
  count: (level) => SLIPSTREAM4_DEALS[level].length,
  win: (level, n) => {
    const seed = SLIPSTREAM4_DEALS[level][n]!;
    return { puzzle: dealtWith("slipstream", level, { seed }), raw: slipstream4Win(seed, level)!.raw };
  },
  holds: (level, p) => SLIPSTREAM4_DEALS[level].includes(p.seed),
};
