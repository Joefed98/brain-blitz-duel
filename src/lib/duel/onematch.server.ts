/**
 * One Match's deal (server only): five boards from the room seed (salted by type), at the room's level, built and proved by
 * lib/arcade/onematchDeal.ts and stored on the round, the same for every player.
 */
import { dealOneMatch } from "@/lib/arcade/onematchDeal";
import { ONE_MATCH_REV, type OneMatchLevel } from "@/lib/arcade/onematch";
import type { OneMatchPuzzleData } from "./onematch";

export function generateOneMatch(seed: number, level: OneMatchLevel = "normal"): OneMatchPuzzleData {
  // A Normal deal carries no level (as every game's); the others carry theirs.
  return { type: "onematch", oneMatchRev: ONE_MATCH_REV, ...(level !== "normal" ? { level } : {}), seed: seed >>> 0 || 1, boards: dealOneMatch(seed, level) };
}
