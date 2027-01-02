/**
 * Swallow the Sun's deal for a round (docs/arcade-standard/swallow.md): a seed from the level's proved list (swallowDeal.server.ts), so 200
 * is reachable on every dealt round. Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { swallowDealSeed } from "./swallowDeal.server";
import { swallow2DealSeed } from "./swallowDeal2.server";
import type { SwallowPuzzleData } from "./types";

/** The puzzle rooms dealt at swallowRev 1 for a random seed; `level` is stored only off Normal. */
export function generateSwallow(roomSeed: number, level?: Level | null): SwallowPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  return { type: "swallow", seed: swallowDealSeed(roomSeed, lv), swallowRev: 1, ...(lv === "normal" ? {} : { level: lv }) };
}

/** The live deal (swallowRev 2, 30 Dec 2026): a seed proved at 200 with the direct stick. */
export function generateSwallow2(roomSeed: number, level?: Level | null): SwallowPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  return { type: "swallow", seed: swallow2DealSeed(roomSeed, lv), swallowRev: 2, ...(lv === "normal" ? {} : { level: lv }) };
}
