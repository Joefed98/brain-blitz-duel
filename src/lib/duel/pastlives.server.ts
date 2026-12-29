/**
 * Past Lives' deal for a round (pastRev 1, 27 Dec 2026; docs/arcade-standard/pastlives.md): a seed from the level's proved list
 * (pastlivesDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { PAST_REV } from "@/lib/arcade/pastlives";
import { pastDealSeed } from "./pastlivesDeal.server";
import type { PastLivesPuzzleData } from "./types";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generatePastLives(roomSeed: number, level?: Level | null): PastLivesPuzzleData {
  const lv: Level = level ?? "normal";
  return { type: "pastlives", seed: pastDealSeed(roomSeed, lv), pastRev: PAST_REV, ...(lv === "normal" ? {} : { level: lv }) };
}
