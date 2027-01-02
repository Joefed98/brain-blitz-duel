import { HOVER_REV_LEVELS, HOVER_SKIM_LEVELS_V18 } from "../../../src/lib/arcade/hoverSkim";
import { HOVER18_DEALS } from "../../../src/lib/duel/hoverDealV18.server";
import { hoverSkimProofRun, hoverSkimProofs } from "../../hoverSkim-proof";
import { dealtWith, type Proof } from "../proof";

export const proof: Proof = {
  type: "hover",
  field: "hoverRev",
  rev: HOVER_REV_LEVELS,
  before: 17,
  pin: "hoverPreLevels",
  legacy: "race-levels-legacy-hover.json.gz",
  levels: HOVER_SKIM_LEVELS_V18,
  count: (level) => HOVER18_DEALS[level].length,
  win: (level, n) => {
    const [seed, best] = HOVER18_DEALS[level][n]!;
    const p = hoverSkimProofs(HOVER_REV_LEVELS)[level].find((q) => q.seed === seed && q.best === best)!;
    return { puzzle: dealtWith("hover", level, { seed, raceBest: best }), raw: hoverSkimProofRun(level, p, HOVER_REV_LEVELS).raw };
  },
  holds: (level, p) => HOVER18_DEALS[level].some(([seed, best]) => seed === p.seed && best === p.raceBest),
};
