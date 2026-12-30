/**
 * The arcade scoring standard for `inkbridge` (arcadeStandard.ts): inkRev 20's spec and parts (six anchor puzzles, 26 Dec
 * 2026: coins 120, ink 48, speed 32), re-exported from the sim. Older stamps on the standard keep their own readers
 * (revealStdParts.ts, arcadeBandStd.ts), so they have none here.
 */
import type { StdPart, StdSpec } from "../arcadeStandard";
import { inkAnchorParts, INK_V20_STD, INK_V21_STD } from "../inkAnchors";
import type { InkState } from "../inkBridge";

export const spec: StdSpec = INK_V21_STD;
export const specFor = (rev: number): StdSpec | null => (rev === INK_V21_STD.rev ? INK_V21_STD : rev === INK_V20_STD.rev ? INK_V20_STD : null);
export const parts = (state: InkState): StdPart[] | null => (state.rev === INK_V20_STD.rev || state.rev === INK_V21_STD.rev ? inkAnchorParts(state) : null);
