import { ARCADE_INPUT_DRAG } from "../../../src/lib/arcade/engine";
import { arcade } from "../../ranked-review/lib";
import review from "../../ranked-review/players/wavefront";
import { playFleet } from "../../wavefront-fleet-player";
import { play } from "../bands";
import { personFor, type Player } from "../lib";
import type { NoSkill } from "../noSkill";

/** Wavefront: the fleet player with a person's hands. A beginner shoots what is above the ship and never charges a blast. */
export const player: Player = (p, strength, level) => {
  const h = personFor("wavefront", p.seed, strength);
  const style = strength === "beginner" ? { berth: 0, leader: 20, saucer: 0, low: 0, heavy: 90 } : strength === "good" ? { berth: 6, leader: 28, saucer: 0, low: 5, heavy: 90 } : { berth: 6, leader: 46, saucer: 26, low: 5, heavy: 62 };
  const think = { beginner: 480, good: 300, master: 170 }[strength];
  return play(p, playFleet(p.seed, level, style, { look: h.reactTicks(), think: () => h.thinkTicks(think / h.p.thinkScale), slide: { beginner: 4, good: 5, master: 6 }[strength], off: () => h.aim(1), heavy: strength !== "beginner", watch: { beginner: 2, good: 4, master: 7 }[strength], read: () => h.aim(1) }, p.wavRev));
};

/** A sweep from side to side without looking: how far each way, how long a pass takes (s), and whether the thumb holds and lifts for the blast. */
const sweep = (reach: number, pass: number, blast: boolean) => arcade(() => (t) => {
  const c = !blast ? 0 : t % 70 === 1 ? 1 : t % 70 === 65 ? 2 : 0;
  return t % 2 || c ? { t, k: ARCADE_INPUT_DRAG, a: Math.round(195 + reach * Math.sin((Math.PI * t) / (60 * pass))), b: 0, c, d: 0 } : null;
});
const rule = (name: string) => [name, review.rules[name as keyof typeof review.rules]] as const;
/** The ranked review's two players who never look, and their near relatives: other sweeps, with the blast and without. */
export const noSkill: NoSkill = {
  ...Object.fromEntries([rule("sit still in the middle"), rule("sweep side to side without looking")]),
  "a slow sweep, wall to wall": sweep(160, 5, false),
  "a slow sweep, wall to wall, with the blast": sweep(160, 5, true),
  "a quick sweep with the blast": sweep(150, 1.5, true),
  "a short sweep in the middle with the blast": sweep(70, 1.5, true),
};
