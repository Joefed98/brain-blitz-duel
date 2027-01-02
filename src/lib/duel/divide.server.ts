/**
 * The Divide's deal for a round (divideRev 3 since 1 Jan 2027; docs/arcade-standard/divide.md): one of the level's 1,000
 * proved boards (divide3Deal.server.ts), so 200 is reachable on every dealt round. Stamps 1 and 2 dealt from their own lists
 * (divideDeal.server.ts) and still do under their pins. Server-only (the lists are).
 */
import type { Level } from "@/lib/levels/levels";
import { DIVIDE_REV, DIVIDE_REV_DEALT, DIVIDE_REV_DEEP } from "@/lib/arcade/divide";
import { dealPinned } from "./dealEra";
import { divide3DealSeed } from "./divide3Deal.server";
import { divideDealSeed } from "./divideDeal.server";
import type { DividePuzzleData } from "./divide";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateDivide(roomSeed: number, level?: Level | null): DividePuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const divideRev = dealPinned("joulzPreDec22") ? DIVIDE_REV : dealPinned("dividePreCage") ? DIVIDE_REV_DEEP : DIVIDE_REV_DEALT;
  const seed = divideRev === DIVIDE_REV_DEALT ? divide3DealSeed(roomSeed, lv) : divideDealSeed(roomSeed, lv);
  return { type: "divide", seed, divideRev, ...(lv === "normal" ? {} : { level: lv }) };
}
