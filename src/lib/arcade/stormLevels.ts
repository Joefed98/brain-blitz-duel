/**
 * The Storm's levels as plain data (stormRev 1, Joulz, Dec 2026; docs/arcade-standard/storm.md): moved out of the sim
 * (storm.ts re-exports them, unchanged) in the second half, 18 Dec 2026, so the levels registry (gameLevels.ts) and the
 * level picture read them without loading the sim. No import of game code.
 */
import type { Level } from "@/lib/levels/levels";

/**
 * A level's storm, as plain data (Joe tunes these himself). Pairs are [at STORM 1, at STORM 5]; the storm's stage
 * interpolates between them in whole numbers. Speeds are in 1/256 px a tick, everything else in px or ticks.
 */
export interface StormLevel {
  /** Hits that strike you down. */
  hits: number;
  /** The spark's top speed, px a tick. */
  speed: number;
  /** Ticks between storm events. */
  gap: readonly [number, number];
  /** A bolt's warning, ticks. */
  boltWarn: readonly [number, number];
  /** A bolt's strip width, px (each one ± 8). */
  boltW: readonly [number, number];
  /** Doubled bolts from this storm stage (1-based; 6 = never). */
  doubleFrom: number;
  /** An orange spark's speed (1/256 px a tick) and its edge warning (ticks). */
  orbSpeed: readonly [number, number];
  orbWarn: number;
  /** Several sparks at once from this storm stage. */
  orbsFrom: number;
  /** A ring's warning (ticks), growth (1/256 px a tick) and reach (px, + up to 30). */
  ringWarn: readonly [number, number];
  ringSpeed: readonly [number, number];
  ringMax: readonly [number, number];
  /** Rings from this tick. */
  ringsFrom: number;
  /** Walls from this tick; their speed (1/256 px a tick), gap (px) and the gap marker's warning (ticks). */
  wallsFrom: number;
  wallSpeed: readonly [number, number];
  wallGap: readonly [number, number];
  wallWarn: number;
  /** Lane patterns from this tick; their warning (ticks; rows get 16 more); one safe column from this stage (6 =
   * never; rows always leave two); a second pattern right after the first from this stage. */
  lanesFrom: number;
  lanesWarn: readonly [number, number];
  laneOneFrom: number;
  laneTwinFrom: number;
  /** Closing rings from this tick; warning (ticks), closing speed (1/256 px a tick) and the pocket's radius (px). */
  closeFrom: number;
  closeWarn: readonly [number, number];
  closeSpeed: readonly [number, number];
  closePocket: readonly [number, number];
  /** Sideways sweeps from this tick (they share the walls' speed, gap and warning). */
  sweepsFrom: number;
  /** A close call: within this many px of a threat's edge, never touching it. */
  margin: number;
  /** A gold cell's life, ticks. */
  cellLife: number;
}

export const STORM_LEVELS: Readonly<Record<Level, StormLevel>> = {
  easy: {
    hits: 4, speed: 13, gap: [96, 48], boltWarn: [78, 54], boltW: [30, 46], doubleFrom: 5, orbSpeed: [448, 768], orbWarn: 40, orbsFrom: 3,
    ringWarn: [72, 54], ringSpeed: [640, 896], ringMax: [90, 120], ringsFrom: 600, wallsFrom: 1440, wallSpeed: [448, 640], wallGap: [150, 120], wallWarn: 60,
    lanesFrom: 360, lanesWarn: [84, 62], laneOneFrom: 6, laneTwinFrom: 4,
    closeFrom: 900, closeWarn: [80, 60], closeSpeed: [448, 640], closePocket: [76, 64], sweepsFrom: 1800,
    margin: 16, cellLife: 330,
  },
  normal: {
    hits: 3, speed: 13, gap: [80, 34], boltWarn: [66, 42], boltW: [32, 54], doubleFrom: 3, orbSpeed: [512, 960], orbWarn: 32, orbsFrom: 2,
    ringWarn: [60, 42], ringSpeed: [704, 1024], ringMax: [100, 140], ringsFrom: 480, wallsFrom: 1080, wallSpeed: [512, 832], wallGap: [130, 96], wallWarn: 48,
    lanesFrom: 240, lanesWarn: [82, 60], laneOneFrom: 3, laneTwinFrom: 3,
    closeFrom: 600, closeWarn: [66, 48], closeSpeed: [512, 768], closePocket: [66, 54], sweepsFrom: 1440,
    margin: 12, cellLife: 270,
  },
  hard: {
    hits: 3, speed: 13, gap: [66, 27], boltWarn: [56, 36], boltW: [36, 60], doubleFrom: 2, orbSpeed: [576, 1088], orbWarn: 26, orbsFrom: 2,
    ringWarn: [52, 36], ringSpeed: [768, 1152], ringMax: [110, 150], ringsFrom: 360, wallsFrom: 720, wallSpeed: [576, 960], wallGap: [118, 86], wallWarn: 40,
    lanesFrom: 180, lanesWarn: [76, 54], laneOneFrom: 2, laneTwinFrom: 2,
    closeFrom: 420, closeWarn: [58, 42], closeSpeed: [576, 896], closePocket: [60, 50], sweepsFrom: 960,
    margin: 10, cellLife: 240,
  },
  expert: {
    hits: 2, speed: 13, gap: [56, 23], boltWarn: [48, 32], boltW: [40, 64], doubleFrom: 2, orbSpeed: [640, 1216], orbWarn: 22, orbsFrom: 1,
    ringWarn: [46, 32], ringSpeed: [832, 1216], ringMax: [120, 160], ringsFrom: 240, wallsFrom: 480, wallSpeed: [640, 1088], wallGap: [108, 80], wallWarn: 34,
    lanesFrom: 120, lanesWarn: [68, 48], laneOneFrom: 1, laneTwinFrom: 2,
    closeFrom: 240, closeWarn: [50, 38], closeSpeed: [640, 960], closePocket: [56, 46], sweepsFrom: 600,
    margin: 8, cellLife: 210,
  },
};

