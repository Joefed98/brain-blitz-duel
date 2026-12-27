/**
 * Flail's deal for a round (docs/arcade-standard/flail.md): a seed from the level's proved list (flailDeal.server.ts), so 200
 * is reachable on every dealt round. Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { flailDealSeed } from "./flailDeal.server";
import type { FlailPuzzleData } from "./types";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateFlail(roomSeed: number, level?: Level | null): FlailPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  return { type: "flail", seed: flailDealSeed(roomSeed, lv), flailRev: 1, ...(lv === "normal" ? {} : { level: lv }) };
}
