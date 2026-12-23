/**
 * Captain Joulz, in one place. The final version (black suit, gold cape, pilot helmet) is in `wait`, cut from
 * the master sheet's pose turn-three-quarter. `cheer` and `watch` are still the earlier armour: the wins and
 * losses get their own pass with Joe. To change a pose, replace its picture in art/captain/ (cut close, feet
 * at the foot of the picture, facing right) and draw again.
 */
import cheer from "./art/captain/cheer.webp?url";
import wait from "./art/captain/wait.webp?url";
import watch from "./art/captain/watch.webp?url";

/** Each pose, and how tall it stands on the 390-wide course. */
export const CAPTAIN = {
  wait: { url: wait, tall: 92 },
  cheer: { url: cheer, tall: 112 },
  watch: { url: watch, tall: 60 },
} as const;