/**
 * stormRev 3 (26 Dec 2026): how a level cuts its storm into three of 30 s. The figures above still say what each threat is; a
 * storm's strength picks between their pairs, 0 the first figure and 1000 the second.
 */
export interface StormThree {
  /** Hits that strike you out of a storm (full again at the next). */
  hits: number;
  /** Each storm's strength as it opens and as it ends. */
  power: readonly [readonly [number, number], readonly [number, number], readonly [number, number]];
  /** Ticks between threats, as a share (%) of `gap`. */
  pace: number;
  /** From this strength: doubled bolts, several orange sparks at once, a second lane pattern on the first's heels, a single safe
   * column (over 1000 = never). */
  doubleAt: number;
  orbsAt: number;
  twinAt: number;
  oneAt: number;
  /** The least time a strike cell shows before its strike, ticks. */
  goldLife: number;
}

export const STORM_THREE: Readonly<Record<Level, StormThree>> = {
  easy: { hits: 3, power: [[0, 450], [200, 700], [400, 1000]], pace: 80, doubleAt: 800, orbsAt: 400, twinAt: 650, oneAt: 1001, goldLife: 56 },
  normal: { hits: 2, power: [[0, 500], [250, 750], [450, 1000]], pace: 75, doubleAt: 500, orbsAt: 300, twinAt: 550, oneAt: 550, goldLife: 54 },
  hard: { hits: 2, power: [[100, 600], [300, 800], [500, 1000]], pace: 70, doubleAt: 350, orbsAt: 250, twinAt: 400, oneAt: 350, goldLife: 48 },
  expert: { hits: 1, power: [[100, 600], [300, 800], [500, 1000]], pace: 80, doubleAt: 300, orbsAt: 150, twinAt: 350, oneAt: 100, goldLife: 42 },
};

/**
 * stormRev 4 (2 Jan 2027; docs/arcade-standard/storm.md "stormRev 4"): every level opens calmer and climbs further apart from the next,
 * and a storm forgives more hits. Only Expert still reaches the fiercest figures.
 */
export const STORM_THREE_V4: Readonly<Record<Level, StormThree>> = {
  easy: { hits: 4, power: [[0, 300], [150, 500], [300, 700]], pace: 95, doubleAt: 1001, orbsAt: 400, twinAt: 1001, oneAt: 1001, goldLife: 62 },
  normal: { hits: 3, power: [[0, 350], [200, 650], [400, 950]], pace: 80, doubleAt: 500, orbsAt: 300, twinAt: 550, oneAt: 1001, goldLife: 56 },
  hard: { hits: 3, power: [[0, 400], [250, 700], [450, 1000]], pace: 80, doubleAt: 450, orbsAt: 250, twinAt: 500, oneAt: 600, goldLife: 50 },
  expert: { hits: 2, power: [[0, 450], [250, 800], [500, 1000]], pace: 85, doubleAt: 400, orbsAt: 200, twinAt: 450, oneAt: 500, goldLife: 44 },
};
