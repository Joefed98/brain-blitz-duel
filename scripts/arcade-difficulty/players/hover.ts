import { HK_RACE_TICKS, hoverSkimTicks, type HoverSkimState } from "../../../src/lib/arcade/hoverSkim";
import { HK_PLAYERS, hkFly } from "../../hoverSkim-players";
import { play } from "../bands";
import type { Player } from "../lib";

/** Hover: the game's own three pilots (scripts/hoverSkim-players.ts), who see no further than a phone shows. The spare is the race clock left at the line. */
export const player: Player = (p, strength, level) =>
  play(p, { events: hkFly(p.seed, level, HK_PLAYERS[strength]!, 1, p.raceBest, { rev: p.hoverRev }).events }, (s: HoverSkimState) => (s.ended === 1 ? (HK_RACE_TICKS - hoverSkimTicks(s)) / 60 : null));
