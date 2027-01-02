/**
 * The arcade scoring standard for `mahjong` (arcadeStandard.ts): its spec and its parts, re-exported from the sim
 * (mahjongRev 1). `parts` returns null for a state that is not on the standard revision.
 */
// mahjongRev 8 since 2 Jan 2027, mahjongRev 7 from 26 Dec 2026 (docs/arcade-standard/mahjong.md): 24 pairs and speed; no Shuffle, no Overcharge.
export { MAHJONG_CLOCKS_SPEC as spec, mahjongStdParts as parts } from "../mahjong";
