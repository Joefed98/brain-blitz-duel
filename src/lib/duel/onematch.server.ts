/**
 * One Match's deal (server only): five boards from the room seed (salted by type), at the room's level, built and proved by
 * lib/arcade/onematchDeal.ts and stored on the round, the same for every player. Expert's come from the bank (onematchBank.server.ts).
 */
import { dealPinned } from "./dealEra";
import { levelPaceLive } from "./levelPace";
import { dealOneMatch } from "@/lib/arcade/onematchDeal";
import { ONE_MATCH_REV, ONE_MATCH_REV_CATCH, ONE_MATCH_REV_FIRST, type OneMatchLevel } from "@/lib/arcade/onematch";
import type { OneMatchPuzzleData } from "./onematch";
import { ONE_MATCH_BANK } from "./onematchBank.server";

export function generateOneMatch(seed: number, level: OneMatchLevel = "normal"): OneMatchPuzzleData {
  // A Normal deal carries no level (as every game's); the others carry theirs.
  return { type: "onematch", oneMatchRev: dealPinned("newGamesPrePolish") ? ONE_MATCH_REV_FIRST : levelPaceLive() ? ONE_MATCH_REV : ONE_MATCH_REV_CATCH, ...(level !== "normal" ? { level } : {}), seed: seed >>> 0 || 1, boards: dealOneMatch(seed, level, ONE_MATCH_BANK) };
}
