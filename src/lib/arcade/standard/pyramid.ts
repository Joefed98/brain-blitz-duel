/**
 * The arcade scoring standard for `pyramid` (arcadeStandard.ts): its spec and its parts, re-exported from the sim.
 * `parts` returns null for a state that is not on the standard (every revision-1 state is).
 */
// pyramidRev 5 since 4 Dec 2026 (Overcharge, stage 12 O4): pyramidRev 4's parts with one seeded window of double cards.
export { PY_OC_STD_SPEC as spec, pyramidStdParts as parts } from "../cards/pyramid";
