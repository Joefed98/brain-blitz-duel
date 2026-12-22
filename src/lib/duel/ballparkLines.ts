/**
 * Ballpark's agreed gameplay (ballparkRev 2, 22 Dec 2026; docs/gameplay/games/numline.md): the same dashes on all three
 * lines of a level, both ends always shown, and no bullseyes, hidden ends or cost for a wild guess. Scored 150 × mean
 * accuracy + 30 for speed × the same accuracy + 20 × the share of the 15 numbers inside the full-credit band.
 * ballparkRev 1 and older rounds keep their own marks, bands and bullseyes. Shared by phone and server, pure.
 */
import type { Level } from "../levels/levels";
import type { NumlineLevelSettings } from "./numlineLevels.server";

/** The stamp (Ballpark's `ballparkRev`). */
export const BALLPARK_REV_LINES = 2;

/* Trial numbers, for Joe's tuning. The clocks are today's (no change agreed). */
export const BALLPARK_LINES_SPEED = 30;
export const BALLPARK_LINES_BAND = 20;
/** Speed is full when all 15 are placed by this time (Expert carries its own, below). */
export const BALLPARK_LINES_FULL_BY_S = 60;
/** Unfinished: up to this for each number placed, by its accuracy, and this much in all for placing close ones early. */
export const BALLPARK_LINES_ITEM = 8;
export const BALLPARK_LINES_EARLY = 10;

/** Agreed: each level's lines and dashes (`marks` divides the line; the dashes are the parts less one). */
export const BALLPARK_LINES_LEVELS: Readonly<Record<Level, NumlineLevelSettings>> = {
  easy: { lines: ["easy-10", "easy-100", "easy-1"], marks: 10, markLabels: true },
  normal: { lines: ["today-1", "today-100", "today-1000"], marks: 10 },
  hard: { lines: ["hard-1", "hard-sym-100", "hard-1000"], marks: 4 },
  expert: { lines: ["expert-10000", "hard-1", "hard-sym-100"], marks: 2, clockS: 75, fullByS: 45 },
};

/** True on a stored Ballpark dealt on ballparkRev 2 or later. */
export function ballparkLinesDealt(puzzle: unknown): boolean {
  const p = puzzle as { type?: string; ballparkRev?: number } | null;
  return !!p && p.type === "numline" && (p.ballparkRev ?? 0) >= BALLPARK_REV_LINES;
}
