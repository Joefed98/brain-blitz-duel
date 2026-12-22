/**
 * The arcade scoring standard for `freekick` (Top Bins; arcadeStandard.ts; docs/arcade-standard/freekick.md): the dealt
 * stamp's spec (freekickRev 9 since 22 Dec 2026, the agreed gameplay: Goals 160, Top corners 40; rev 8's Goals 100, Top
 * bins 40, Under the wall 20, Pass and strike 25, Five in a row 15 and rev 5 / 6's spec stay in the sims) and the parts, re-exported from the sim. `parts`
 * returns the parts for a state on any revision and null for an unknown one.
 */
export { FREEKICK_V9_STD_SPEC as spec } from "../freekickV8";
export { freekickStdParts as parts } from "../freekick";
