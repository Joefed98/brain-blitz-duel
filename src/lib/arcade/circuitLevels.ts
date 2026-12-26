/**
 * Circuit Duel's levels as plain data (circuitRev 1, Joulz, Dec 2026; docs/arcade-standard/circuit.md): moved out of the
 * sim (circuit.ts re-exports them, unchanged) in the second half, 18 Dec 2026, so the levels registry (gameLevels.ts) and
 * the level picture read them without loading the sim. No import of game code.
 */
import type { Level } from "@/lib/levels/levels";

/** One level's settings: plain data, carried in the state from init. */
export interface CircuitLevel {
  /** The pulse's speed at the first tick and at the buzzer, in milli-tiles a second (a straight line between). */
  speedStart: number;
  speedEnd: number;
  /** The first source's countdown, and each new source's after a burn-out, in ticks. */
  firstWait: number;
  relaunchWait: number;
  /** Sparks (lives): the run ends when the last one burns out. */
  sparks: number;
  /** The tile mix in percent (straight + corner + cross = 100). */
  straight: number;
  corner: number;
  cross: number;
  /** A used tile is replaced this many ticks after the pulse first ran through it. */
  fadeTicks: number;
  /** The Wire run part is full at this many fresh tiles. */
  coreFull: number;
}

export const CIRCUIT_LEVELS: Readonly<Record<Level, CircuitLevel>> = {
  easy: { speedStart: 850, speedEnd: 1_600, firstWait: 210, relaunchWait: 150, sparks: 4, straight: 30, corner: 50, cross: 20, fadeTicks: 300, coreFull: 101 },
  normal: { speedStart: 1_000, speedEnd: 2_000, firstWait: 156, relaunchWait: 120, sparks: 3, straight: 36, corner: 50, cross: 14, fadeTicks: 240, coreFull: 120 },
  hard: { speedStart: 1_200, speedEnd: 2_400, firstWait: 126, relaunchWait: 105, sparks: 3, straight: 40, corner: 50, cross: 10, fadeTicks: 210, coreFull: 139 },
  expert: { speedStart: 1_400, speedEnd: 2_800, firstWait: 96, relaunchWait: 90, sparks: 3, straight: 44, corner: 50, cross: 6, fadeTicks: 180, coreFull: 158 },
};

/* ================================ circuitRev 2 (22 Dec 2026) ================================ */

/**
 * circuitRev 2's own table (docs/gameplay/games/circuit.md): every value is a **Trial** one, for Joe's tuning, and this is
 * the one place they stand. They start as circuitRev 1's, but on their own, so tuning them never touches a stored round.
 * `coreFull` is the fresh tiles for all 150 of Fresh wire.
 */
export const CIRCUIT_LEVELS_V2: Readonly<Record<Level, CircuitLevel>> = {
  easy: { speedStart: 850, speedEnd: 1_600, firstWait: 210, relaunchWait: 150, sparks: 4, straight: 30, corner: 50, cross: 20, fadeTicks: 300, coreFull: 101 },
  normal: { speedStart: 1_000, speedEnd: 2_000, firstWait: 156, relaunchWait: 120, sparks: 3, straight: 36, corner: 50, cross: 14, fadeTicks: 240, coreFull: 120 },
  hard: { speedStart: 1_200, speedEnd: 2_400, firstWait: 126, relaunchWait: 105, sparks: 3, straight: 40, corner: 50, cross: 10, fadeTicks: 210, coreFull: 139 },
  expert: { speedStart: 1_400, speedEnd: 2_800, firstWait: 96, relaunchWait: 90, sparks: 3, straight: 44, corner: 50, cross: 6, fadeTicks: 180, coreFull: 158 },
};
