/**
 * Downhill's deal for a round (downhillRev 2, the agreed gameplay, 22 Dec 2026; 1 under the sportsPreGameplay pin; docs/arcade-standard/downhill.md): a seed from the level's proved list
 * (downhillDealV2.server.ts; downhillRev 1's in downhillDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are). generatePuzzle
 * calls `generateDownhill(gameSeed("downhill", context), level)`.
 */
import type { Level } from "@/lib/levels/levels";
import { DOWNHILL_REV, DOWNHILL_REV_V1 } from "@/lib/arcade/downhill";
import { dealPinned } from "./dealEra";
import { downhillDealSeed as downhillDealSeedV1 } from "./downhillDeal.server";
import { downhillDealSeed } from "./downhillDealV2.server";
import type { DownhillPuzzleData } from "./downhill";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateDownhill(roomSeed: number, level?: Level | null): DownhillPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const pre = dealPinned("sportsPreGameplay");
  const seed = pre ? downhillDealSeedV1(roomSeed, lv) : downhillDealSeed(lv, roomSeed);
  return { type: "downhill", seed, downhillRev: pre ? DOWNHILL_REV_V1 : DOWNHILL_REV, ...(lv === "normal" ? {} : { level: lv }) };
}
