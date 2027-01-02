/**
 * Hit Me's deal for a round (hitRev 2 since 30 Dec 2026; docs/arcade-standard/hitme.md): a seed from the level's proved list (hitmeDeal.server.ts), so 200
 * is reachable on every dealt round. Server-only (the lists are).
 */
import { dealPinned } from "./dealEra";
import type { Level } from "@/lib/levels/levels";
import { HIT_REV, HIT_REV_DEALT } from "@/lib/arcade/hitme";
import { hitmeDealSeed } from "./hitmeDeal.server";
import type { HitmePuzzleData } from "./types";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateHitme(roomSeed: number, level?: Level | null): HitmePuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  return { type: "hitme", seed: hitmeDealSeed(roomSeed, lv), hitRev: dealPinned("newGamesPrePolish") ? HIT_REV : HIT_REV_DEALT, ...(lv === "normal" ? {} : { level: lv }) };
}
