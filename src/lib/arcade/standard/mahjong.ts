/**
 * The arcade scoring standard for `mahjong` (arcadeStandard.ts): its spec and its parts, re-exported from the sim
 * (mahjongRev 1). `parts` returns null for a state that is not on the standard revision.
 */
// mahjongRev 4 since 4 Dec 2026 (Overcharge, stage 12 O4): mahjongRev 2's parts with one seeded window of double pairs.
export { MAHJONG_OC_STD_SPEC as spec, mahjongStdParts as parts } from "../mahjong";
