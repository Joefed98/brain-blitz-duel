/**
 * The arcade scoring standard for `bubble` (arcadeStandard.ts): its spec and its parts, re-exported from the sim.
 * `parts` returns null for a state that is not on a standard revision (bubbleRev 11 and 12; the dealt spec is 12's).
 */
// bubbleRev 13 since 4 Dec 2026 (Overcharge, stage 12 O3): bubbleRev 12's parts with one seeded window of double bubbles.
export { BUB_V13_STD_SPEC as spec, bubbleStdParts as parts } from "../bubble";
