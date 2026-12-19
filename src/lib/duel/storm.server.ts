/**
 * The Storm's deal for a round (stormRev 1; docs/arcade-standard/storm.md): a seed from the level's proved list
 * (stormDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are). Unregistered in the
 * first half: the second half calls `generateStorm(gameSeed("storm", context), level)` from generatePuzzle.
 */
import type { Level } from "@/lib/levels/levels";
import { stormDealSeed } from "./stormDeal.server";
import type { StormPuzzleData } from "./storm";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateStorm(roomSeed: number, level?: Level | null): StormPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const seed = stormDealSeed(roomSeed, lv);
  return { type: "storm", seed, stormRev: 1, ...(lv === "normal" ? {} : { level: lv }) };
}
