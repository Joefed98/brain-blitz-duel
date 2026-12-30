/**
 * Tight Fit's deal (server only): the walls from the room seed (salted by type), at the room's level, built and proved by
 * lib/arcade/tightfitDeal.ts and stored on the round, the same for every player.
 */
import { dealTightFit } from "@/lib/arcade/tightfitDeal";
import { TIGHT_FIT_REV, type TightFitLevel } from "@/lib/arcade/tightfit";
import { perfectPuzzlesBLive } from "./perfectPuzzlesB";
import type { TightFitPuzzleData } from "./tightfit";

export function generateTightFit(seed: number, level: TightFitLevel = "normal"): TightFitPuzzleData {
  const tightFitRev = perfectPuzzlesBLive() ? TIGHT_FIT_REV : 1;
  return { type: "tightfit", tightFitRev, ...(level !== "normal" ? { level } : {}), seed: seed >>> 0 || 1, walls: dealTightFit(seed, level) };
}
