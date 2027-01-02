/**
 * The arcade scoring standard for `tripeaks` (arcadeStandard.ts): its spec and its parts, re-exported from the sim.
 * `parts` returns null for a state that is not on the standard (every tripeaksRev 1 state is).
 */
// tripeaksRev 9 since 2 Jan 2027 (docs/arcade-standard/tripeaks.md); tripeaksRev 8 from 22 Dec 2026 (docs/gameplay/games/tripeaks.md): cards, longest run and stock par; no speed, no Overcharge.
export { SUMMIT9_STD_SPEC as spec, tripeaksStdParts as parts } from "../cards/tripeaks";
