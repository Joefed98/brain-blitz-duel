import { SUMMIT9_SECONDS, TP_REV_PARK, TP_REV_PLAN } from "../../../src/lib/arcade/cards/tripeaks";
import { SUMMIT_PLAN_DEALS } from "../../../src/lib/arcade/cards/summitPlanDeals.data";
import { summitLineAct, summitParkLine, summitPlay } from "../../cards/summitParkBots";
import { dealtWith, type Proof } from "../proof";

/** Every deal's stored line: inside its stock target, its long runs full (scripts/fixtures/summit-plan-lines.json). */
export const proof: Proof = {
  type: "tripeaks",
  field: "tripeaksRev",
  rev: TP_REV_PLAN,
  before: TP_REV_PARK,
  count: (level) => SUMMIT_PLAN_DEALS[level].length,
  win: (level, n) => {
    const line = summitParkLine(level, n, TP_REV_PLAN);
    const { raw } = summitPlay(level, n, (_s, i) => (i < line.length ? summitLineAct(line[i]!) : null), Math.floor((SUMMIT9_SECONDS[level] * 60) / (line.length + 1)), TP_REV_PLAN);
    return { puzzle: dealtWith("tripeaks", level, { seed: n }), raw };
  },
  holds: (level, p) => p.seed >= 0 && p.seed < SUMMIT_PLAN_DEALS[level].length,
};
