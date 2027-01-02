/**
 * Every number of Meteor's snakeRev 19 (the rush, 31 Dec 2026; docs/arcade-standard/snake.md "snakeRev 19"), in one place.
 * The rules are in meteorRush.ts. A change to any of these after the stamp has been dealt needs a new stamp. Imports nothing
 * but the level's type, so the Games page can read it.
 */
import type { Level } from "@/lib/levels/levels";

/** Points: the stars, worth more the sooner each is reached, and the gold stars. 200 in all. */
export const RUSH_STAR_POINTS = 150;
export const RUSH_GOLD_POINTS = 50;

/** A star's worth the moment it appears, and the least it falls to: one less every tick (a sixtieth of a second). */
export const RUSH_WORTH_MAX = 400;
export const RUSH_WORTH_MIN = 100;
/** A gold star's worth the moment it appears: it falls in a straight line to RUSH_GOLD_MIN as it goes. */
export const RUSH_GOLD_MAX = 800;
export const RUSH_GOLD_MIN = 80;

/** The skim: the head comes to a square right beside a rock, or beside its own tail at least this many squares old. */
export const RUSH_SKIM_OLD = 8;
/** How many squares a skim's burst lasts (each new skim starts it again). */
export const RUSH_SKIM_SQUARES = 7;
/** A burst or a speed lane cuts a square's time to this many per cent, never under RUSH_FAST_MIN ticks. */
export const RUSH_FAST_PCT = 50;
export const RUSH_FAST_MIN = 3;

/** Squares the comet starts with, head included. */
export const RUSH_START_LEN = 8;
/** Turns kept for the squares ahead (one is used a square). */
export const RUSH_TURN_BUFFER = 2;
/** Ticks spent inside a wormhole, so the eye can find the way out. */
export const RUSH_WARP_TICKS = 10;

/** A forgiven crash holds the comet still this long (a turn chosen then is kept). */
export const RUSH_HOLD_TICKS = 60;
/** It keeps this share of the tail, per cent, never under RUSH_KEEP_MIN squares, then this many squares safe from the tail. */
export const RUSH_KEEP_PCT = 50;
export const RUSH_KEEP_MIN = 6;
export const RUSH_SAFE_STEPS = 5;

/** Gold stars: the first about here, then one about every so often, each nudged by up to the jitter (ticks). */
export const RUSH_GOLD_FIRST = 300;
export const RUSH_GOLD_EVERY = 390;
export const RUSH_GOLD_JITTER = 60;

/** Speed lanes on every board: three, one or two of them across. */
export const RUSH_LANES = 3;

export interface MeteorRushLv {
  /** Crashes forgiven. */
  recoveries: number;
  /** Ticks a square at the start and at the quickest, and the stars for each tick quicker. */
  stepStart: number;
  stepMin: number;
  starsPerFaster: number;
  /** Squares a star adds to the tail (a gold star adds none). */
  growth: number;
  /** Rock groups down at the start, then one every `rockEvery` s from `rockFrom` s, `rockMax` groups in all. */
  rocksAtStart: number;
  rockFrom: number;
  rockEvery: number;
  rockMax: number;
  /** How long a rock's shadow shows before it lands (ticks). */
  warn: number;
  /** Wormhole pairs. */
  warps: number;
  /** How long a gold star stays (ticks). */
  goldLife: number;
  /** The worth that fills the stars' part, and the gold stars' part. */
  starsFull: number;
  goldFull: number;
}

export const METEOR_RUSH_LEVELS: Readonly<Record<Level, MeteorRushLv>> = {
  easy: { recoveries: 2, stepStart: 10, stepMin: 7, starsPerFaster: 8, growth: 2, rocksAtStart: 5, rockFrom: 12, rockEvery: 9, rockMax: 9, warn: 180, warps: 2, goldLife: 270, starsFull: 9500, goldFull: 3000 },
  normal: { recoveries: 1, stepStart: 8, stepMin: 5, starsPerFaster: 9, growth: 3, rocksAtStart: 7, rockFrom: 10, rockEvery: 6, rockMax: 14, warn: 150, warps: 3, goldLife: 225, starsFull: 12000, goldFull: 3000 },
  hard: { recoveries: 1, stepStart: 8, stepMin: 5, starsPerFaster: 7, growth: 4, rocksAtStart: 10, rockFrom: 8, rockEvery: 5, rockMax: 17, warn: 120, warps: 3, goldLife: 195, starsFull: 11000, goldFull: 3000 },
  expert: { recoveries: 1, stepStart: 7, stepMin: 4, starsPerFaster: 9, growth: 4, rocksAtStart: 10, rockFrom: 6, rockEvery: 6, rockMax: 20, warn: 100, warps: 3, goldLife: 165, starsFull: 9500, goldFull: 3000 },
};
