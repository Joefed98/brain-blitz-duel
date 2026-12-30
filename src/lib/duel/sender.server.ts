/**
 * Return to Sender's deal for a round (senderRev 2, 30 Dec 2026; docs/arcade-standard/sender.md): a seed from the level's proved
 * list (senderDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are).
 */
import { dealPinned } from "./dealEra";
import type { Level } from "@/lib/levels/levels";
import { SENDER_REV, SENDER_REV_FIRST } from "@/lib/arcade/sender";
import { senderDealSeed } from "./senderDeal.server";
import type { SenderPuzzleData } from "./types";

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generateSender(roomSeed: number, level?: Level | null): SenderPuzzleData {
  const lv: Level = level ?? "normal";
  return { type: "sender", seed: senderDealSeed(roomSeed, lv), senderRev: dealPinned("newGamesPrePolish") ? SENDER_REV_FIRST : SENDER_REV, ...(lv === "normal" ? {} : { level: lv }) };
}
