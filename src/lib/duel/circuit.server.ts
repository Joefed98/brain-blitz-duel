/**
 * Circuit Duel's deal on the server (circuitRev 3 since 1 Jan 2027; docs/arcade-standard/circuit.md). A round stores a seed
 * from its level's proved list (circuit3Deal.server.ts: every seed has a run that scores exactly 200 through the server
 * replay), the stamp, and its level only off Normal. The deal is public: the board, every replacement tile, every terminal
 * and every source come from the seed on the phone and on the server alike, so there is no private half. The stamps before
 * it deal from their own list (circuitDeal.server.ts) under their pins.
 */
import type { Level } from "@/lib/levels/levels";
import { CIRCUIT_REV, CIRCUIT_REV_DEALT, CIRCUIT_REV_WIRE } from "@/lib/arcade/circuit";
import { circuit3DealSeed } from "./circuit3Deal.server";
import { dealPinned } from "./dealEra";
import { circuitDealSeed } from "./circuitDeal.server";
import type { CircuitPuzzleData } from "./circuit";

/** A round's puzzle from the room's own seed (rooms: the room seed salted by game; practice: a fresh random seed). */
export function generateCircuit(seed: number, level: Level = "normal"): CircuitPuzzleData {
  const old = dealPinned("joulzPreDec22") ? CIRCUIT_REV : dealPinned("circuitPreSplit") ? CIRCUIT_REV_WIRE : null;
  return { type: "circuit", seed: old ? circuitDealSeed(seed, level) : circuit3DealSeed(seed, level), circuitRev: old ?? CIRCUIT_REV_DEALT, ...(level === "normal" ? {} : { level }) };
}
