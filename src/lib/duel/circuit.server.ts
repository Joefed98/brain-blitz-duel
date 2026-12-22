/**
 * Circuit Duel's deal on the server (circuitRev 2 since 22 Dec 2026; docs/arcade-standard/circuit.md), the first half: written,
 * unregistered. A round stores a seed from its level's proved list (circuitDeal.server.ts: every seed the oracle took to
 * exactly 200 through the server replay), the stamp, and its level only off Normal. The deal is public: the board, every
 * replacement tile and every source come from the seed on the phone and on the server alike, so there is no private half.
 */
import type { Level } from "@/lib/levels/levels";
import { CIRCUIT_REV, CIRCUIT_REV_DEALT } from "@/lib/arcade/circuit";
import { dealPinned } from "./dealEra";
import { circuitDealSeed } from "./circuitDeal.server";
import type { CircuitPuzzleData } from "./circuit";

/** A round's puzzle from the room's own seed (rooms: the room seed salted by game; practice: a fresh random seed). */
export function generateCircuit(seed: number, level: Level = "normal"): CircuitPuzzleData {
  return { type: "circuit", seed: circuitDealSeed(seed, level), circuitRev: dealPinned("joulzPreDec22") ? CIRCUIT_REV : CIRCUIT_REV_DEALT, ...(level === "normal" ? {} : { level }) };
}
