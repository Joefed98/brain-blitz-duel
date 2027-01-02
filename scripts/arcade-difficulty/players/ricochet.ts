import { moonRaceBot } from "../../arcade-skill-bands/bots/moonRace";
import review, { drum, onLanding } from "../../ranked-review/players/ricochet";
import { bandPlayer } from "../bands";
import type { NoSkill } from "../noSkill";

/** Moon Climb: the climber of bots/moonRace.ts; the spare is the clock left at the top. */
export const player = bandPlayer("ricochet", moonRaceBot, (s, g) => (s.ended === 2 ? (g.runTicks - s.tick) / 60 : null));

/** The ranked review's drummers and blind leapers, and their near relatives: another beat, another wait, always the same. */
export const noSkill: NoSkill = {
  ...review.rules,
  "drum the screen five times a second, eyes shut": drum(12),
  "wait a fifth of a second on every wall, then a double jump, never look": onLanding(14, 12),
  "wait for the full crouch on every wall, then leap, never look": onLanding(26, 0),
  "wait for the full crouch on every wall, then a double jump, never look": onLanding(26, 14),
  "a short wait on every wall, then a double jump, never look": onLanding(8, 10),
};
