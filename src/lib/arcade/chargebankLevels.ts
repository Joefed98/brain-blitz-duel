/**
 * Charge & Bank's levels as plain data (bankRev 1, Joulz, Dec 2026; docs/arcade-standard/chargebank.md): moved out of the
 * sim (chargebank.ts re-exports them, unchanged) in the second half, 18 Dec 2026, so the levels registry (gameLevels.ts)
 * and the level picture read them without loading the sim. No import of game code.
 */
import type { Level } from "@/lib/levels/levels";

/** A [low, high] range of ticks, drawn evenly. */
export type CbRange = readonly [number, number];

/**
 * A level's rules (plain data). Figures that change over the run go from their `…0` value at the start to their `…1`
 * value at the buzzer on a straight line; a range is drawn evenly from the seed.
 */
export interface CbLevel {
  /** Charge leaked a tick while you hold any. */
  leak0: number;
  leak1: number;
  /** Ticks between warning lights (each cycle's interval is this ×0.9 … ×1.1, fixed for that cycle). */
  pip0: number;
  pip1: number;
  /** Ticks from the third light to the surge: the clutch window. */
  hold0: number;
  hold1: number;
  /** Warnings may fizzle from this tick; the chance (per cent) a warning fizzles, start → buzzer. */
  feintFrom: number;
  feintPct0: number;
  feintPct1: number;
  /** The first calm, and the calm after a surge and after a fizzle (start → buzzer ranges). */
  calmFirst: CbRange;
  calmSurge0: CbRange;
  calmSurge1: CbRange;
  calmFizzle0: CbRange;
  calmFizzle1: CbRange;
  /** Ticks of holding for the multiplier to reach ×6 (it climbs with the square of the time held). */
  multTicks: number;
  /** Banked is full at this total; Biggest deposit at this deposit. */
  bankFull: number;
  depositFull: number;
  /** Banked under pressure is full at this many deposits made under a lit warning light (the near-perfect bot's median). */
  pressureFull: number;
}

/**
 * The four levels. Normal follows the prototype's timings; Easy leaks slower, lights come slower, fewer warnings
 * fizzle and the clutch window is longer; Hard and Expert the other way. Banked and Biggest deposit are full at figures
 * the oracle reaches on every dealt seed (docs/arcade-standard/chargebank.md has the measurements).
 */
export const CB_LEVELS: Readonly<Record<Level, CbLevel>> = {
  easy: {
    leak0: 8, leak1: 11, pip0: 60, pip1: 36, hold0: 26, hold1: 18,
    feintFrom: 24 * 60, feintPct0: 15, feintPct1: 25,
    calmFirst: [210, 270], calmSurge0: [210, 330], calmSurge1: [120, 210], calmFizzle0: [150, 270], calmFizzle1: [90, 180],
    multTicks: 600, bankFull: 28_000, depositFull: 3_700, pressureFull: 9,
  },
  normal: {
    leak0: 12, leak1: 16, pip0: 51, pip1: 27, hold0: 20, hold1: 14,
    feintFrom: 16 * 60, feintPct0: 20, feintPct1: 40,
    calmFirst: [192, 270], calmSurge0: [192, 312], calmSurge1: [90, 168], calmFizzle0: [144, 264], calmFizzle1: [84, 156],
    multTicks: 600, bankFull: 27_000, depositFull: 3_700, pressureFull: 9,
  },
  hard: {
    leak0: 14, leak1: 19, pip0: 44, pip1: 24, hold0: 17, hold1: 12,
    feintFrom: 12 * 60, feintPct0: 30, feintPct1: 45,
    calmFirst: [180, 240], calmSurge0: [168, 276], calmSurge1: [84, 150], calmFizzle0: [126, 228], calmFizzle1: [72, 138],
    multTicks: 600, bankFull: 25_000, depositFull: 3_700, pressureFull: 10,
  },
  expert: {
    leak0: 16, leak1: 22, pip0: 38, pip1: 21, hold0: 14, hold1: 10,
    feintFrom: 8 * 60, feintPct0: 35, feintPct1: 50,
    calmFirst: [168, 222], calmSurge0: [150, 246], calmSurge1: [78, 138], calmFizzle0: [108, 198], calmFizzle1: [66, 126],
    multTicks: 600, bankFull: 24_000, depositFull: 3_700, pressureFull: 10,
  },
};
