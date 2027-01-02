/**
 * The Storm's deal for a round (stormRev 4 since 2 Jan 2027; docs/arcade-standard/storm.md): a seed from the level's proved list
 * (stormDealV4.server.ts; stormThreeDeal.server.ts and stormDeal.server.ts for the older revisions), so 200 is reachable on every dealt round. Server-only (the lists are). Unregistered in the
 * first half: the second half calls `generateStorm(gameSeed("storm", context), level)` from generatePuzzle.
 */
import type { Level } from "@/lib/levels/levels";
import { STORM_REV, STORM_REV_KINDER, STORM_REV_SURVIVAL, STORM_REV_THREE } from "@/lib/arcade/storm";
import { dealPinned } from "./dealEra";
import { stormDealSeed } from "./stormDeal.server";
import { stormV4DealSeed } from "./stormDealV4.server";
import { stormThreeDealSeed } from "./stormThreeDeal.server";
import type { StormPuzzleData } from "./storm";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateStorm(roomSeed: number, level?: Level | null): StormPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const stormRev = dealPinned("joulzPreDec22") ? STORM_REV : dealPinned("stormPreThree") ? STORM_REV_SURVIVAL : dealPinned("arcadePreDifficulty") ? STORM_REV_THREE : STORM_REV_KINDER;
  const seed = stormRev === STORM_REV_KINDER ? stormV4DealSeed(roomSeed, lv) : stormRev === STORM_REV_THREE ? stormThreeDealSeed(roomSeed, lv) : stormDealSeed(roomSeed, lv);
  return { type: "storm", seed, stormRev, ...(lv === "normal" ? {} : { level: lv }) };
}
