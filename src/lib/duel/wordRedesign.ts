/**
 * The Word redesign (Joe's Word galleries, signed off 14 Dec 2026; docs/mockups/word-galleries on #716). Four Word games
 * move up one stamp each; every older stamp deals, plays and grades exactly as before:
 *
 * - Strikeout `strikeoutRev 8` (STRIKEOUT_REV_FIRST): every word shows its first letter (every copy of it in the word)
 *   on top of the starting letters its level gives, so the player sees the whole job from the start. The rules, the
 *   strikes and the scoring are rev 7's; a given vowel's key is simply used, as any starting letter's.
 *   Easy rev 9 keeps the same boards. A row that starts with fewer than three blanks earns the early bonus with all of them hidden.
 *
 * - Nucleus `wordsmithRev 7` (WORDSMITH_REV_CHARGE), Charge: every outer letter holds 3 charges and each word spends one
 *   from every outer letter it uses (a repeated letter's discs are separate; a word takes from the fuller first); the
 *   centre is unlimited; a letter at 0 goes dark and can't be used. The word using every tile is always playable, costs
 *   nothing, and the first one recharges every outer letter to 3 (once). The answer lists the words in the order played,
 *   and the server replays it (nucleusSpend). The deal stores a points line (`wordsFullAt`) a proved haul within the
 *   charges reaches. Scoring is rev 6's.
 *
 * - Forage `wordHuntRev 6` (WORDHUNT_REV_LIT): each word scores its letters' values (FORAGE_LETTER_VALUES, shown on the
 *   tiles; the golden tile still doubles a word traced through it); a tile lights the first time a word passes through it,
 *   and the whole board lit adds FORAGE_LIT_BONUS. Words part to FORAGE_WORDS_MAX on a straight line full at the deal's
 *   `valueFullAt`; misses cut both parts as before. Every deal proves the board can be lit (distinct words, one path each,
 *   through every tile) and a person at the human limits reaches 200 inside the clock; Hard and Expert deal a 6×7 board.
 *
 * - Lookout `wordSearchRev 7` (LOOKOUT_REV_LINE): every square no listed word uses is part of a line that reads in
 *   reading order, with the bonus word written across inside it (lookoutLine.server.ts); once every listed word is found
 *   the phone lights those squares and shows the line, the bonus word gold. The line's word lengths and the bonus's
 *   place in it stay private until the listed paths are verified. Expert shows no letter-count chips (no `wordLengths`). Scoring is rev 6's.
 *
 * New deals get these stamps only on top of the stamp dealt before (so a check pinning an earlier world keeps what it
 * pinned). Checks written for the stamps before pin them with `pinPreWordRedesign(true)` (deal pin `preWordRedesign`).
 * Shared by phone and server, pure.
 */
import { dealPinned, setDealPin } from "./dealEra";
import type { PuzzleData, PuzzleType } from "./types";

export const STRIKEOUT_REV_FIRST = 8;
export const STRIKEOUT_REV_EASY = 9;
export const WORDSMITH_REV_CHARGE = 7;
export const WORDHUNT_REV_LIT = 6;
/** New lit boards also count a full score after deductions as a successful run. */
export const FORAGE_VERDICT_FULL_SCORE = 1;
export const LOOKOUT_REV_LINE = 7;

/**
 * Each game's stamp key, the stamp a new deal must carry to move up (`from`) and the redesign's stamp (`rev`: a puzzle
 * on it or later plays the redesign's rules).
 */
