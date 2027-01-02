/**
 * The arcade scoring standard for `hover` (arcadeStandard.ts): its spec (hoverRev 17, the skimming race: distance 150, speed 50
 * against the course's own best run) and a final state's parts; a round on hoverRev 16 (the flight race) keeps its own. A round
 * on hoverRev 10 to 14 reads its own parts from hoverStandardParts (arcadeBandStd.ts), so `parts` is null for it.
 */
import type { StdPart } from "../arcadeStandard";
import { hoverRaceStdParts, isHoverRace } from "../hoverRace";
import { hoverSkimStdParts, isHoverSkim } from "../hoverSkim";

export { HOVER_SKIM_STD_SPEC as spec } from "../hoverSkim";
export const parts = (state: unknown): StdPart[] | null => (isHoverSkim(state) ? hoverSkimStdParts(state) : isHoverRace(state) ? hoverRaceStdParts(state) : null);
