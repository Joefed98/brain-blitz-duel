/**
 * Colour Flood's 10-wide boards (the Logic redesign, Joe 14 Dec 2026; docs/mockups/logic-galleries round 2): every
 * square is at least 34 px on a phone, so the board is 10 columns wide at every level and grows taller instead:
 * Easy 10 × 10 (today's Easy, unchanged), Normal 10 × 14, Hard 10 × 17, Expert 10 × 24 with stones. A new deal on
 * a new stamp, `floodWideRev 1` (FLOOD_WIDE_REV): Normal, Hard and Expert deal from the proved bank
 * floodWideBank.server.json (scripts/flood-wide-bank.ts), each board's par the exact minimum (the levels' A* proof,
 * floodLevels.server.ts) and, as today's Normal bank, no blind colour cycle floods it within par + 2. The move
 * allowance (par + spare) was re-measured on the new boards (scripts/flood-wide-check.ts reports the bands).
 *
 * Every older stamp deals, replays and grades exactly as before (scripts/flood-wide-check.ts on a fixture recorded on
 * the base commit). Checks written for the boards before pin new deals to them with the `floodPreWide` pin. Shared by
 * phone and server, pure (no imports of game code).
 */
import { dealPinned, setDealPin } from "./dealEra";

/** The stamp: a 10-wide board of the redesign. */
export const FLOOD_WIDE_REV = 1;
export const FLOOD_WIDE_COLS = 10;

export type FloodWideLevel = "normal" | "hard" | "expert";

export interface FloodWideSettings {
  cols: number;
  rows: number;
  colours: number;
  /** Smoothing passes when painting (fewer = more, smaller blobs = a higher par). */
  smooth: number;
  /** The exact minimum's band. */
  par: readonly [number, number];
  /** Stones (never flooded, never needed). */
  blocked: number;
  /** Moves allowed over par. */
  spare: number;
  /** The level's clock (Normal: the game's own 60 s, so the deal stores none). */
  timeMs: number;
}

/**
 * The boards (measured on 10-wide paintings; flood-wide-check --bands-before gives the before figures). The spare
 * keeps each level's share of greedy players who finish about where today's boards had it.
 */
export const FLOOD_WIDE_LEVELS: Readonly<Record<FloodWideLevel, FloodWideSettings>> = {
  normal: { cols: 10, rows: 14, colours: 5, smooth: 2, par: [9, 12], blocked: 0, spare: 6, timeMs: 60_000 },
  hard: { cols: 10, rows: 17, colours: 6, smooth: 1, par: [13, 16], blocked: 0, spare: 5, timeMs: 60_000 },
  expert: { cols: 10, rows: 24, colours: 6, smooth: 1, par: [16, 20], blocked: 10, spare: 4, timeMs: 75_000 },
};

/** No blind colour cycle may flood a dealt board within par + this (today's Normal bank rule, FLOOD_REV2_SPARE_MOVES). */
export const FLOOD_WIDE_CYCLE_SPARE = 2;

/** Checks written for the boards before 14 Dec 2026 deal them (14 × 14 Normal, 12 × 17 Hard, 14 × 24 Expert). */
export function pinFloodPreWide(on: boolean): boolean {
  return setDealPin("floodPreWide", on);
}

/** True while new deals are the 10-wide boards (the live deal). */
export function floodWideDealt(): boolean {
  return !dealPinned("floodPreWide");
}

/** True for a puzzle dealt on the 10-wide boards. */
export function isFloodWide(puzzle: unknown): boolean {
  const p = puzzle as { type?: string; floodWideRev?: number } | null;
  return p?.type === "flood" && (p.floodWideRev ?? 0) >= FLOOD_WIDE_REV;
}
