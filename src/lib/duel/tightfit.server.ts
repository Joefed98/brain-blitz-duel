/**
 * Tight Fit's deal (server only): the walls from the room seed (salted by type), at the room's level, built and proved by
 * lib/arcade/tightfitDeal.ts and stored on the round, the same for every player.
 */
import { dealPinned } from "./dealEra";
import { levelPaceLive } from "./levelPace";
import { dealTightFit } from "@/lib/arcade/tightfitDeal";
import { TIGHT_FIT_REV, TIGHT_FIT_REV_GRACE, TIGHT_FIT_REV_FIRST, type TightFitLevel } from "@/lib/arcade/tightfit";
import type { TightFitPuzzleData } from "./tightfit";

export function generateTightFit(seed: number, level: TightFitLevel = "normal"): TightFitPuzzleData {
  // A Normal deal carries no level (as every game's); the others carry theirs.
  return { type: "tightfit", tightFitRev: dealPinned("newGamesPrePolish") ? TIGHT_FIT_REV_FIRST : levelPaceLive() ? TIGHT_FIT_REV : TIGHT_FIT_REV_GRACE, ...(level !== "normal" ? { level } : {}), seed: seed >>> 0 || 1, walls: dealTightFit(seed, level) };
}
