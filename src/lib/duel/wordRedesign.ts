/**
 * The Word redesign (Joe's Word galleries, signed off 14 Dec 2026; docs/mockups/word-galleries on #716). Four Word games
 * move up one stamp each; every older stamp deals, plays and grades exactly as before:
 *
 * - Strikeout `strikeoutRev 8` (STRIKEOUT_REV_FIRST): every word shows its first letter (every copy of it in the word)
 *   on top of the starting letters its level gives, so the player sees the whole job from the start. The rules, the
 *   strikes and the scoring are rev 7's; a given vowel's key is simply used, as any starting letter's.
 *
 * - Nucleus `wordsmithRev 7` (WORDSMITH_REV_CHARGE), Charge: every outer letter holds 3 charges and each word spends one
 *   from every outer letter it uses (a repeated letter's discs are separate; a word takes from the fuller first); the
 *   centre is unlimited; a letter at 0 goes dark and can't be used. The word using every tile is always playable, costs
 *   nothing, and the first one recharges every outer letter to 3 (once). The answer lists the words in the order played,
 *   and the server replays it (nucleusSpend). The deal stores a points line (`wordsFullAt`) a proved haul within the
 *   charges reaches. Scoring is rev 6's.
 *
 * New deals get these stamps only on top of the stamp dealt before (so a check pinning an earlier world keeps what it
 * pinned). Checks written for the stamps before pin them with `pinPreWordRedesign(true)` (deal pin `preWordRedesign`).
 * Shared by phone and server, pure.
 */
import { dealPinned, setDealPin } from "./dealEra";
import type { PuzzleData, PuzzleType } from "./types";

export const STRIKEOUT_REV_FIRST = 8;
export const WORDSMITH_REV_CHARGE = 7;

/**
 * Each game's stamp key, the stamp a new deal must carry to move up (`from`) and the redesign's stamp (`rev`: a puzzle
 * on it or later plays the redesign's rules).
 */
export const WORD_REDESIGN_STAMPS: Partial<Record<PuzzleType, { key: string; from: number; rev: number }>> = {
  strikeout: { key: "strikeoutRev", from: 7, rev: STRIKEOUT_REV_FIRST },
  wordsmith: { key: "wordsmithRev", from: 6, rev: WORDSMITH_REV_CHARGE },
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
