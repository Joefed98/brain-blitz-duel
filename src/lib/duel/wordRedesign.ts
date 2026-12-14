/**
 * The Word redesign (Joe's Word galleries, signed off 14 Dec 2026; docs/mockups/word-galleries on #716). Four Word games
 * move up one stamp each; every older stamp deals, plays and grades exactly as before:
 *
 * - Strikeout `strikeoutRev 8` (STRIKEOUT_REV_FIRST): every word shows its first letter (every copy of it in the word)
 *   on top of the starting letters its level gives, so the player sees the whole job from the start. The rules, the
 *   strikes and the scoring are rev 7's; a given vowel's key is simply used, as any starting letter's.
 *
 * New deals get these stamps only on top of the stamp dealt before (so a check pinning an earlier world keeps what it
 * pinned). Checks written for the stamps before pin them with `pinPreWordRedesign(true)` (deal pin `preWordRedesign`).
 * Shared by phone and server, pure.
 */
import { dealPinned, setDealPin } from "./dealEra";
import type { PuzzleData, PuzzleType } from "./types";

export const STRIKEOUT_REV_FIRST = 8;

/**
 * Each game's stamp key, the stamp a new deal must carry to move up (`from`) and the redesign's stamp (`rev`: a puzzle
 * on it or later plays the redesign's rules).
 */
export const WORD_REDESIGN_STAMPS: Partial<Record<PuzzleType, { key: string; from: number; rev: number }>> = {
  strikeout: { key: "strikeoutRev", from: 7, rev: STRIKEOUT_REV_FIRST },
};

/** Checks written for the stamps before the redesign pin new deals to them (returns the previous setting). */
export function pinPreWordRedesign(on: boolean): boolean {
  return setDealPin("preWordRedesign", on);
}

export function preWordRedesignPinned(): boolean {
  return dealPinned("preWordRedesign");
}

function stampOf(puzzle: unknown, key: string): number | null {
  const v = (puzzle as Record<string, unknown> | null)?.[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** True for a stored puzzle of `type` on the redesign's stamp (or later). */
export function usesWordRedesign(puzzle: unknown, type?: PuzzleType): boolean {
  const p = puzzle as { type?: PuzzleType } | null;
  if (!p?.type || (type && p.type !== type)) return false;
  const st = WORD_REDESIGN_STAMPS[p.type];
  if (!st) return false;
  const v = stampOf(p, st.key);
  return v !== null && v >= st.rev;
}

/** The stamp only: the redesign's when the puzzle carries the stamp before it, unchanged otherwise or while pinned. */
export function redesignStamp<T extends PuzzleData>(puzzle: T): T {
  const st = WORD_REDESIGN_STAMPS[puzzle.type];
  if (!st || dealPinned("preWordRedesign")) return puzzle;
  if (stampOf(puzzle, st.key) !== st.from) return puzzle;
  return { ...puzzle, [st.key]: st.rev } as T;
}

/* ------------------------------------------------------------------------------------------ Strikeout (rev 8) */

/**
 * Strikeout rev 8: a word's starting pattern with its first letter shown, and every copy of that letter (a shown
 * letter's key is used, so a copy never hides behind it). `word` is the answer; `pattern` its rev-7 givens.
 */
export function withFirstLetter(word: string, pattern: string): string {
  const first = word[0];
  if (!first || pattern.length !== word.length) return pattern;
  return [...pattern].map((ch, i) => (word[i] === first ? first : ch)).join("");
}
