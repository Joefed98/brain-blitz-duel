/** The app's Blockzone puzzle dealt live, as the deal stamps it, for the checks and compare sheets. Not a check. */
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";

export const BLOCKZONE_KEY = "blockzonelive@2";
export const liveBlockzone = (seed: number): PuzzleData =>
  dealOneLive({ type: "blockfall", seed, blockfallRev: 6, speedPar: 1, puzzleScoreRev: 3, noRunZero: 1, level: "normal", timeLimitMs: 93_000 } as unknown as PuzzleData, [[BLOCKZONE_KEY], [BLOCKZONE_KEY]], { field: true, crowd: false, stages: [BLOCKZONE_KEY] });
