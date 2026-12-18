/**
 * The arcade scoring standard for `swerve` (arcadeStandard.ts): its spec (Swerve's comeback, swerveRev 2 since
 * 18 Dec 2026) and its parts (a swerveRev 2 state's; null for the unstamped lane runner, which never had the standard).
 */
import type { StdPart } from "../arcadeStandard";
import { SV_MARK, svStdParts, type SvState } from "../swerve2";

export { SV_STD_SPEC as spec } from "../swerve2";

export function parts(state: unknown): StdPart[] | null {
  return (state as { sv?: number } | null)?.sv === SV_MARK ? svStdParts(state as SvState) : null;
}
