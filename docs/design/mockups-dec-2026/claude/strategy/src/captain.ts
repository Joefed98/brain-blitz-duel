/**
 * Captain Joulz, in one place. Joe has not signed this version yet: to change him, replace the three
 * pictures in art/captain/ (cut close, feet at the foot of the picture, facing right) and draw again.
 * Today's three are poses turn-three-quarter, celebrate and crouch from the armoured master sheet.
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
