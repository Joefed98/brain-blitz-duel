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

/* ================================ circuitRev 3 (1 Jan 2027) ================================ */

/** circuitRev 3's settings: circuitRev 2's shape and its own. Its `speedEnd` is the speed at the buzzer, `coreFull` the charge for all of Fresh wire. */
export interface Circuit3Level extends CircuitLevel {
  /** The speed 20 seconds from the end (a gentle climb to it, a steep one after). */
  speedRush: number;
  /** The breather after a loop, in ticks. */
  loopWait: number;
  /** Dead squares on the board. */
  dead: number;
  /** Tiles wired for you from the first source. */
  lead: number;
  /** Gold terminals for all of the Gold part, and loop tiles for all of the Loops part. */
  goldFull: number;
  loopFull: number;
}

/** circuitRev 3's one table: every number worth tuning by level (docs/arcade-standard/circuit.md has the players' results on it). */
export const CIRCUIT_LEVELS_V3: Readonly<Record<Level, Circuit3Level>> = {
  easy: { speedStart: 600, speedRush: 800, speedEnd: 1_400, firstWait: 300, relaunchWait: 270, loopWait: 150, sparks: 3, straight: 24, corner: 54, cross: 22, fadeTicks: 420, dead: 1, lead: 5, coreFull: 90, goldFull: 8, loopFull: 96 },
  normal: { speedStart: 750, speedRush: 1_000, speedEnd: 1_900, firstWait: 270, relaunchWait: 250, loopWait: 150, sparks: 3, straight: 27, corner: 54, cross: 19, fadeTicks: 390, dead: 2, lead: 4, coreFull: 100, goldFull: 8, loopFull: 108 },
  hard: { speedStart: 900, speedRush: 1_150, speedEnd: 2_400, firstWait: 240, relaunchWait: 240, loopWait: 135, sparks: 3, straight: 30, corner: 53, cross: 17, fadeTicks: 360, dead: 3, lead: 4, coreFull: 110, goldFull: 8, loopFull: 114 },
  expert: { speedStart: 1_050, speedRush: 1_400, speedEnd: 2_900, firstWait: 210, relaunchWait: 220, loopWait: 120, sparks: 3, straight: 33, corner: 52, cross: 15, fadeTicks: 330, dead: 4, lead: 3, coreFull: 120, goldFull: 8, loopFull: 114 },
};
