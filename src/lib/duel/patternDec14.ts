/**
 * The Pattern redesign (14 Dec 2026, Joe's signed-off gallery, draft PR #720, round 4).
 *
 * Every Pattern game whose play, deal or grading changes in the redesign moves up one stamp above what it is dealt
 * today. Look-only games have no entry. Each entry names the one rule its stamp changes; older stamps deal, grade,
 * replay and read exactly as before.
 *
 * One entry per game, each between its own comment lines (so per-game work never touches another game's lines). An
 * entry moves a puzzle up only when it carries exactly `from` (today's live stamp), so checks that pin any earlier era
 * keep what they pinned. Checks written for the stamps before pin new deals to them with `pinPrePatternDec14(true)`.
 * Shared by phone and server, pure (the server-only deal changes are in patternDec14.server.ts).
 */
import { dealPinned, setDealPin } from "./dealEra";
import type { PuzzleType } from "./types";

export interface PatternDec14Stamp {
  /** The stored puzzle's stamp key. */
  key: string;
  /** Today's live stamp, the one this layer moves up from. */
  from: number;
  /** The new stamp. */
  to: number;
}

export const PATTERN_DEC14_STAMPS: Partial<Record<PuzzleType, PatternDec14Stamp>> = {
  // ---- Gridlock (unblock): Hard on a 7×8 lot and Expert on a 7×9 lot, the exit on the middle row (proved banks,
  // unblockTallBank.server.ts); Easy and Normal deal the same boards as unblockRev 4.
  unblock: { key: "unblockRev", from: 4, to: 5 },
  // ---- Chroma Lines (flow)
  // Bridges and one-way squares from Normal up (flow.ts flowSquares; dealt by flowSquares.server.ts).
  flow: { key: "flowRev", from: 3, to: 4 },
  // ---- Heave (push): Undo costs a move (the log keeps each Undo as a `Z`; moves = pushes left + undos).
  push: { key: "pushRev", from: 3, to: 4 },
  // ---- end of table
};

/** Checks written for the stamps before the Pattern redesign deal them; returns the previous setting. */
export function pinPrePatternDec14(on: boolean): boolean {
  return setDealPin("prePatternDec14", on);
}

export function prePatternDec14Pinned(): boolean {
  return dealPinned("prePatternDec14");
}

function stampOf(puzzle: unknown, key: string): number | null {
  const v = (puzzle as Record<string, unknown> | null)?.[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** The new stamp over today's live one (any other stamp, or with the pin, unchanged). */
export function dealPatternDec14<T extends { type: string }>(puzzle: T, vary?: (puzzle: T) => T): T {
  if (dealPinned("prePatternDec14")) return puzzle;
  // Keep the scoring stamps (especially Normal's gravityRev 9 speed line) independent
  // of the input clock. Historical deals and their old log limits have no timing stamp.
  if ((puzzle.type === "iceslide" && stampOf(puzzle, "slideRev") === 5) ||
      (puzzle.type === "gravity" && [8, 9].includes(stampOf(puzzle, "gravityRev") ?? 0))) {
    return { ...puzzle, patternTimingRev: 1 };
  }
  const st = PATTERN_DEC14_STAMPS[puzzle.type as PuzzleType];
  if (!st || stampOf(puzzle, st.key) !== st.from) return puzzle;
  const stamped = { ...puzzle, [st.key]: st.to, ...(puzzle.type === "push" ? { patternTimingRev: 1 } : {}) } as T;
  return vary ? vary(stamped) : stamped;
}

/** True for a stored puzzle of `type` on its Pattern redesign stamp (or later). */
export function usesPatternDec14(puzzle: unknown, type: PuzzleType): boolean {
  const p = puzzle as { type?: string } | null;
  const st = PATTERN_DEC14_STAMPS[type];
  if (!p || p.type !== type || !st) return false;
  const v = stampOf(p, st.key);
  return v !== null && v >= st.to;
}
