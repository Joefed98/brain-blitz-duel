/**
 * Roundabout `wheelRev 7` (the Word gameplay build, 22 Dec 2026, docs/gameplay/games/letterwheel.md), shared by the phone
 * and the server, pure. Fill the crossword from the wheel, each wheel letter once a word:
 *
 * - a traced crossword word drops into its own slot; a slot whose every square was filled by the words crossing it is
 *   done too, once;
 * - a real word that is not in the crossword, and a word already played, cost time only (the bonus jar is gone);
 * - a submitted trace that is not a word costs 2 of the 20 accuracy points.
 *
 * The answer is every submitted trace in order, as since wheelRev 1; the server finds the words in it itself.
 */
import type { Level } from "@/lib/levels/levels";
import type { PuzzleInstructions } from "../instructions";
import { lwSlotCells, lwSpellable } from "../letterWheel";
import type { LetterWheelPuzzleData, LetterWheelSlot } from "../types";
import { playScoreHelp } from "./score";

/**
 * Trial (Joe's tuning): each level's clock and full-speed time, and what its boards must hold: `endings` words that
 * share their last two letters, `anagrams` groups of words made of the same letters.
 */
export const ROUNDABOUT_PLAY: Readonly<Record<Level, { letters: number; slots: readonly [number, number]; endings: number; anagrams: number; timeLimitMs: number; fullByMs: number }>> = {
  easy: { letters: 6, slots: [7, 9], endings: 0, anagrams: 0, timeLimitMs: 120_000, fullByMs: 55_000 },
  normal: { letters: 7, slots: [11, 14], endings: 0, anagrams: 0, timeLimitMs: 100_000, fullByMs: 55_000 },
  hard: { letters: 7, slots: [16, 19], endings: 4, anagrams: 0, timeLimitMs: 95_000, fullByMs: 63_000 },
  expert: { letters: 8, slots: [20, 24], endings: 0, anagrams: 2, timeLimitMs: 90_000, fullByMs: 74_000 },
};
/** Accuracy points a submitted trace that is not a word costs. */
export const ROUNDABOUT_PLAY_MISS = 2;

/** The most words of a board that share their last two letters. */
export function sharedEndings(words: readonly string[]): number {
  const n = new Map<string, number>();
  for (const w of words) n.set(w.slice(-2), (n.get(w.slice(-2)) ?? 0) + 1);
  return Math.max(0, ...n.values());
}

/** How many sets of a board's words are made of the same letters. */
export function anagramSets(words: readonly string[]): number {
  const n = new Map<string, number>();
  for (const w of words) {
    const k = [...w].sort().join("");
    n.set(k, (n.get(k) ?? 0) + 1);
  }
  return [...n.values()].filter((v) => v > 1).length;
}

/** The slots' words with every fully exposed slot filled in from the words crossing it. */
export function withExposedWords(slots: readonly LetterWheelSlot[], cols: number, words: readonly (string | undefined)[]): (string | undefined)[] {
  const letters = new Map<number, string>();
  slots.forEach((s, i) => words[i] && lwSlotCells(s, cols).forEach((c, k) => letters.set(c, words[i]![k]!)));
  return slots.map((s, i) => {
    if (words[i]) return words[i];
    const shown = lwSlotCells(s, cols).map((c) => letters.get(c));
    return shown.every(Boolean) ? shown.join("") : undefined;
  });
}

/** The unsolved slots crossing slot `at`. */
export function openCrossings(slots: readonly LetterWheelSlot[], cols: number, words: readonly (string | undefined)[], at: number): number {
  const mine = new Set(lwSlotCells(slots[at]!, cols));
  return slots.filter((s, i) => i !== at && !words[i] && lwSlotCells(s, cols).some((c) => mine.has(c))).length;
}

export interface RoundaboutReplay {
  /** Each slot's word as filled (traced, or exposed by its crossings). */
  filled: (string | undefined)[];
  /** Slots filled only by their crossings. */
  exposed: number;
  /** Submitted traces that are not words (or cannot be made on this wheel). */
  misses: number;
  /** Different real words that are not in the crossword. */
  extras: string[];
}

export function replayRoundabout(p: LetterWheelPuzzleData, traces: readonly string[], isWord: (word: string) => boolean): RoundaboutReplay {
  const words = p.words ?? [];
  const traced: (string | undefined)[] = p.slots.map(() => undefined);
  const extras = new Set<string>();
  let misses = 0;
  for (const t of traces) {
    const i = lwSpellable(p.letters, t) ? words.indexOf(t) : -1;
    if (i >= 0) traced[i] = t;
    else if (lwSpellable(p.letters, t) && isWord(t)) extras.add(t);
    else misses++;
  }
  const filled = withExposedWords(p.slots, p.cols, traced);
  return { filled, exposed: filled.filter((w, i) => w && !traced[i]).length, misses, extras: [...extras] };
}

const N = ROUNDABOUT_PLAY.normal;

/** The round intro's score line. */
export const ROUNDABOUT_PLAY_INTRO = "Fill every slot; bonuses for speed and for no wrong words. Up to {max}.";

/** The "?" help and the round intro (wheelRev 7). */
export const ROUNDABOUT_PLAY_INSTRUCTIONS: PuzzleInstructions = {
  goal: "Fill the crossword from the letter wheel.",
  how: [
    { action: "Drag across the letters", detail: "and let go. 3+ letters, each wheel letter once." },
    { action: "Crossword words", detail: "turn mint and give letters to the words they cross." },
    { action: "Tap a slot", detail: "to light its squares and see which letters it has." },
    { action: "Always enter the whole word,", detail: "with a slot picked or not. It goes to its own slot either way.", helpOnly: true },
    { action: "Other real words", detail: "and words you already have cost nothing but time.", helpOnly: true },
    { action: "A word that isn’t real", detail: `costs ${ROUNDABOUT_PLAY_MISS} accuracy points each time you enter one.`, helpOnly: true },
    { action: "Lift off the wheel to drop", detail: "a word you are dragging, or tap × to clear one you are tapping. Both are free.", helpOnly: true },
    { action: "Or tap letters", detail: "then tap the middle of the wheel.", helpOnly: true },
    { action: "A slot with every letter showing", detail: "counts as filled.", helpOnly: true },
    { action: "Shuffle", detail: "rearranges the wheel without changing the crossword.", helpOnly: true },
    {
      action: "Levels:",
      detail: `Easy has six letters on the wheel and a small crossword, ${ROUNDABOUT_PLAY.easy.timeLimitMs / 1000} seconds; Hard ${ROUNDABOUT_PLAY.hard.slots.join(" to ")} words, several with the same ending, ${ROUNDABOUT_PLAY.hard.timeLimitMs / 1000} seconds; Expert eight letters, ${ROUNDABOUT_PLAY.expert.slots[0]} or more words and pairs made of the same letters, ${ROUNDABOUT_PLAY.expert.timeLimitMs / 1000} seconds.`,
      helpOnly: true,
    },
  ],
  score: playScoreHelp({
    finish: "fill every slot",
    levels: ROUNDABOUT_PLAY,
    skill: { label: "Accuracy", how: `all of it, less ${ROUNDABOUT_PLAY_MISS} for each word you enter that isn’t real` },
    unfinished: "the share of slots filled",
  }),
};