export const WORD_REDESIGN_STAMPS: Partial<Record<PuzzleType, { key: string; from: number; rev: number }>> = {
  strikeout: { key: "strikeoutRev", from: 7, rev: STRIKEOUT_REV_FIRST },
  wordsmith: { key: "wordsmithRev", from: 6, rev: WORDSMITH_REV_CHARGE },
  wordhunt: { key: "wordHuntRev", from: 5, rev: WORDHUNT_REV_LIT },
  wordsearch: { key: "wordSearchRev", from: 6, rev: LOOKOUT_REV_LINE },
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

/* ------------------------------------------------------------------------------------------ Nucleus (rev 7) */

/** Charges on each outer letter at the start, and after the recharge. */
export const NUCLEUS_CHARGES = 3;
/** The centre disc's index (types.ts WORDSMITH_CENTRE_INDEX, repeated here so this file stays import-light). */
const CENTRE = 4;

export interface NucleusCharge {
  /** Charges left on each tile by index; the centre's is -1 (unlimited). */
  charges: number[];
  /** True once the every-tile word has recharged the board. */
  recharged: boolean;
}

/** A fresh board: 3 on every outer tile, the centre unlimited. */
export function nucleusStart(letters: readonly string[]): NucleusCharge {
  return { charges: letters.map((_, i) => (i === CENTRE ? -1 : NUCLEUS_CHARGES)), recharged: false };
}

/**
 * The outer tiles a word spends (null when it can't): the centre supplies one copy of its letter, every other letter
 * comes from that letter's outer tiles, the fullest first (ties to the lower index), each tile at most once.
 */
export function nucleusTilesFor(letters: readonly string[], state: NucleusCharge, raw: string): number[] | null {
  const word = raw.trim().toUpperCase();
  const centre = (letters[CENTRE] ?? "").toUpperCase();
  const need = new Map<string, number>();
  for (const ch of word) need.set(ch, (need.get(ch) ?? 0) + 1);
  if (centre && (need.get(centre) ?? 0) > 0) need.set(centre, (need.get(centre) ?? 0) - 1);
  const tiles: number[] = [];
  for (const [ch, count] of need) {
    if (count <= 0) continue;
    const pool = letters
      .map((l, i) => ({ l: (l ?? "").toUpperCase(), i }))
      .filter((t) => t.i !== CENTRE && t.l === ch)
      .sort((a, b) => (state.charges[b.i] ?? 0) - (state.charges[a.i] ?? 0) || a.i - b.i)
      .slice(0, count);
    if (pool.length < count || pool.some((t) => (state.charges[t.i] ?? 0) <= 0)) return null;
    tiles.push(...pool.map((t) => t.i));
  }
  return tiles.sort((a, b) => a - b);
}

/** True for the word that uses every tile (always playable, free, the first one recharging). */
export function nucleusIsEveryTile(letters: readonly string[], word: string): boolean {
  return word.trim().length >= letters.length;
}

/**
 * Spends one word: the charges after it, or null when an outer letter it needs is out. The every-tile word spends
 * nothing and, the first time, puts every outer tile back to 3.
 */
export function nucleusSpend(letters: readonly string[], state: NucleusCharge, word: string): NucleusCharge | null {
  if (nucleusIsEveryTile(letters, word)) {
    if (state.recharged) return state;
    return { charges: letters.map((_, i) => (i === CENTRE ? -1 : NUCLEUS_CHARGES)), recharged: true };
  }
  const tiles = nucleusTilesFor(letters, state, word);
  if (!tiles) return null;
  const charges = [...state.charges];
  for (const i of tiles) charges[i] = (charges[i] ?? 0) - 1;
  return { charges, recharged: state.recharged };
}

/** The charges after a list of accepted words, in the order played (a word that can't be spent is skipped). */
export function nucleusAfter(letters: readonly string[], words: readonly string[]): NucleusCharge {
  let state = nucleusStart(letters);
  for (const word of words) state = nucleusSpend(letters, state, word) ?? state;
  return state;
}

/* ------------------------------------------------------------------------------------------ Forage (rev 6) */

/** Each letter's value, shown small on its tile (the classic word-game spread: common letters 1, rare ones up to 10). */
export const FORAGE_LETTER_VALUES: Readonly<Record<string, number>> = {
  A: 1, E: 1, I: 1, O: 1, N: 1, R: 1, T: 1, L: 1, S: 1, U: 1, D: 2, G: 2, B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4, K: 5, J: 8, X: 8, Q: 10, Z: 10,
};
/** The words part's top and the lit-board bonus (together 200). */
export const FORAGE_WORDS_MAX = 170;
export const FORAGE_LIT_BONUS = 30;
/** The golden tile still doubles a word traced through it. */
export const FORAGE_GOLD_MULT = 2;

/** A tile's value (a "QU" tile is the Q's). */
export function forageTileValue(tile: string | undefined): number {
  const t = (tile ?? "").toUpperCase();
  return FORAGE_LETTER_VALUES[t[0] ?? ""] ?? 1;
}

/** A traced word's value: its tiles' values, doubled through the golden tile. */
export function forageWordValue(grid: readonly string[], path: readonly number[], golden: number | null | undefined): { value: number; letters: number; gold: boolean } {
  const letters = path.reduce((sum, cell) => sum + forageTileValue(grid[cell]), 0);
  const gold = typeof golden === "number" && path.includes(golden);
  return { value: letters * (gold ? FORAGE_GOLD_MULT : 1), letters, gold };
}

/** The tiles lit by the words found (every tile any of their paths passed through). */
export function forageLit(paths: readonly (readonly number[])[]): Set<number> {
  const lit = new Set<number>();
  for (const path of paths) for (const cell of path) lit.add(cell);
  return lit;
}

/** wordHuntRev 6's score: words on a straight line to FORAGE_WORDS_MAX at `fullAt`, the lit board FORAGE_LIT_BONUS, each cut by `keptPct`. */
export function scoreForageLit(value: number, allLit: boolean, keptPct: number, fullAt: number | undefined): { score: number; wordsPart: number; litPart: number } {
  const kept = Math.max(0, Math.min(100, keptPct));
  const top = Math.max(1, Math.round(fullAt ?? 60));
  const words = Math.min(FORAGE_WORDS_MAX, Math.floor((FORAGE_WORDS_MAX * Math.max(0, value)) / top));
  const wordsPart = Math.floor((words * kept) / 100);
  const litPart = allLit ? Math.floor((FORAGE_LIT_BONUS * kept) / 100) : 0;
  return { score: wordsPart + litPart, wordsPart, litPart };
}

/* ------------------------------------------------------------------------------------------ Lookout (rev 7) */

/**
 * The squares the line runs through, in reading order: every square none of `wordCells` (the listed words' cells) uses.
 * Once every listed word is found the phone knows them all, so it can light the line.
 */
export function lookoutLineCells(total: number, wordCells: readonly (readonly number[])[]): number[] {
  const used = new Set(wordCells.flat());
  return Array.from({ length: total }, (_, i) => i).filter((i) => !used.has(i));
}

/** The line's words from its squares' letters and its word lengths (`line.lengths`). */
export function lookoutLineWords(grid: string, cells: readonly number[], lengths: readonly number[]): string[] {
  const text = cells.map((c) => grid[c] ?? "").join("");
  const out: string[] = [];
  let at = 0;
  for (const n of lengths) {
    out.push(text.slice(at, at + n));
    at += n;
  }
  return out;
}
