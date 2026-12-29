/**
 * Touchdown's deal for a round (docs/arcade-standard/touchdown.md): touchdownRev 2 (22 Dec 2026), a seed from the level's
 * proved list (touchdownDealV2.server.ts), so 200 is reachable on every dealt round. The era pin touchdownPreOneTank
 * deals touchdownRev 1's seeds and stamp as before (touchdownDeal.server.ts). Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { dealPinned } from "./dealEra";
import { touchdownDealSeed } from "./touchdownDeal.server";
import { touchdown2DealSeed } from "./touchdownDealV2.server";
import type { TouchdownPuzzleData } from "./touchdown";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateTouchdown(roomSeed: number, level?: Level | null): TouchdownPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const stored = lv === "normal" ? {} : { level: lv };
  if (dealPinned("touchdownPreOneTank")) return { type: "touchdown", seed: touchdownDealSeed(roomSeed, lv), touchdownRev: 1, ...stored };
  return { type: "touchdown", seed: touchdown2DealSeed(roomSeed, lv), touchdownRev: 2, ...stored };
}
