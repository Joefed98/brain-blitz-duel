/**
 * One Bolt's deal for a round (boltRev 2; docs/arcade-standard/onebolt.md): a seed from the level's proved list (oneboltDeal2.server.ts), so 200
 * is reachable on every dealt round. Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { BOLT_REV_DEALT } from "@/lib/arcade/onebolt";
import { dealPinned } from "./dealEra";
import { oneboltDealSeed } from "./oneboltDeal.server";
import { onebolt2DealSeed } from "./oneboltDeal2.server";
import type { OneboltPuzzleData } from "./types";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateOnebolt(roomSeed: number, level?: Level | null): OneboltPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  if (dealPinned("actionPreFeel")) return { type: "onebolt", seed: oneboltDealSeed(roomSeed, lv), boltRev: 1, ...(lv === "normal" ? {} : { level: lv }) };
  return { type: "onebolt", seed: onebolt2DealSeed(roomSeed, lv), boltRev: BOLT_REV_DEALT, ...(lv === "normal" ? {} : { level: lv }) };
}
