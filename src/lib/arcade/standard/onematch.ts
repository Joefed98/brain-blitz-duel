/**
 * The arcade scoring standard for `onematch` (One Match, oneMatchRev 1, Dec 2026): its live spec and its parts, re-exported from the sim.
 */
import type { StdPart } from "../arcadeStandard";
import { OM_STD_SPEC, oneMatchStdParts, type OneMatchState } from "../onematch";

export const spec = OM_STD_SPEC;

/** The parts of a final One Match state (null for a state that is not one). */
export function parts(state: OneMatchState): StdPart[] | null {
  if (!state || !Array.isArray((state as { boards?: unknown }).boards) || !Array.isArray((state as { done?: unknown }).done)) return null;
  return oneMatchStdParts(state);
}
