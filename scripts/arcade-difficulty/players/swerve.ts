/** Swerve's three pilots: the race's own (scripts/swerve-race/players.ts) through the real two thumb controls. The spare is the race clock left at the finish ring. */
import { SVR_RUN_TICKS } from "../../../src/lib/arcade/swerveRace";
import { raceAnswer } from "../../swerve-race/log";
import { fly } from "../../swerve-race/pilot";
import { PLAYERS } from "../../swerve-race/players";
import type { Player } from "../lib";

export const player: Player = (p, strength, level) => {
  const r = fly(p.seed, level, PLAYERS[strength], (p.seed % 99991) + 1, {}, p.swerveRev);
  return { raw: raceAnswer(p.seed, level, p.best, r.events, p.swerveRev), spare: r.state.done ? (SVR_RUN_TICKS - r.state.done) / 60 : null };
};
