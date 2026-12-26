/**
 * The Daily Puzzle's squares (Joe's pick A, 25 Dec 2026), as the results page, the shared picture and the shared text
 * draw them: a row a category in one fixed order, five squares a row, 40 points a square. Display only: it reads
 * stored scores and changes none.
 */
import { DAILY_PUZZLE_CATEGORIES } from "@/lib/duel/daily";
import { puzzleInfo } from "@/lib/duel/catalogue";
import type { PuzzleCategory, PuzzleType } from "@/lib/duel/types";

export const SQUARES = 5;
export const SQUARE_POINTS = 40;
/** Six games of 200. */
export const DAILY_PERFECT = 1200;

export type DailyCategory = Exclude<PuzzleCategory, "arcade">;

export interface DailyCategoryRow {
  round: number;
  type: string;
  category: DailyCategory;
  /** Null: missed, or never reached. */
  score: number | null;
}

/** How much of each square is filled, 0 to 1: 92 is 1, 1, 0.3, 0, 0. */
export function squareFills(score: number | null): number[] {
  const s = Math.max(0, Math.min(SQUARES * SQUARE_POINTS, Math.round(score ?? 0)));
  return Array.from({ length: SQUARES }, (_, k) => Math.max(0, Math.min(1, (s - k * SQUARE_POINTS) / SQUARE_POINTS)));
}

/** The rounds as rows in the categories' own order, whatever order the day dealt them in. */
export function dailyCategoryRows(rounds: readonly { round?: number; type: string; score: number | null; missed?: boolean }[]): DailyCategoryRow[] {
  return rounds
    .map((r, i) => ({ round: r.round ?? i + 1, type: r.type, category: puzzleInfo(r.type as PuzzleType).category as DailyCategory, score: r.missed ? null : r.score }))
    .sort((a, b) => DAILY_PUZZLE_CATEGORIES.indexOf(a.category) - DAILY_PUZZLE_CATEGORIES.indexOf(b.category) || a.round - b.round);
}

/**
 * Emoji have no part-filled square, and no pink or teal one, so each category takes one of the six colours that exist as
 * both a square and a circle; a circle is a part-filled square, however full.
 */
const EMOJI: Record<DailyCategory, readonly [string, string]> = {
  word: ["🟦", "🔵"],
  number: ["🟩", "🟢"],
  speed: ["🟧", "🟠"],
  attention: ["🟥", "🔴"],
  pattern: ["🟪", "🟣"],
  logic: ["🟨", "🟡"],
};

export function squaresText(rows: readonly Pick<DailyCategoryRow, "category" | "score">[]): string {
  return rows.map((r) => squareFills(r.score).map((f) => (f === 1 ? EMOJI[r.category][0] : f > 0 ? EMOJI[r.category][1] : "⬛")).join("")).join("\n");
}
