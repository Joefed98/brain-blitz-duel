/**
 * The arcade scoring standard for `swerve` (arcadeStandard.ts): its spec (Swerve's comeback, swerveRev 2 since
 * 18 Dec 2026) and its parts (a swerveRev 2 state's; null for the unstamped lane runner, which never had the standard).
 */
import type { StdPart } from "../arcadeStandard";
import { SV_MARK, SWERVE_REV_COMEBACK, svStdParts, type SvState } from "../swerve2";

export { SV_STD_SPEC_V5 as spec } from "../swerve2";

/** The first stamp on the standard: rev 2 (the comeback); rev 3 (the busy field, 19 Dec 2026) keeps its parts, rev 4
 * (22 Dec 2026) keeps their weights on new targets; rev 5 (26 Dec 2026, live) weighs near misses and the Lance more. */
export const from = SWERVE_REV_COMEBACK;

export function parts(state: unknown): StdPart[] | null {
  return (state as { sv?: number } | null)?.sv === SV_MARK ? svStdParts(state as SvState) : null;
}
