import { nightshiftBotEvents } from "../../nightshift-bots";
import { play, stampOf } from "../bands";
import type { Player } from "../lib";

export const player: Player = (p, strength, level) => play(p, { events: nightshiftBotEvents(p.seed, level, strength === "beginner" ? "weak" : strength === "good" ? "good" : "near", 1, stampOf(p)!) });
