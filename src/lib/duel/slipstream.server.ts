/**
 * Slipstream's deal for a round (slipstreamRev 3 with the full-height dive; docs/arcade-standard/slipstream.md): a seed from the level's proved list
 * (slipstreamDeal.server.ts), so 200 is reachable on every dealt round. The
 * lists were built on slipstreamRev 1 and are proved again on 2 (slipstream-v2-check). Server-only (the lists are). Unregistered in the
 * first half: the second half calls `generateSlipstream(gameSeed("slipstream", context), level)` from generatePuzzle.
 */
import type { Level } from "@/lib/levels/levels";
import { SLIPSTREAM_REV, SLIPSTREAM_REV_2, SLIPSTREAM_REV_DEALT } from "@/lib/arcade/slipstream";
import { dealPinned } from "./dealEra";
import { slipstreamDealSeed } from "./slipstreamDeal.server";
import type { SlipstreamPuzzleData } from "./slipstream";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateSlipstream(roomSeed: number, level?: Level | null): SlipstreamPuzzleData {
  const lv: Level = level && level !== "normal" ? level : "normal";
  const seed = slipstreamDealSeed(roomSeed, lv);
  return { type: "slipstream", seed, slipstreamRev: dealPinned("slipstreamPreAgreed") ? SLIPSTREAM_REV : dealPinned("slipstreamPreDive") ? SLIPSTREAM_REV_2 : SLIPSTREAM_REV_DEALT, ...(lv === "normal" ? {} : { level: lv }) };
}
