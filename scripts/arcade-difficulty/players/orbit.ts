import { orbitRaceBot } from "../../arcade-skill-bands/bots/orbitRace";
import { bandPlayer } from "../bands";

/** Orbit: the racer of bots/orbitRace.ts; the spare is the clock left at the sun. */
export const player = bandPlayer("orbit", orbitRaceBot, (s, g) => (s.finished ? (g.runTicks - s.tick) / 60 : null));
