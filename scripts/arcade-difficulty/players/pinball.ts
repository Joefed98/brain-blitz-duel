import { play as pinPlay } from "../../pinball11-player";
import { play, stampOf } from "../bands";
import { personFor, type Player } from "../lib";

/** Pinball: the calls player with a person's hands: late, off its moment, and less sure which shot is best. */
export const player: Player = (p, strength, level) => {
  const h = personFor("pinball", p.seed, strength);
  return play(p, { events: pinPlay(p.seed, level, 0, stampOf(p)!, { react: h.reactTicks(), off: () => h.timingTicks(), blur: { beginner: 30, good: 12, master: 2 }[strength], deep: strength === "master" }) });
};
