/**
 * Touchdown's levels as plain data (touchdownRev 1; docs/arcade-standard/touchdown.md "Levels"), for the Games page and
 * the lever picture, so neither loads the sim. A mirror of src/lib/arcade/touchdown.ts TOUCHDOWN_LEVELS: touchdown-check
 * proves the two agree field for field.
 */
export interface TouchdownLevelPlain {
  pads: number;
  padCols: number;
  deckPx: number;
  grav: number;
  thrust: number;
  safeTenths: number;
  tiltQ: number;
  windMin: number;
  windMax: number;
  gustMin: number;
  gustMax: number;
  gustV: number;
  tank: number;
  parFuel: number;
  terrain: 0 | 1 | 2;
}

export const TOUCHDOWN_LEVELS_PLAIN: Readonly<Record<"easy" | "hard" | "expert", TouchdownLevelPlain>> = {
  easy: { pads: 4, padCols: 14, deckPx: 0, grav: 11, thrust: 34, safeTenths: 20, tiltQ: 40, windMin: 0, windMax: 0, gustMin: 0, gustMax: 0, gustV: 0, tank: 480, parFuel: 150, terrain: 0 },
  hard: { pads: 6, padCols: 7, deckPx: 0, grav: 18, thrust: 43, safeTenths: 12, tiltQ: 24, windMin: 400, windMax: 1100, gustMin: 1, gustMax: 2, gustV: 2400, tank: 480, parFuel: 100, terrain: 1 },
  expert: { pads: 6, padCols: 0, deckPx: 72, grav: 25, thrust: 52, safeTenths: 10, tiltQ: 20, windMin: 300, windMax: 1100, gustMin: 1, gustMax: 2, gustV: 2400, tank: 480, parFuel: 90, terrain: 2 },
};

/** Normal, as rooms deal it (the picture's yardstick). */
export const TOUCHDOWN_NORMAL_PLAIN: TouchdownLevelPlain = { pads: 5, padCols: 10, deckPx: 0, grav: 18, thrust: 41, safeTenths: 15, tiltQ: 32, windMin: 200, windMax: 820, gustMin: 0, gustMax: 1, gustV: 1700, tank: 480, parFuel: 120, terrain: 0 };
