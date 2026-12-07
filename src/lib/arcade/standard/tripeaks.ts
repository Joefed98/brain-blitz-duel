/**
 * The arcade scoring standard for `tripeaks` (arcadeStandard.ts): its spec and its parts, re-exported from the sim.
 * `parts` returns null for a state that is not on the standard (every tripeaksRev 1 state is).
 */
// tripeaksRev 5 since 4 Dec 2026 (Overcharge, stage 12 O4): tripeaksRev 4's parts with one seeded window of double cards.
export { TP_OC_STD_SPEC as spec, tripeaksStdParts as parts } from "../cards/tripeaks";
