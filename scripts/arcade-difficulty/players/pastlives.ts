import { pastBotEvents } from "../../pastlives-bots";
import { play, stampOf } from "../bands";
import { personFor, SKILL_OF, type Player } from "../lib";

export const player: Player = (p, strength, level) => play(p, pastBotEvents(p.seed, level === "normal" ? null : level, SKILL_OF[strength], personFor("pastlives", p.seed, strength), stampOf(p) as never));
