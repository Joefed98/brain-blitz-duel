/**
 * The arcade scoring standard for `swerve` (arcadeStandard.ts): its spec (swerveRev 6 and 7, the space race, since 31 Dec 2026:
 * course 150, time 50) and its parts (a race state's, or a swerveRev 2 to 5 rock field's; null for the unstamped lane
 * runner, which never had the standard).
 */
import type { StdPart } from "../arcadeStandard";
import { SV_MARK, SWERVE_REV_COMEBACK, svStdParts, type SvState } from "../swerve2";
import { isSvrState, svrStdParts } from "../swerveRace";

export { SVR_STD_SPEC as spec } from "../swerveRace";

/** The first stamp on the standard: rev 2 (the comeback); rev 3 (the busy field, 19 Dec 2026) keeps its parts, rev 4
 * (22 Dec 2026) keeps their weights on new targets; rev 5 (26 Dec 2026) weighs near misses and the Lance more; rev 6 and 7 are the race. */
export const from = SWERVE_REV_COMEBACK;

export function parts(state: unknown): StdPart[] | null {
  if (isSvrState(state)) return svrStdParts(state);
  return (state as { sv?: number } | null)?.sv === SV_MARK ? svStdParts(state as SvState) : null;
}
