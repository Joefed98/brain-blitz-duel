/**
 * Downhill's deal for a round (downhillRev 1; docs/arcade-standard/downhill.md): a seed from the level's proved list
 * (downhillDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are). Unregistered in the
 * first half: the second half calls `generateDownhill(gameSeed("downhill", context), level)` from generatePuzzle.
 */
import type { Level } from "@/lib/levels/levels";
import { downhillDealSeed } from "./downhillDeal.server";
import type { DownhillPuzzleData } from "./downhill";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateDownhill(roomSeed: number, level?: Level | null): DownhillPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const seed = downhillDealSeed(roomSeed, lv);
  return { type: "downhill", seed, downhillRev: 1, ...(lv === "normal" ? {} : { level: lv }) };
}
