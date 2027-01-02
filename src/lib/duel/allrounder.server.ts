/**
 * All-Rounder's deal for a round (rounderRev 1; docs/arcade-standard/allrounder.md): a seed from the level's proved list
 * (allrounderDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { ROUNDER_REV } from "@/lib/arcade/allrounder";
import { allrounderDealSeed } from "./allrounderDeal.server";
import type { AllrounderPuzzleData } from "./types";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateAllrounder(roomSeed: number, level?: Level | null): AllrounderPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  return { type: "allrounder", seed: allrounderDealSeed(roomSeed, lv), rounderRev: ROUNDER_REV, ...(lv === "normal" ? {} : { level: lv }) };
}
