/**
 * Every Trial number of Meteor's snakeRev 18 (the bright tail and its loops, 22 Dec 2026; docs/gameplay/games/snake.md,
 * docs/arcade-standard/snake.md "snakeRev 18"), in one place. The rules themselves are in snakeLoops.ts. A change to any of
 * these after the stamp has been dealt needs a new stamp. Imports nothing but the level's type, so the Games page can read it.
 */
import type { Level } from "@/lib/levels/levels";

/* ---- Agreed (22 December 2026): not for tuning ---- */

/** Points: standard stars, gold stars and enclosed stars, 200 in all. */
export const LOOP_STAR_POINTS = 140;
export const LOOP_GOLD_POINTS = 40;
/** One point an enclosed star, up to this many a round. */
export const LOOP_ENCLOSE_POINTS = 20;

/* ---- Trial ---- */

/** The bright section: this many cells behind the head may be crossed, on every difficulty (compared with 24 and 36). */
export const LOOP_BRIGHT = 30;
/** Cells the comet starts with, head included. */
export const LOOP_START_LEN = 12;
/** Cells a star adds to the tail, standard or gold, eaten or enclosed. */
export const LOOP_GROWTH = 2;
/** Standard stars for the whole 140 (4 each) and gold stars for the whole 40 (5 each). */
export const LOOP_STARS_FULL = 35;
export const LOOP_GOLDS_FULL = 8;
/** Turns kept for the squares ahead (one is used a step). */
export const LOOP_TURN_BUFFER = 2;
/** The comet is one tick a square faster after this many standard stars, down to its level's quickest. */
export const LOOP_STARS_PER_FASTER = 8;

/**
 * Steps safe from the tail after an empty crossing: the fewest that let the head get clear on every shape a bright section
 * of LOOP_BRIGHT can make. The worst is a ring three squares out all the way round: the third step is on it, the fourth is
 * outside (meteor-loops-check builds it, and searches for a worse one).
 */
export const LOOP_EMPTY_SAFE_STEPS = 3;
/** Steps safe from the tail after a recovery, counted once the comet moves again. */
export const LOOP_RECOVERY_SAFE_STEPS = 6;
/** A recovery holds the comet still this long (a turn chosen then is kept). */
export const LOOP_HOLD_TICKS = 60;
/** A recovery keeps this share of the tail, per cent, and never fewer cells than LOOP_RECOVERY_MIN. */
export const LOOP_RECOVERY_KEEP_PCT = 50;
export const LOOP_RECOVERY_MIN = 6;

/** Single stars on the board, and the standard stars round a group's gold one. */
export const LOOP_SINGLES = 5;
export const LOOP_GROUP_MIN = 3;
export const LOOP_GROUP_MAX = 6;
/** Places a group can be; their order is drawn from the seed. */
export const LOOP_GROUP_SITES = 8;

/** Normal's one wormhole pair: the same two squares on every deal ([row, column]), the first straight ahead of the start. */
export const LOOP_NORMAL_WARPS: readonly (readonly [number, number])[] = [[7, 9], [30, 9]];

/** The meteor shower falls once, at a moment drawn between these (seconds). */
export const LOOP_SHOWER_FROM = 28;
export const LOOP_SHOWER_TO = 36;

export interface SnakeLoopLv {
  /** Crashes forgiven. */
  recoveries: number;
  /** Ticks a square at the start and at the quickest. */
  stepStart: number;
  stepMin: number;
  /** Rocks down at the start, then one every `rockEvery` s from `rockFrom` s, `rockMax` in all (the shower's apart). */
  rocksAtStart: number;
  rockEvery: number;
  rockFrom: number;
  rockMax: number;
  /** Rocks in the shower (0: none). */
  shower: number;
  /** How long a rock's shadow shows before it lands (ticks). */
  warn: number;
  /** Squares kept clear of rocks round a group's gold star (2 is the loop itself, 3 a square of room outside it). */
  access: number;
  /** Wormhole pairs. */
  warps: number;
}

export const SNAKE_LOOP_LEVELS: Readonly<Record<Level, SnakeLoopLv>> = {
  easy: { recoveries: 2, stepStart: 10, stepMin: 8, rocksAtStart: 0, rockEvery: 12, rockFrom: 12, rockMax: 4, shower: 0, warn: 180, access: 3, warps: 0 },
  normal: { recoveries: 1, stepStart: 9, stepMin: 7, rocksAtStart: 0, rockEvery: 6, rockFrom: 8, rockMax: 8, shower: 3, warn: 150, access: 3, warps: 1 },
  hard: { recoveries: 1, stepStart: 8, stepMin: 6, rocksAtStart: 6, rockEvery: 4, rockFrom: 6, rockMax: 14, shower: 4, warn: 120, access: 2, warps: 2 },
  expert: { recoveries: 0, stepStart: 7, stepMin: 5, rocksAtStart: 10, rockEvery: 3, rockFrom: 5, rockMax: 20, shower: 5, warn: 90, access: 2, warps: 3 },
};
