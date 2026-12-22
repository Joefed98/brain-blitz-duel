/**
 * The arcade scoring standard for `mahjong` (arcadeStandard.ts): its spec and its parts, re-exported from the sim
 * (mahjongRev 1). `parts` returns null for a state that is not on the standard revision.
 */
// mahjongRev 6 since 22 Dec 2026 (docs/gameplay/games/mahjong.md): pairs and speed; no Shuffle, no Overcharge.
export { MAHJONG_BRIDGE_SPEC as spec, mahjongStdParts as parts } from "../mahjong";
