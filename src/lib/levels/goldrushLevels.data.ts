/**
 * Gold Rush's levels as plain data (goldrushRev 1; docs/arcade-standard/goldrush.md "Levels"), for the Games page and
 * the lever picture, so neither loads the sim. A mirror of src/lib/arcade/goldrush.ts GOLDRUSH_LEVELS: goldrush-check
 * proves the two agree field for field.
 */
export interface GoldrushLevelPlain {
  cols: number;
  rows: number;
  gems: number;
  rocks: number;
  beetles: number;
  loops: number;
  beetleTicks: number;
  lamp: readonly [number, number, number];
  parLamp: number;
}

export const GOLDRUSH_LEVELS_PLAIN: Readonly<Record<"easy" | "hard" | "expert", GoldrushLevelPlain>> = {
  easy: { cols: 10, rows: 14, gems: 6, rocks: 8, beetles: 0, loops: 0, beetleTicks: 24, lamp: [1320, 1260, 1200], parLamp: 300 },
  hard: { cols: 12, rows: 22, gems: 10, rocks: 22, beetles: 3, loops: 0, beetleTicks: 17, lamp: [1620, 1560, 1500], parLamp: 360 },
  expert: { cols: 12, rows: 26, gems: 12, rocks: 30, beetles: 4, loops: 1, beetleTicks: 15, lamp: [1800, 1680, 1560], parLamp: 360 },
};

/** Normal, as rooms deal it (the picture's yardstick). */
export const GOLDRUSH_NORMAL_PLAIN: GoldrushLevelPlain = { cols: 12, rows: 18, gems: 8, rocks: 14, beetles: 2, loops: 0, beetleTicks: 20, lamp: [1500, 1440, 1380], parLamp: 360 };

/**
 * goldrushRev 2's levels (22 Dec 2026, the surface depot; docs/arcade-standard/goldrush.md "goldrushRev 2"): a mirror of
 * src/lib/arcade/goldrush2.ts GOLDRUSH2_LEVELS (goldrush2-check proves the two agree). `gems` counts the gems worth
 * 1, 3, 5 and 10; `vaults` are the pockets walled in rock, `thick` of them double walled.
 */
export interface Goldrush2LevelPlain {
  rows: number;
  gems: readonly [number, number, number, number];
  rocks: number;
  hung: number;
  routes: number;
  vaults: number;
  thick: number;
  tnt: number;
  crates: number;
  crateTnt: number;
}

export const GOLDRUSH2_LEVELS_PLAIN: Readonly<Record<"easy" | "hard" | "expert", Goldrush2LevelPlain>> = {
  easy: { rows: 28, gems: [14, 18, 16, 14], rocks: 10, hung: 0, routes: 5, vaults: 1, thick: 0, tnt: 5, crates: 3, crateTnt: 2 },
  hard: { rows: 32, gems: [10, 14, 14, 6], rocks: 32, hung: 12, routes: 2, vaults: 5, thick: 2, tnt: 3, crates: 3, crateTnt: 1 },
  expert: { rows: 34, gems: [10, 14, 14, 6], rocks: 42, hung: 16, routes: 1, vaults: 6, thick: 3, tnt: 2, crates: 3, crateTnt: 1 },
};

/** Normal, as rooms deal it. */
export const GOLDRUSH2_NORMAL_PLAIN: Goldrush2LevelPlain = { rows: 30, gems: [12, 16, 16, 10], rocks: 22, hung: 8, routes: 3, vaults: 3, thick: 0, tnt: 3, crates: 3, crateTnt: 1 };

/**
 * goldrushRev 3's levels (23 Dec 2026, the deep dig; docs/arcade-standard/goldrush.md "goldrushRev 3"): a mirror of
 * src/lib/arcade/goldrush2.ts GOLDRUSH3_LEVELS (goldrush3-check proves the two agree). `gems` counts the gems worth
 * 2, 6, 15 and 30.
 */
export const GOLDRUSH3_LEVELS_PLAIN: Readonly<Record<"easy" | "hard" | "expert", Goldrush2LevelPlain>> = {
  easy: { rows: 60, gems: [7, 7, 6, 4], rocks: 16, hung: 0, routes: 3, vaults: 1, thick: 0, tnt: 5, crates: 3, crateTnt: 2 },
  hard: { rows: 90, gems: [7, 7, 6, 3], rocks: 54, hung: 7, routes: 1, vaults: 3, thick: 1, tnt: 3, crates: 3, crateTnt: 1 },
  expert: { rows: 100, gems: [7, 7, 6, 3], rocks: 72, hung: 9, routes: 1, vaults: 3, thick: 1, tnt: 2, crates: 3, crateTnt: 1 },
};

/** Normal, as rooms dealt it. */
export const GOLDRUSH3_NORMAL_PLAIN: Goldrush2LevelPlain = { rows: 80, gems: [7, 7, 6, 4], rocks: 36, hung: 5, routes: 2, vaults: 2, thick: 0, tnt: 3, crates: 3, crateTnt: 1 };

/**
 * goldrushRev 4's levels (2 Jan 2027, the signed size and the difficulty pass): a mirror of GOLDRUSH4_LEVELS
 * (arcade-standard-check proves the two agree). The gems are worth 5, 10, 15 and 25.
 */
export const GOLDRUSH4_LEVELS_PLAIN: Readonly<Record<"easy" | "hard" | "expert", Goldrush2LevelPlain>> = {
  easy: { ...GOLDRUSH3_LEVELS_PLAIN.easy, gems: [12, 8, 5, 4] },
  hard: { ...GOLDRUSH3_LEVELS_PLAIN.hard, gems: [7, 6, 5, 5] },
  expert: { ...GOLDRUSH3_LEVELS_PLAIN.expert, gems: [4, 5, 6, 6] },
};

/** Normal, as rooms deal it. */
export const GOLDRUSH4_NORMAL_PLAIN: Goldrush2LevelPlain = { ...GOLDRUSH3_NORMAL_PLAIN, gems: [9, 8, 5, 4] };
