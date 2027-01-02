import { PIN_REV_BUILD } from "../../../src/lib/arcade/pinball";
import { PIN_BUILD_LEVELS } from "../../../src/lib/arcade/pinballCallTuning";
import { PINBALL_PLUNGER_DEALS } from "../../../src/lib/duel/pinballPlungerDeals.server";
import { readWins14 } from "../../pinball14-deal";
import { dealtWith, type Proof } from "../proof";

const wins = readWins14();
/** pinRev 14: pinRev 13's proved seeds, each with a run to 200 inside a person's limits (pinball14-deal.ts). */
export const proof: Proof = {
  type: "pinball",
  field: "pinRev",
  rev: PIN_REV_BUILD,
  before: 13,
  count: (level) => PINBALL_PLUNGER_DEALS[level].length,
  win: (level, n) => {
    const seed = PINBALL_PLUNGER_DEALS[level][n]!;
    return { puzzle: dealtWith("pinball", level, { seed }), raw: wins[level].find((w) => w.seed === seed)?.raw ?? "" };
  },
  holds: (level, puzzle) => PINBALL_PLUNGER_DEALS[level].includes(puzzle.seed),
  levels: PIN_BUILD_LEVELS,
};
