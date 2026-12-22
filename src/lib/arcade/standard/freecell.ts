/**
 * The arcade scoring standard for `freecell` (arcadeStandard.ts): its spec and its parts, re-exported from the sim.
 * `parts` returns null for a state that is not on the standard (every freecellRev 1 state is).
 */
export { FC_STD_SPEC_V8 as spec, freecellStdParts as parts } from "../cards/freecell";
