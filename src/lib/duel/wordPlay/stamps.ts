/**
 * The Word gameplay build (22 Dec 2026, docs/gameplay/games/<type>.md, shared-puzzle-rules.md): every Word game on that
 * record moves up one stamp with its own rules, deal and grade; each older stamp deals (pinned), plays and grades exactly
 * as before. A game's new rules and its Trial numbers live in one file per game in this folder.
 *
 * New deals are the build's own (deal.server.ts), never a layer over an older stamp, so they are dealt only while no
 * check pins one of the Word games' earlier eras. Checks written for the stamps before pin them with
 * `pinPreWordPlay(true)` (deal pin `preWordPlay`). Shared by phone and server, pure.
 */
import { dealPinned, setDealPin, type DealPin } from "../dealEra";
import { dealtPuzzleScoreRev } from "../puzzleScoreRev";
import type { PuzzleType } from "../types";

/**
 * Each built game's stamp field and the stamp it deals. A puzzle on `from` (or `rev` without one) or later plays and
 * grades by the build's rules.
 */
export const WORD_PLAY_STAMPS: Partial<Record<PuzzleType, { key: string; rev: number; from?: number }>> = {
  wordslide: { key: "wordSlideRev", rev: 8 },
  // Lookout: 9 is 8 with the message beside the search (lookoutClues.ts); 8 is still dealt while a check pins prePuzzlesA.
  wordsearch: { key: "wordSearchRev", rev: 9, from: 8 },
  letterwheel: { key: "wheelRev", rev: 7 },
  strikeout: { key: "strikeoutRev", rev: 10 },
  swapword: { key: "swapwordRev", rev: 9 },
  tilegrid: { key: "tileGridRev", rev: 6 },
  // Forage: 8 is 7 with the target's time (FORAGE_REV_CLOCK below); the boards, the rules and the grade are 7's.
  wordhunt: { key: "wordHuntRev", rev: 8, from: 7 },
  wordsmith: { key: "wordsmithRev", rev: 8 },
  wordthief: { key: "thiefRev", rev: 2 },
};

/** The Word games' earlier eras: while a check pins one, the deal is that era's. */
const EARLIER: readonly DealPin[] = ["preWordPlay", "preStandard", "preTopup", "preDepth", "prePuzzleNotes", "preWordNov7", "preWordOverhaul", "preWordStar", "preWordRedesign"];

/** Checks written for the stamps before the build pin new deals to them (returns the previous setting). */
export function pinPreWordPlay(on: boolean): boolean {
  return setDealPin("preWordPlay", on);
}

/** True while rooms deal `type` on the build's stamp (the help texts follow it). */
export function wordPlayDealt(type: PuzzleType): boolean {
  return !!WORD_PLAY_STAMPS[type] && dealtPuzzleScoreRev() === 3 && !EARLIER.some((pin) => dealPinned(pin));
}

/** True for a stored puzzle of `type` on the build's stamp (or later). */
export function usesWordPlay(puzzle: unknown, type?: PuzzleType): boolean {
  const p = puzzle as ({ type?: PuzzleType } & Record<string, unknown>) | null;
  if (!p?.type || (type && p.type !== type)) return false;
  const st = WORD_PLAY_STAMPS[p.type];
  const v = st ? p[st.key] : undefined;
  return !!st && typeof v === "number" && v >= (st.from ?? st.rev);
}

/**
 * Forage `wordHuntRev 8` (Joe, 25 Dec 2026): a round that reaches its target earns Speed from the moment it was reached,
 * whatever happens after. The grade always read that moment from the round's timed drafts (standard/timeline.ts), but on
 * wordHuntRev 7 the phone sent none, so a round that played on to the buzzer scored Speed 0. From 8 it sends them.
 */
export const FORAGE_REV_CLOCK = 8;

/** True when the phone sends this Forage round's drafts with their times. */
export function forageTimesTarget(puzzle: unknown): boolean {
  const p = puzzle as { type?: PuzzleType; wordHuntRev?: number } | null;
  return p?.type === "wordhunt" && (p.wordHuntRev ?? 0) >= FORAGE_REV_CLOCK;
}
