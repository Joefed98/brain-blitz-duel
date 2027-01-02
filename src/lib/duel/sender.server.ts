/**
 * Return to Sender's deal for a round (senderRev 3, 1 Jan 2027; docs/arcade-standard/sender.md): a seed from the level's proved
 * list (senderVolleyDeal.server.ts; senderRev 1 and 2's is senderDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are).
 */
import { dealPinned } from "./dealEra";
import type { Level } from "@/lib/levels/levels";
import { SENDER_REV, SENDER_REV_FIRST, SENDER_REV_SECOND } from "@/lib/arcade/sender";
import { senderDealSeed } from "./senderDeal.server";
import { senderVolleyDealSeed } from "./senderVolleyDeal.server";
import type { SenderPuzzleData } from "./types";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateSender(roomSeed: number, level?: Level | null): SenderPuzzleData {
  const lv: Level = level ?? "normal";
  const at = lv === "normal" ? {} : { level: lv };
  // Checks written for the older stamps pin these.
  if (dealPinned("newGamesPrePolish") || dealPinned("senderPreVolley")) return { type: "sender", seed: senderDealSeed(roomSeed, lv), senderRev: dealPinned("newGamesPrePolish") ? SENDER_REV_FIRST : SENDER_REV_SECOND, ...at };
  return { type: "sender", seed: senderVolleyDealSeed(roomSeed, lv), senderRev: SENDER_REV, ...at };
}
