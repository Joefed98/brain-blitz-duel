import { valleyRun, VALLEY_SKILLS } from "../../bastion-valley-oracle";
import { play, stampOf } from "../bands";
import { personFor, SKILL_OF, type Player } from "../lib";

/** Iron Wall: the valley gunner; a beginner fires at the nearest attacker and never picks out the weak spot. */
export const player: Player = (p, strength, level) => {
  const human = personFor("bastion", p.seed, strength);
  const hands = VALLEY_SKILLS[SKILL_OF[strength] as "weak" | "good" | "elite"];
  return play(p, valleyRun(p.seed, level, hands, () => human.u(), stampOf(p)!));
};
