/**
 * The arcade scoring standard for `freekick` (Top Bins; arcadeStandard.ts; docs/arcade-standard/freekick.md): the dealt
 * stamp's spec (freekickRev 8 since 18 Dec 2026, comebacks build 2: Goals 100, Top bins 40, Under the wall 20, Pass and
 * strike 25, Five in a row 15; rev 5 / 6's spec stays in the sim) and the parts, re-exported from the sim. `parts`
 * returns the parts for a state on any revision and null for an unknown one.
 */
export { FREEKICK_V8_STD_SPEC as spec } from "../freekickV8";
export { freekickStdParts as parts } from "../freekick";
