/**
 * Flail's deal for a round (docs/arcade-standard/flail.md): a seed from the level's proved list (flailDealV3.server.ts; flailDeal.server.ts on the
 * older stamps), so 200
 * is reachable on every dealt round. Server-only (the lists are).
 */
import { dealPinned } from "./dealEra";
import type { Level } from "@/lib/levels/levels";
import { FLAIL_REV, FLAIL_REV_DEALT, FLAIL_REV_FAIR } from "@/lib/arcade/flail";
import { flailDealSeed } from "./flailDeal.server";
import { flailThrowDealSeed } from "./flailDealV3.server";
import type { FlailPuzzleData } from "./types";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateFlail(roomSeed: number, level?: Level | null): FlailPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const flailRev = dealPinned("newGamesPrePolish") ? FLAIL_REV : dealPinned("flailPreThrow") ? FLAIL_REV_FAIR : FLAIL_REV_DEALT;
  return { type: "flail", seed: (flailRev === FLAIL_REV_DEALT ? flailThrowDealSeed : flailDealSeed)(roomSeed, lv), flailRev, ...(lv === "normal" ? {} : { level: lv }) };
}
