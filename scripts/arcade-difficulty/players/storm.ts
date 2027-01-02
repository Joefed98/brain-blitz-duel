import { stormBotEvents } from "../../storm-bots";
import { play, stampOf } from "../bands";
import { personFor, SKILL_OF, type Player } from "../lib";

export const player: Player = (p, strength, level) => play(p, stormBotEvents(p.seed, level === "normal" ? null : level, SKILL_OF[strength], personFor("storm", p.seed, strength), {}, stampOf(p) as never));
