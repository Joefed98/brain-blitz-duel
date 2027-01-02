/**
 * Slipstream's second pair of hands (2 Jan 2027): the skill-band rider, who moves up one wheel at a time, let go for a wheel
 * further up the road than its usual 12 m. As it was, a good or better rider with a full bar sat on the slowest wheel for
 * the whole race whenever the next one was further off than that, which no good rider does.
 */
import { slipstreamBotEvents } from "../../slipstream-bots";
import { gameOf, play, stampOf } from "../bands";
import { personFor, SKILL_OF, type Player } from "../lib";

const REACH = { beginner: {}, good: { bridgeM: 30 }, master: { bridgeM: 60, holdE: 60, jumpE: 300, bridgeE: 300, finalM: 100, moveFromM: 0 } } as const;

export const player: Player = (p, strength, level) =>
  play(p, { events: slipstreamBotEvents(p.seed, level === "normal" ? null : level, SKILL_OF[strength], personFor("slipstream2", p.seed, strength), stampOf(p)!, false, REACH[strength]).events }, (s) => (s.ended === 1 ? (gameOf(p).runTicks - s.endTick) / 60 : null));
