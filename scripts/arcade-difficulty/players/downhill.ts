/** Downhill's three skiers: the race's own (scripts/downhill-race-players.ts), which see only what the screen shows. The spare is the race clock left at the line, missed gates counted. */
import { downhillRaceDeal, DR_RUN_TICKS } from "../../../src/lib/arcade/downhillRace";
import { PLAYERS, playRun } from "../../downhill-race-players";
import { play } from "../bands";
import type { Player } from "../lib";

export const player: Player = (p, strength, level) => {
  const run = playRun(downhillRaceDeal(p.seed, level, p.downhillRev), PLAYERS[strength], (p.seed % 99991) + 1);
  return { ...play(p, { events: run.events }), spare: run.home ? (DR_RUN_TICKS - run.time) / 60 : null };
};
