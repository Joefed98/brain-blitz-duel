import { racingGoTick, RACING_RUN_TICKS } from "../../../src/lib/arcade/racing";
import { bot } from "../../arcade-skill-bands/bots/racing";
import { bandPlayer } from "../bands";

/** Apex: the spare is the race clock left at the line. */
export const player = bandPlayer("racing", bot, (s) => (s.finishTick ? (racingGoTick(s.rev) + RACING_RUN_TICKS - s.finishTick) / 60 : null));
