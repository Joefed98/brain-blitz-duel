/**
 * Gold Rush's deal for a round (docs/arcade-standard/goldrush.md): goldrushRev 4 (2 Jan 2027, the signed size), a seed
 * from the level's proved list (goldrushDealV4.server.ts), so 200 is reachable on every dealt round. The era pins deal the
 * older stamps' seeds as before: arcadePreDifficulty goldrushRev 3 (goldrushDealV3.server.ts), goldrushPreDeep goldrushRev 2 (goldrushDealV2.server.ts), goldrushPreDepot goldrushRev 1
 * (goldrushDeal.server.ts). Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { dealPinned } from "./dealEra";
import { goldrushDealSeed } from "./goldrushDeal.server";
import { goldrush2DealSeed } from "./goldrushDealV2.server";
import { goldrush3DealSeed } from "./goldrushDealV3.server";
import { goldrush4DealSeed } from "./goldrushDealV4.server";
import type { GoldrushPuzzleData } from "./goldrush";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateGoldrush(roomSeed: number, level?: Level | null): GoldrushPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const stored = lv === "normal" ? {} : { level: lv };
  if (dealPinned("goldrushPreDepot")) return { type: "goldrush", seed: goldrushDealSeed(roomSeed, lv), goldrushRev: 1, ...stored };
  if (dealPinned("goldrushPreDeep")) return { type: "goldrush", seed: goldrush2DealSeed(roomSeed, lv), goldrushRev: 2, ...stored };
  if (dealPinned("arcadePreDifficulty")) return { type: "goldrush", seed: goldrush3DealSeed(roomSeed, lv), goldrushRev: 3, ...stored };
  return { type: "goldrush", seed: goldrush4DealSeed(roomSeed, lv), goldrushRev: 4, ...stored };
}
