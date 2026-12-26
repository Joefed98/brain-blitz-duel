/**
 * The Divide's deal for a round (divideRev 2; docs/arcade-standard/divide.md): a seed from the level's proved list
 * (divideDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { DIVIDE_REV, DIVIDE_REV_DEALT } from "@/lib/arcade/divide";
import { dealPinned } from "./dealEra";
import { divideDealSeed } from "./divideDeal.server";
import type { DividePuzzleData } from "./divide";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateDivide(roomSeed: number, level?: Level | null): DividePuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const seed = divideDealSeed(roomSeed, lv);
  return { type: "divide", seed, divideRev: dealPinned("joulzPreDec22") ? DIVIDE_REV : DIVIDE_REV_DEALT, ...(lv === "normal" ? {} : { level: lv }) };
}
