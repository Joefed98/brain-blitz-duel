import { MATCHUP_REV_LEVELS, MATCHUP_REV_REFILL } from "../../../src/lib/arcade/matchup";
import { decodeInputEvents } from "../../../src/lib/arcade/engine";
import { MATCHUP_DEAL_V17 } from "../../../src/lib/duel/matchupDealV17.server";
import { gemRunString } from "../../gemstone-queue-deal";
import { GEM17_BANK } from "../../gemstone17-deal";
import { candidateSeed, readWitnesses } from "../../strategy-deal-lib";
import { dealtWith, type Proof } from "../proof";

/** matchupRev 17 deals from its own list: every seed on it has a planning run held to human limits. */
const wins = readWitnesses(GEM17_BANK.witness).witnesses;
const of = (level: string) => wins.filter((w) => w.level === level);
export const proof: Proof = {
  type: "matchup",
  field: "matchupRev",
  rev: MATCHUP_REV_LEVELS,
  before: MATCHUP_REV_REFILL,
  count: (level) => of(level).length,
  win: (level, n) => {
    const w = of(level)[n]!;
    const seed = candidateSeed(w.i);
    return { puzzle: dealtWith("matchup", level, { seed }), raw: gemRunString(seed, level, decodeInputEvents(w.log), MATCHUP_REV_LEVELS).raw };
  },
  holds: (level, puzzle) => MATCHUP_DEAL_V17[level].includes(puzzle.seed) && MATCHUP_DEAL_V17[level].length === of(level).length,
};
