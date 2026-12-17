/**
 * Slipstream's deal for a round (slipstreamRev 1; docs/arcade-standard/slipstream.md): a seed from the level's proved list
 * (slipstreamDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are). Unregistered in the
 * first half: the second half calls `generateSlipstream(gameSeed("slipstream", context), level)` from generatePuzzle.
 */
import type { Level } from "@/lib/levels/levels";
import { slipstreamDealSeed } from "./slipstreamDeal.server";
import type { SlipstreamPuzzleData } from "./slipstream";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateSlipstream(roomSeed: number, level?: Level | null): SlipstreamPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const seed = slipstreamDealSeed(roomSeed, lv);
  return { type: "slipstream", seed, slipstreamRev: 1, ...(lv === "normal" ? {} : { level: lv }) };
}
