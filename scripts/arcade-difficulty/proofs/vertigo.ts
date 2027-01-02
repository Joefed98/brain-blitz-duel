import { VERTIGO_REV_LEVELS } from "../../../src/lib/arcade/vertigoRoll";
import { VERTIGO_V5_DEAL } from "../../../src/lib/duel/vertigoDealV5.server";
import { vertigoRollProofs } from "../../vertigo-roll-line";
import { dealtWith, type Proof } from "../proof";

export const proof: Proof = {
  type: "vertigo",
  field: "vertigoRev",
  rev: VERTIGO_REV_LEVELS,
  before: 4,
  pin: "vertigoPreLevels",
  legacy: "race-levels-legacy-vertigo.json.gz",
  count: (level) => VERTIGO_V5_DEAL[level].length,
  win: (level, n) => ({ puzzle: dealtWith("vertigo", level, { seed: VERTIGO_V5_DEAL[level][n]! }), raw: vertigoRollProofs(VERTIGO_REV_LEVELS)[level][n]! }),
  holds: (level, p) => VERTIGO_V5_DEAL[level].includes(p.seed),
};
