import { slipstreamBotEvents } from "../../slipstream-bots";
import { gameOf, play, stampOf } from "../bands";
import { personFor, SKILL_OF, type Player } from "../lib";

/** Slipstream: the spare is the clock left at the line. */
export const player: Player = (p, strength, level) =>
  play(p, slipstreamBotEvents(p.seed, level === "normal" ? null : level, SKILL_OF[strength], personFor("slipstream", p.seed, strength), stampOf(p)!), (s) => (s.ended === 1 ? (gameOf(p).runTicks - s.endTick) / 60 : null));
