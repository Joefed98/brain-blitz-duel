/**
 * The arcade scoring standard for `freekick` (Top Bins; arcadeStandard.ts; docs/arcade-standard/freekick.md): the dealt stamp's
 * spec, freekickRev 11 since 30 Dec 2026 (sports feel; 10 before it), scored as freekickRev 9, the agreed gameplay of 22 Dec 2026: Goals
 * 160, Top corners 40. freekickRev 8's Goals 100, Top bins 40, Under the wall 20, Pass and strike 25, Five in a row 15 and rev 5
 * and 6's spec stay in the sims. The parts are re-exported from the sim; `parts` returns them for a state on any revision and
 * null for an unknown one.
 */
export { FREEKICK_V11_STD_SPEC as spec } from "../freekickV8";
export { freekickStdParts as parts } from "../freekick";
