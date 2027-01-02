/**
 * Roofbound, the lava sprint (flipRev 19): what a level changes. The Captain runs, leaps, slides and charges the same at every level;
 * a level changes how fast the ground carries him, how close together the dangers stand, how many surfaces they shut and how long the
 * cave is. Kept on its own so that a server file can read it without the sim. Whole numbers; speeds in tenths of a metre a second.
 */
export const FR_LEVEL_NAMES = ["easy", "normal", "hard", "expert"] as const;
export type FrLevel = (typeof FR_LEVEL_NAMES)[number];

export interface FrTune {
  /** The way home, in metres. */
  length: number;
  /** What bare rock and rough rock carry him at; at the gun and after a stumble (m/s × 10). */
  rock: number;
  rough: number;
  start: number;
  jog: number;
  /** What crystal carries him at where a vein begins, and where it is at its brightest (m/s × 10). */
  dull: number;
  bright: number;
  /** The space between rows of danger, as a share of Normal's (%). */
  gap: number;
  /** Surfaces a row shuts, of six. */
  shut: number;
  /** How often the way on is two surfaces round and not next door (%). */
  twos: number;
  /** How often a vein runs on under a low bar, and how often one ends in cracked rock (%). */
  bars: number;
  cracked: number;
}

export const FR_LEVELS: Readonly<Record<FrLevel, FrTune>> = {
  easy: { length: 2300, rock: 155, rough: 110, start: 85, jog: 100, dull: 205, bright: 345, gap: 118, shut: 2, twos: 15, bars: 35, cracked: 30 },
  normal: { length: 2420, rock: 170, rough: 120, start: 90, jog: 100, dull: 230, bright: 380, gap: 100, shut: 3, twos: 33, bars: 45, cracked: 32 },
  hard: { length: 2500, rock: 180, rough: 125, start: 95, jog: 105, dull: 245, bright: 405, gap: 96, shut: 3, twos: 42, bars: 50, cracked: 34 },
  expert: { length: 2560, rock: 190, rough: 130, start: 100, jog: 110, dull: 260, bright: 430, gap: 92, shut: 4, twos: 50, bars: 55, cracked: 36 },
};

export const frLevelOf = (v: unknown): FrLevel => ((FR_LEVEL_NAMES as readonly unknown[]).includes(v) ? (v as FrLevel) : "normal");
