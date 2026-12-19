/**
 * Gold Rush's deal for a round (goldrushRev 1; docs/arcade-standard/goldrush.md): a seed from the level's proved list
 * (goldrushDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { goldrushDealSeed } from "./goldrushDeal.server";
import type { GoldrushPuzzleData } from "./goldrush";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateGoldrush(roomSeed: number, level?: Level | null): GoldrushPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const seed = goldrushDealSeed(roomSeed, lv);
  return { type: "goldrush", seed, goldrushRev: 1, ...(lv === "normal" ? {} : { level: lv }) };
}
