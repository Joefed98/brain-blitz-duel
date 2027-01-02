/**
 * Forage `wordHuntRev 7` (the Word gameplay build, 22 Dec 2026, docs/gameplay/games/wordhunt.md), shared by the phone and
 * the server, pure.
 *
 * - The board has a target. A word is worth its tiles' printed values, ×1.5 at six letters and ×2 from seven, doubled by
 *   the gold tile. Reaching the target is the finish, and the time it was reached is banked.
 * - Play goes on for coverage: 20 points for lighting enough different tiles, counted up to the buzzer.
 * - A trace that is no word, a repeat or a cancelled trace earns nothing and costs nothing.
 *
 * The answer is every word with its trace ("WORD:1-2-3"), newest first, as on the stamps before.
 */
import type { Level } from "@/lib/levels/levels";
import type { PuzzleInstructions } from "../instructions";
import type { WordHuntPuzzleData } from "../types";
import { FORAGE_GOLD_MULT, forageLit, forageTileValue } from "../wordRedesign";
import { PLAY_SCORE, playScoreHelp } from "./score";

/**
 * Trial (Joe's tuning): each level's shortest word, the target as a number of the board's average everyday words, the
 * tiles that earn all of the coverage points (of 36), the clock and the full-speed time. `rare`: tiles worth 4 or more on
 * the board (`edge`: of them on its outside); `rareShare`: at most this share of its everyday words use one.
 */
export const FORAGE_PLAY: Readonly<
  Record<Level, { minLength: number; targetWords: number; lightFor: number; rare: number; edge: number; rareShare: number; timeLimitMs: number; fullByMs: number }>
> = {
  easy: { minLength: 3, targetWords: 12, lightFor: 27, rare: 0, edge: 0, rareShare: 1, timeLimitMs: 120_000, fullByMs: 50_000 },
  normal: { minLength: 4, targetWords: 10, lightFor: 27, rare: 3, edge: 0, rareShare: 1, timeLimitMs: 100_000, fullByMs: 45_000 },
  hard: { minLength: 5, targetWords: 7, lightFor: 25, rare: 4, edge: 3, rareShare: 1, timeLimitMs: 80_000, fullByMs: 45_000 },
  expert: { minLength: 5, targetWords: 7, lightFor: 24, rare: 4, edge: 3, rareShare: 0.35, timeLimitMs: 75_000, fullByMs: 45_000 },
};
/**
 * The level pace's targets (paceRev 1, 2 Jan 2027, levelPace.ts): each board's own target times this. Hard and Expert asked
 * for no more than Normal; now every level takes a good player longer.
 */
export const FORAGE_PACE_TARGET: Readonly<Record<Level, number>> = { easy: 0.9, normal: 1.4, hard: 1.7, expert: 2.1 };
/** Long words: from six letters ×1.5 (a half rounds up), from seven ×2. */
export const FORAGE_PLAY_LONG = { from: 6, times: 1.5, doubleFrom: 7, double: 2 } as const;

/** A traced word's worth. */
export function forageWorth(grid: readonly string[], path: readonly number[], golden: number | null | undefined): { value: number; letters: number; long: number; gold: boolean } {
  const letters = path.reduce((sum, cell) => sum + forageTileValue(grid[cell]), 0);
  const length = path.reduce((n, cell) => n + (grid[cell] ?? "").length, 0);
  const long = length >= FORAGE_PLAY_LONG.doubleFrom ? FORAGE_PLAY_LONG.double : length >= FORAGE_PLAY_LONG.from ? FORAGE_PLAY_LONG.times : 1;
  const gold = typeof golden === "number" && path.includes(golden);
  return { value: Math.ceil(letters * long) * (gold ? FORAGE_GOLD_MULT : 1), letters, long, gold };
}

/** The coverage points for `lit` tiles: all of them from the board's mark, evenly below it. */
export const forageCoverage = (p: Pick<WordHuntPuzzleData, "lightFor">, lit: number): number => PLAY_SCORE.skill * Math.min(1, lit / Math.max(1, p.lightFor ?? 1));

export interface ForageTally {
  value: number;
  lit: number;
  /** The board's target is met. */
  reached: boolean;
}

export function forageTally(p: WordHuntPuzzleData, paths: readonly (readonly number[])[]): ForageTally {
  const value = paths.reduce((sum, path) => sum + forageWorth(p.grid, path, p.golden).value, 0);
  return { value, lit: forageLit(paths).size, reached: value >= (p.target ?? Infinity) };
}

const N = FORAGE_PLAY.normal;
const H = FORAGE_PLAY.hard;
const X = FORAGE_PLAY.expert;

/** The round intro's score line. */
export const FORAGE_PLAY_INTRO = "Reach the target with words; bonuses for speed and for tiles lit. Up to {max}.";

/** The "?" help and the round intro (wordHuntRev 7). */
export const FORAGE_PLAY_INSTRUCTIONS: PuzzleInstructions = {
  goal: "Reach the target, then light the tiles.",
  how: [
    { action: "Drag or tap", detail: `through touching letters. Words are ${N.minLength}+ letters (${FORAGE_PLAY.easy.minLength}+ on Easy, ${H.minLength}+ on Hard and Expert); plurals count.` },
    { action: "Letters are worth their number.", detail: "Six letters pay ×1.5, seven or more ×2, and the gold tile doubles the word." },
    { action: "Reach the target", detail: "and your time is banked. Keep going: dark tiles light when a word uses them." },
    { action: "Let go to enter a word,", detail: "or tap the word under the board. Its worth shows there first.", helpOnly: true },
    { action: "Each word counts once.", detail: "A repeat, by any route, pays nothing and lights nothing. A wrong word costs only time.", helpOnly: true },
    { action: "Diagonals count.", detail: "Don’t reuse a tile in one word.", helpOnly: true },
    { action: "Tapping the last letter again", detail: "takes it off the word.", helpOnly: true },
    { action: "Words are checked", detail: "against a standard British English dictionary.", helpOnly: true },
    {
      action: "Levels:",
      detail: `Easy counts three-letter words, ${FORAGE_PLAY.easy.timeLimitMs / 1000} seconds; Hard only words of five letters or more, with rare letters round the edge, ${H.timeLimitMs / 1000} seconds; Expert the same with fewer words through those letters, ${X.timeLimitMs / 1000} seconds.`,
      helpOnly: true,
    },
  ],
  score: playScoreHelp({
    finish: "reach the target",
    levels: FORAGE_PLAY,
    what: "reach it",
    skill: { label: "Coverage", how: `all of it for ${N.lightFor} of the 36 tiles lit by the end (${H.lightFor} on Hard, ${X.lightFor} on Expert), less in proportion below that` },
    unfinished: "your word value against the target",
  }),
};
