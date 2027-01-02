/**
 * Hit Me's deal for a round (hitRev 3 since 2 Jan 2027, hitmeDealV3.server.ts; hitRev 2 from 30 Dec 2026; docs/arcade-standard/hitme.md): a seed from the level's proved list (hitmeDeal.server.ts), so 200
 * is reachable on every dealt round. Server-only (the lists are).
 */
import { dealPinned } from "./dealEra";
import type { Level } from "@/lib/levels/levels";
import { HIT_REV, HIT_REV_DEALT, HIT_REV_QUEUE } from "@/lib/arcade/hitme";
import { hitmeDealSeed } from "./hitmeDeal.server";
import { HITME_DEALS_V3 } from "./hitmeDealV3.server";
import type { HitmePuzzleData } from "./types";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateHitme(roomSeed: number, level?: Level | null): HitmePuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const hitRev = dealPinned("newGamesPrePolish") ? HIT_REV : dealPinned("arcadePreDifficulty") ? HIT_REV_QUEUE : HIT_REV_DEALT;
  const list = HITME_DEALS_V3[lv];
  const seed = hitRev === HIT_REV_DEALT ? list[(roomSeed >>> 0) % list.length]! : hitmeDealSeed(roomSeed, lv);
  return { type: "hitme", seed, hitRev, ...(lv === "normal" ? {} : { level: lv }) };
}
