/**
 * Touchdown's deal for a round (touchdownRev 1; docs/arcade-standard/touchdown.md): a seed from the level's proved list
 * (touchdownDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { touchdownDealSeed } from "./touchdownDeal.server";
import type { TouchdownPuzzleData } from "./touchdown";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateTouchdown(roomSeed: number, level?: Level | null): TouchdownPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const seed = touchdownDealSeed(roomSeed, lv);
  return { type: "touchdown", seed, touchdownRev: 1, ...(lv === "normal" ? {} : { level: lv }) };
}
