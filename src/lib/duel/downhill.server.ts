/**
 * Downhill's deal for a round (downhillRev 3, the long mountain, 23 Dec 2026; 2 under the sportsPreControls pin, 1 under
 * sportsPreGameplay; docs/arcade-standard/downhill.md): a seed from the level's proved list (downhillDealV3.server.ts;
 * the older stamps' in downhillDealV2 and downhillDeal), so 200 is reachable on every dealt round. Server-only (the
 * lists are). generatePuzzle calls `generateDownhill(gameSeed("downhill", context), level)`.
 */
import type { Level } from "@/lib/levels/levels";
import { DOWNHILL_REV, DOWNHILL_REV_V1, DOWNHILL_REV_V2 } from "@/lib/arcade/downhill";
import { dealPinned } from "./dealEra";
import { downhillDealSeed as downhillDealSeedV1 } from "./downhillDeal.server";
import { downhillDealSeed as downhillDealSeedV2 } from "./downhillDealV2.server";
import { downhill3DealSeed } from "./downhillDealV3.server";
import { DOWNHILL3_TIME_MS, type DownhillPuzzleData } from "./downhill";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateDownhill(roomSeed: number, level?: Level | null): DownhillPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const at = lv === "normal" ? {} : { level: lv };
  if (dealPinned("sportsPreGameplay")) return { type: "downhill", seed: downhillDealSeedV1(roomSeed, lv), downhillRev: DOWNHILL_REV_V1, ...at };
  if (dealPinned("sportsPreControls")) return { type: "downhill", seed: downhillDealSeedV2(lv, roomSeed), downhillRev: DOWNHILL_REV_V2, ...at };
  return { type: "downhill", seed: downhill3DealSeed(lv, roomSeed), downhillRev: DOWNHILL_REV, ...at, timeLimitMs: DOWNHILL3_TIME_MS };
}
