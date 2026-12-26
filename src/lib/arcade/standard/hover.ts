/**
 * The arcade scoring standard for `hover` (arcadeStandard.ts): its spec (hoverRev 16, the flight race: distance 150, speed
 * 50) and a final state's parts. A round on hoverRev 10 to 14 reads its own parts from hoverStandardParts (arcadeBandStd.ts),
 * so `parts` is null for it.
 */
import type { StdPart } from "../arcadeStandard";
import { hoverRaceStdParts, isHoverRace } from "../hoverRace";

export { HOVER_RACE_STD_SPEC as spec } from "../hoverRace";
export const parts = (state: unknown): StdPart[] | null => (isHoverRace(state) ? hoverRaceStdParts(state) : null);
