/**
 * Downhill's deal for a round (downhillRev 6, the race with levels that really differ, 2 Jan 2027; 5, as first built, under the downhillPreLevels pin; 4 under the downhillPreRace pin, 3 under the arcadePreB pin, 2 under sportsPreControls, 1 under
 * sportsPreGameplay; docs/arcade-standard/downhill.md): a seed from the level's proved list (downhillDealV6.server.ts, each with
 * its best run's times; the older stamps' in downhillDealV5, downhillDealV4, downhillDealV3, downhillDealV2 and downhillDeal), so 200 is reachable on every dealt round. Server-only (the
 * lists are). generatePuzzle calls `generateDownhill(gameSeed("downhill", context), level)`.
 */
import type { Level } from "@/lib/levels/levels";
import { DOWNHILL_REV, DOWNHILL_REV_V5, DOWNHILL_REV_V1, DOWNHILL_REV_V2, DOWNHILL_REV_V3, DOWNHILL_REV_V4 } from "@/lib/arcade/downhill";
import { dealPinned } from "./dealEra";
import { downhillDealSeed as downhillDealSeedV1 } from "./downhillDeal.server";
import { downhillDealSeed as downhillDealSeedV2 } from "./downhillDealV2.server";
import { downhill3DealSeed } from "./downhillDealV3.server";
import { downhill4DealSeed } from "./downhillDealV4.server";
import { downhill5DealRow } from "./downhillDealV5.server";
import { downhill6DealRow } from "./downhillDealV6.server";
import { DOWNHILL3_TIME_MS, DOWNHILL4_TIME_MS, DOWNHILL5_TIME_MS, type DownhillPuzzleData } from "./downhill";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateDownhill(roomSeed: number, level?: Level | null): DownhillPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const at = lv === "normal" ? {} : { level: lv };
  if (dealPinned("sportsPreGameplay")) return { type: "downhill", seed: downhillDealSeedV1(roomSeed, lv), downhillRev: DOWNHILL_REV_V1, ...at };
  if (dealPinned("sportsPreControls")) return { type: "downhill", seed: downhillDealSeedV2(lv, roomSeed), downhillRev: DOWNHILL_REV_V2, ...at };
  if (dealPinned("arcadePreB")) return { type: "downhill", seed: downhill3DealSeed(lv, roomSeed), downhillRev: DOWNHILL_REV_V3, ...at, timeLimitMs: DOWNHILL3_TIME_MS };
  if (dealPinned("downhillPreRace")) return { type: "downhill", seed: downhill4DealSeed(lv, roomSeed), downhillRev: DOWNHILL_REV_V4, ...at, timeLimitMs: DOWNHILL4_TIME_MS };
  const was = dealPinned("downhillPreLevels");
  const [seed, ...parAt] = (was ? downhill5DealRow : downhill6DealRow)(lv, roomSeed);
  return { type: "downhill", seed: seed!, downhillRev: was ? DOWNHILL_REV_V5 : DOWNHILL_REV, ...at, parAt, timeLimitMs: DOWNHILL5_TIME_MS };
}
