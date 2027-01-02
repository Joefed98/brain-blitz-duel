/**
 * The arcade scoring standard for `inkbridge` (arcadeStandard.ts): inkRev 22's spec and parts (the pluck, 1 Jan 2027: coins 60,
 * ink saved 54, plucks 55, speed 31), re-exported from the sim, and inkRev 20 and 21's. Older stamps on the standard keep their
 * own readers (revealStdParts.ts, arcadeBandStd.ts), so they have none here.
 */
import type { StdPart, StdSpec } from "../arcadeStandard";
import { inkAnchorParts, INK_V20_STD, INK_V21_STD } from "../inkAnchors";
import type { InkState } from "../inkBridge";
import { INK_V22_STD, inkPluckParts } from "../inkPluck";

export const spec: StdSpec = INK_V22_STD;
export const specFor = (rev: number): StdSpec | null => [INK_V22_STD, INK_V21_STD, INK_V20_STD].find((s) => s.rev === rev) ?? null;
export const parts = (state: InkState): StdPart[] | null =>
  state.rev === INK_V22_STD.rev ? inkPluckParts(state) : state.rev === INK_V20_STD.rev || state.rev === INK_V21_STD.rev ? inkAnchorParts(state) : null;
