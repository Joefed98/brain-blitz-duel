/**
 * Practice without a clock ("No clock", 25 Dec 2026; docs/build-dec-2026/no-clock/README.md): which puzzles offer it and
 * the round's own limit. Small and shared by the phone and the server; the rules that keep a no-clock round out of every
 * best, board, rating, challenge and reward are the server's (noClock.server.ts).
 */
import type { PuzzleData, PuzzleType } from "./types";

/**
 * The puzzles that can be played with no clock (Joe's signed plan, "Which puzzles qualify"): the ones still a puzzle with
 * all the time in the world. scripts/no-clock-grade-check.ts proves every one solves at every level after 23 hours.
 * Left out: the eight Speed games, Common Ground, Three Cups and Landing Lights (the clock is the game), and, for later,
 * Word Thief and Minefield. Never an arcade game.
 */
export const NO_CLOCK_TYPES: readonly PuzzleType[] = [
  // Attention
  "spotdiff", "bomb", "pairmatch", "maze",
  // Word
  "wordsmith", "tilegrid", "wordslide", "wordsearch", "letterwheel", "strikeout", "swapword", "wordhunt",
  // Number
  "balance", "target", "numpyramid", "checkout", "kakuro", "numline",
  // Pattern
  "unblock", "blockparty", "flow", "iceslide", "push", "gravity", "blueprint", "untangle", "rings", "laser", "pipes", "trio",
  // Logic
  "sudoku", "tower", "nonogram", "tents", "shikaku", "lightup", "balltrack", "trail", "fences", "fillomino", "bridges",
  "queens", "roundtrip", "tubes", "safe", "flood", "codebreaker",
];

const OFFERED: ReadonlySet<string> = new Set(NO_CLOCK_TYPES);

/** True when a game's page offers "No clock". */
export const offersNoClock = (type: string | null | undefined): boolean => !!type && OFFERED.has(type);

/** A no-clock round's own limit, set on the deal: a day, so no move is ever late. Never a level's setting. */
export const NO_CLOCK_LIMIT_MS = 24 * 60 * 60 * 1000;

/** The time a no-clock round took, as its end shows it: "7:45", and past an hour "1 h 5 min". */
export function noClockTime(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 3600) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
}

/** One line of the end sheet: "Slips" and "2". */
export interface NoClockFact {
  label: string;
  value: string;
}

export interface NoClockResult {
  /** The full puzzle, answer and all: the round is over, and the deal is spent. */
  puzzle: PuzzleData;
  /** The grader's own word: a correct finish or not. */
  solved: boolean;
  tookMs: number;
  /** "You took", then the game's own figure where it has one. */
  facts: NoClockFact[];
  /** The player's answer as the grader reads it (the reveal's own-work half). */
  answer: string;
  /** What the game's answer view reads of its round, with every score taken out (JSON text). */
  extraJson: string | null;
}
