/**
 * The arcade scoring standard for `tightfit` (Tight Fit, tightFitRev 1, Dec 2026): its live spec and its parts, re-exported from the sim.
 */
import type { StdPart } from "../arcadeStandard";
import { TF_STD_SPEC, tightFitStdParts, type TightFitState } from "../tightfit";

export const spec = TF_STD_SPEC;

/** The parts of a final Tight Fit state (null for a state that is not one). */
export function parts(state: TightFitState): StdPart[] | null {
  if (!state || !Array.isArray((state as { walls?: unknown }).walls) || !Array.isArray((state as { done?: unknown }).done)) return null;
  return tightFitStdParts(state);
}
