import { decodeInputEvents } from "../../../src/lib/arcade/engine";
import { tiltTimedDeals } from "../../../src/lib/duel/tiltDealTimed.server";
import { candidateSeed, readWitnesses } from "../../strategy-deal-lib";
import { TILT_PLATES_BANK } from "../../tilt-plates-deal";
import { logOf } from "../bands";
import { dealtWith, type Proof } from "../proof";

/** tiltRev 15's stored winning runs, by level and seed: tiltRev 16's tables are the same, only its maze times are tighter. */
const wins = new Map(readWitnesses(TILT_PLATES_BANK.witness).witnesses.map((w) => [`${w.level}:${candidateSeed(w.i)}`, w.log]));

export const proof: Proof = {
  type: "tilt",
  field: "tiltRev",
  rev: 16,
  before: 15,
  count: (level) => tiltTimedDeals(level).length,
  win: (level, n) => {
    const seed = tiltTimedDeals(level)[n]!;
    const puzzle = dealtWith("tilt", level, { seed });
    return { puzzle, raw: logOf(puzzle, { events: decodeInputEvents(wins.get(`${level}:${seed}`)!) }).raw };
  },
  holds: (level, p) => tiltTimedDeals(level).includes(p.seed),
};
