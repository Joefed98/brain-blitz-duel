import { moonRaceBot } from "../../arcade-skill-bands/bots/moonRace";
import { bandPlayer } from "../bands";

/** Moon Climb: the climber of bots/moonRace.ts; the spare is the clock left at the top. */
export const player = bandPlayer("ricochet", moonRaceBot, (s, g) => (s.ended === 2 ? (g.runTicks - s.tick) / 60 : null));
