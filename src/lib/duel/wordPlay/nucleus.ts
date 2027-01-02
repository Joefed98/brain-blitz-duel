/**
 * Nucleus `wordsmithRev 8` (the Word gameplay build, 22 Dec 2026, docs/gameplay/games/wordsmith.md), shared by the phone
 * and the server, pure.
 *
 * - The ring has a target. Words keep their values (longer is worth more) and every one uses the centre. Reaching the
 *   target ends the run at once.
 * - Each outer letter has three uses, then goes dark; the centre never runs out. The word that uses every tile is free,
 *   dark tiles and all, and the first one puts every outer letter back to three (wordRedesign.ts nucleusSpend, as before).
 * - 20 for the fewest outer uses paid on the way: a refill gives letters back but never takes a use off the count.
 *
 * The answer is the words in the order played.
 */
import type { Level } from "@/lib/levels/levels";
import type { PuzzleInstructions } from "../instructions";
import { wordsmithMinLength, wordsmithPointsAt, type WordsmithPuzzleData } from "../types";
import { NUCLEUS_CHARGES, nucleusIsEveryTile, nucleusSpend, nucleusStart, nucleusTilesFor, type NucleusCharge } from "../wordRedesign";
import { playScoreHelp } from "./score";

/**
 * Trial (Joe's tuning): each level's ring sizes, shortest word, target, clock and full-speed time. `vowels`: different
 * vowels round the ring at least; `consonants`: outer consonants that at least `share` of its everyday words want;
 * `vowel`: the same for one outer vowel the ring has once.
 */
export const NUCLEUS_PLAY: Readonly<
  Record<Level, { sizes: readonly number[]; minLength: number; target: number; vowels?: number; consonants?: number; vowel?: boolean; share: number; timeLimitMs: number; fullByMs: number }>
> = {
  easy: { sizes: [9, 10], minLength: 3, target: 34, vowels: 3, share: 0, timeLimitMs: 120_000, fullByMs: 55_000 },
  normal: { sizes: [9, 10], minLength: 4, target: 17, share: 0, timeLimitMs: 100_000, fullByMs: 50_000 },
  hard: { sizes: [9, 10], minLength: 5, target: 19, consonants: 2, share: 0.5, timeLimitMs: 80_000, fullByMs: 45_000 },
  expert: { sizes: [9, 10], minLength: 5, target: 21, vowel: true, share: 0.6, timeLimitMs: 75_000, fullByMs: 50_000 },
};
/** Easy's target on the level pace (paceRev 1, 2 Jan 2027, levelPace.ts): one a beginner reaches; 34 was past nearly every one. */
export const NUCLEUS_PACE_EASY_TARGET = 18;
/** Par: the fewest uses found with everyday words and no every-tile word, with this much room. */
export const NUCLEUS_PLAY_PAR_ROOM = 1.2;

export interface NucleusPrice {
  value: number;
  /** Outer uses the word would spend; null when a letter it needs is out. */
  uses: number | null;
  /** The word that uses every tile: free. */
  free: boolean;
}
/** What a word would earn and spend now. */
export function nucleusPrice(p: WordsmithPuzzleData, state: NucleusCharge, word: string): NucleusPrice {
  const value = wordsmithPointsAt(word, wordsmithMinLength(p));
  if (nucleusIsEveryTile(p.letters, word)) return { value, uses: 0, free: true };
  return { value, uses: nucleusTilesFor(p.letters, state, word)?.length ?? null, free: false };
}

export interface NucleusRun {
  words: { word: string; points: number }[];
  value: number;
  /** Outer uses paid, refills never taking any off. */
  uses: number;
  state: NucleusCharge;
  reached: boolean;
}
/** Plays accepted words in order, up to the target (a word the ring can't pay for is skipped). */
export function runNucleus(p: WordsmithPuzzleData, words: readonly string[]): NucleusRun {
  const run: NucleusRun = { words: [], value: 0, uses: 0, state: nucleusStart(p.letters), reached: false };
  for (const word of words) {
    if (run.reached) break;
    const price = nucleusPrice(p, run.state, word);
    if (price.uses === null) continue;
    run.state = nucleusSpend(p.letters, run.state, word) ?? run.state;
    run.words.push({ word, points: price.value });
    run.value += price.value;
    run.uses += price.uses;
    run.reached = run.value >= (p.target ?? Infinity);
  }
  return run;
}

const N = NUCLEUS_PLAY.normal;
const E = NUCLEUS_PLAY.easy;
const H = NUCLEUS_PLAY.hard;
const X = NUCLEUS_PLAY.expert;

/** The round intro's score line. */
export const NUCLEUS_PLAY_INTRO = "Reach the target; bonuses for speed and for using few letters. Up to {max}.";

/** The "?" help and the round intro (wordsmithRev 8). */
export const NUCLEUS_PLAY_INSTRUCTIONS: PuzzleInstructions = {
  goal: "Reach the target with words that use the centre letter.",
  how: [
    { action: "Tap or type letters,", detail: `then Enter. ${N.minLength}+ letters a word (${E.minLength}+ on Easy, ${H.minLength}+ on Hard and Expert), each tile once, no plurals.` },
    { action: `Each outer letter has ${NUCLEUS_CHARGES} uses,`, detail: "the beads under it, then goes dark. The centre never runs out." },
    { action: "Longer words", detail: "are worth much more for each letter used. The box shows a word’s worth, and the beads it will use turn blue." },
    { action: "The every-tile word", detail: "is always free, even with dark letters. The first one refills every letter, but takes no uses off your count.", helpOnly: true },
    { action: "Words are worth", detail: "1 for 4 letters, 2 for 5, 4 for 6, 7 for 7, 11 for 8 and 15 for 9 or more. On Easy each counts as two letters longer.", helpOnly: true },
    { action: "A refused or repeated word", detail: "uses nothing and earns nothing.", helpOnly: true },
    { action: "Shuffle", detail: "is free; the centre stays put. Tap a chosen letter again to take it off.", helpOnly: true },
    { action: "No plurals", detail: "or -s verb forms (FINDS, BOXES); words like GLASS are fine.", helpOnly: true },
    { action: "Out of words?", detail: "If nothing on the ring can still be made, Bank ends your run.", helpOnly: true },
    { action: "Words are checked", detail: "against a standard British English dictionary.", helpOnly: true },
    {
      action: "Levels:",
      detail: `Easy counts three-letter words and has several vowels to choose from, ${E.timeLimitMs / 1000} seconds; Hard only words of five letters or more, many wanting the same consonants, ${H.timeLimitMs / 1000} seconds; Expert the same with most words wanting one vowel, ${X.timeLimitMs / 1000} seconds.`,
      helpOnly: true,
    },
  ],
  score: playScoreHelp({
    finish: "reach the target",
    levels: NUCLEUS_PLAY,
    what: "reach it",
    skill: { label: "Letter uses", how: "each board has a low count of outer letter uses to match, all of it at that count or fewer, nothing at twice as many" },
    unfinished: "your word value against the target",
  }),
};
