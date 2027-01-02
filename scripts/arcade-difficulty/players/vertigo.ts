import { vrRevOf, type VrState } from "../../../src/lib/arcade/vertigoRoll";
import { PLAYERS, race } from "../../vertigo-roll-players";
import { play } from "../bands";
import type { Player } from "../lib";

/** Vertigo: the game's own three players (scripts/vertigo-roll-players.ts). The spare is the race clock left at the line. */
export const player: Player = (p, strength, level) =>
  play(p, { events: race(p.seed, level, PLAYERS[strength]!, Math.floor(p.seed / 8192) + 7, undefined, vrRevOf(p.vertigoRev)).events }, (s: VrState) => (s.ended === 1 ? 90 - s.endTick / 60 : null));
