/**
 * Gold Rush's deal for a round (docs/arcade-standard/goldrush.md): goldrushRev 2 (22 Dec 2026), a seed from the level's
 * proved list (goldrushDealV2.server.ts), so 200 is reachable on every dealt round. The era pin goldrushPreDepot deals
 * goldrushRev 1's seeds and stamp as before (goldrushDeal.server.ts). Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { dealPinned } from "./dealEra";
import { goldrushDealSeed } from "./goldrushDeal.server";
import { goldrush2DealSeed } from "./goldrushDealV2.server";
import type { GoldrushPuzzleData } from "./goldrush";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateGoldrush(roomSeed: number, level?: Level | null): GoldrushPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const stored = lv === "normal" ? {} : { level: lv };
  if (dealPinned("goldrushPreDepot")) return { type: "goldrush", seed: goldrushDealSeed(roomSeed, lv), goldrushRev: 1, ...stored };
  return { type: "goldrush", seed: goldrush2DealSeed(roomSeed, lv), goldrushRev: 2, ...stored };
}
