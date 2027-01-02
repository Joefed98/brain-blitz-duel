import { SWERVE_REV_LEVELS } from "../../../src/lib/arcade/swerveRace";
import { SVR_LEVELS_8 } from "../../../src/lib/arcade/swerveRaceLevels";
import { SWERVE_V8_DEAL } from "../../../src/lib/duel/swerveDealV8.server";
import { raceAnswer } from "../../swerve-race/log";
import { proofRun } from "../../swerve-race/proofs";
import { dealtWith, type Proof } from "../proof";

export const proof: Proof = {
  type: "swerve",
  field: "swerveRev",
  rev: SWERVE_REV_LEVELS,
  before: 7,
  pin: "swervePreLevels",
  legacy: "race-levels-legacy-swerve.json.gz",
  levels: SVR_LEVELS_8,
  count: (level) => SWERVE_V8_DEAL[level].length,
  win: (level, n) => {
    const [seed, best] = SWERVE_V8_DEAL[level][n]!;
    return { puzzle: dealtWith("swerve", level, { seed, best }), raw: raceAnswer(seed, level, best, proofRun(level, seed, SWERVE_REV_LEVELS), SWERVE_REV_LEVELS) };
  },
  holds: (level, p) => SWERVE_V8_DEAL[level].some(([seed, best]) => seed === p.seed && best === p.best),
};
