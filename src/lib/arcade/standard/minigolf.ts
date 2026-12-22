/**
 * The arcade scoring standard for `minigolf` (arcadeStandard.ts; the Sports group, 30 Oct 2026): its spec and its parts,
 * re-exported from the sim. `parts` returns null for a state that is not on the standard revision.
 */
// golfRev 6 (22 Dec 2026, the agreed gameplay decisions): the live spec; the older ones stay in the sim.
export { MINIGOLF_STD_SPEC_V6 as spec, minigolfStdParts as parts } from "../minigolf";
