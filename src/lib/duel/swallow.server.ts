/**
 * Swallow the Sun's deal for a round (docs/arcade-standard/swallow.md): a seed from the level's proved list (swallowDeal.server.ts), so 200
 * is reachable on every dealt round. Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { swallowDealSeed } from "./swallowDeal.server";
import type { SwallowPuzzleData } from "./types";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateSwallow(roomSeed: number, level?: Level | null): SwallowPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  return { type: "swallow", seed: swallowDealSeed(roomSeed, lv), swallowRev: 1, ...(lv === "normal" ? {} : { level: lv }) };
}
