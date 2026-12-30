/** Both flight races share the distance and time split. Older survival
 * rounds still use hoverStandardParts in arcadeBandStd.ts. */
import type { StdPart } from "../arcadeStandard";
import { hoverRaceStdParts, isHoverRace } from "../hoverRace";

import { hoverPitchParts, isHoverPitch } from "../hoverPitch";
export { HOVER_PITCH_SPEC as spec } from "../hoverPitch";
export const parts = (state: unknown): StdPart[] | null => isHoverPitch(state) ? hoverPitchParts(state) : (isHoverRace(state) ? hoverRaceStdParts(state) : null);
