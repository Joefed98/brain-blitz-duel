import type { GameLevels } from "../gameLevels";
import type { Level } from "../levels";

/**
 * Lookout's levels (the Word overhaul, stage 3, 15 Nov 2026; docs/design/game-reviews/word.md). Plain data only: the
 * phone reads it to draw the level switch, the server to deal (src/lib/duel/levels/wordsearch.server.ts) and the bank
 * script to build each level's boards (scripts/word-search-level-bank.ts). Normal is today's game: a 10 × 10 grid, six
 * words in any of the eight directions, a hidden bonus word, 120 s.
 *
 * The bigger levels grow in rows, never columns (Joe, 15 Nov 2026: taller grids, not smaller squares): Hard and Expert
 * keep Normal's ten columns, so their squares are as wide as Normal's.
 */

/** The eight directions as [row step, column step]: across, down, the two down diagonals, then their reverses. */
export const WS_ALL_DIRS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, -1],
  [-1, 1],
];

export interface WordSearchLevelSettings {
  cols: number;
  rows: number;
  /** Listed words to find. */
  words: number;
  /** The directions the hidden words (and the bonus) may run. */
  dirs: readonly (readonly [number, number])[];
  /** Hidden words whose start, one letter short, is also written elsewhere (a false start). */
  decoys: number;
  /** The round's clock, ms (at most 120 s). */
  timeLimitMs: number;
  /**
   * The speed points full when every listed word is found within this many seconds (stored on the puzzle as
   * `speedFullByS`; absent = a third of the clock). Joe (22 Nov 2026, decision 21): Expert's 60 s, so the elite under the
   * human limits reaches 200 on about three boards in ten.
   */
  speedFullByS?: number;
}

const PROOF = { proof: "scripts/wordsearch-levels-check.ts" } as const;

export const WORDSEARCH_LEVEL_SETTINGS: Readonly<Record<Exclude<Level, "normal">, WordSearchLevelSettings>> = {
  easy: { cols: 8, rows: 8, words: 5, dirs: [[0, 1], [1, 0]], decoys: 0, timeLimitMs: 120_000 },
  // D1 (21 Nov 2026; difficulty-spec.md "Lookout"): words to find are the ladder (5, 6, 8, 10) in a grid already at the
  // phone's limit (ten columns), so Hard takes today's Expert size with no false starts and Expert ten words with five.
  hard: { cols: 10, rows: 12, words: 8, dirs: WS_ALL_DIRS, decoys: 0, timeLimitMs: 100_000, speedFullByS: 45 },
  expert: { cols: 10, rows: 12, words: 10, dirs: WS_ALL_DIRS, decoys: 5, timeLimitMs: 90_000, speedFullByS: 60 },
};

export const WORDSEARCH_LEVELS: GameLevels | null = {
  levels: {
    easy: { settings: { ...WORDSEARCH_LEVEL_SETTINGS.easy }, oneSolution: PROOF },
    hard: { settings: { ...WORDSEARCH_LEVEL_SETTINGS.hard }, oneSolution: PROOF },
    expert: { settings: { ...WORDSEARCH_LEVEL_SETTINGS.expert }, oneSolution: PROOF },
  },
};

/** One plain line per level beyond Normal: what changes (the game page, the intro and the help say it). */
export const WORDSEARCH_LEVEL_ABOUT: Partial<Record<Exclude<Level, "normal">, string>> = {
  easy: "Five words, all reading across or down, and most of the message’s spaces set for you.",
  hard: "Eight words that share letters, and fewer of the message’s spaces set for you.",
  expert: "Ten words, no letter counts on the chips, misleading starts, and few of the message’s spaces set.",
};
