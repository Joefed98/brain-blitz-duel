/**
 * The arcade scoring standard for `landing` (Landing Lights, landingRev 2, Dec 2026): its live spec (Normal's goal of 26)
 * and its parts, re-exported from the sim. Each level's spec differs only in the core's full count (the level's goal).
 */
import type { StdPart } from "../arcadeStandard";
import { LANDING_REV, LL_STD_SPEC, landingStdParts, type LandingState } from "../landing";

export const spec = LL_STD_SPEC;

/** The parts of a final Landing Lights state (null for a state that is not one). */
export function parts(state: LandingState): StdPart[] | null {
  if (!state || !Array.isArray((state as { planes?: unknown }).planes) || typeof (state as { pts?: unknown }).pts !== "number") return null;
  void LANDING_REV;
  return landingStdParts(state);
}
