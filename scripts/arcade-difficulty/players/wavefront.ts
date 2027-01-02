import { playFleet } from "../../wavefront-fleet-player";
import { play } from "../bands";
import { personFor, type Player } from "../lib";

/** Wavefront: the fleet player with a person's hands. A beginner shoots what is above the ship and never charges a blast. */
export const player: Player = (p, strength, level) => {
  const h = personFor("wavefront", p.seed, strength);
  const style = strength === "beginner" ? { berth: 0, leader: 20, saucer: 0, low: 0, heavy: 90 } : strength === "good" ? { berth: 6, leader: 28, saucer: 0, low: 5, heavy: 90 } : { berth: 6, leader: 46, saucer: 26, low: 5, heavy: 62 };
  const think = { beginner: 480, good: 300, master: 170 }[strength];
  return play(p, playFleet(p.seed, level, style, { look: h.reactTicks(), think: () => h.thinkTicks(think / h.p.thinkScale), slide: { beginner: 4, good: 5, master: 6 }[strength], off: () => h.aim(1), heavy: strength !== "beginner", watch: { beginner: 2, good: 4, master: 7 }[strength], read: () => h.aim(1) }, p.wavRev));
};
