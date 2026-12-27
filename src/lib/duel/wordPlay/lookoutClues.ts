/**
 * Lookout `wordSearchRev 9` ("Game changes, Puzzles A", 26 Dec 2026, docs/gameplay/games/wordsearch.md), shared by the
 * phone and the server, pure. The boards, the grid search and the score are `wordSearchRev 8`'s; the message now runs
 * beside the search instead of after it.
 *
 * - The message stands under the grid from the start as blanks. Each found word lights some of the letters no word uses,
 *   gold on the grid and in their places in the message, and (as often as the level says) sets one of its spaces for good.
 *   At least one space on Easy, and two above it, are always left to the player.
 * - It can be spaced and Checked at any time. A right Check before the last word lights the whole message and uncovers one
 *   word still to find (the shortest; the first listed of equals). A wrong one costs 5 of the message's 20, as before.
 * - The finish is still every listed word (an uncovered one counts), and speed still counts the time to the last of them.
 * - 90 seconds at every level.
 *
 * Which letters light and which spaces are set, word by word, is dealt once with the board and stays on the server: the
 * phone hears only what the words it has found have earned.
 *
 * The answer: rev 8's, with each Check after the number of drags made before it: "|3:4.7.10".
 */
import type { Level } from "@/lib/levels/levels";
import type { PuzzleInstructions } from "../instructions";
import type { WordSearchPlacement, WordSearchPuzzleData } from "../types";
import { wsDecode, wsEncode, wsGrade, wsMatch, wsRowsOf } from "../wordSearch";
import { LOOKOUT_PLAY, LOOKOUT_PLAY_MISS, rightSpacing, spaced, type LookoutReplay } from "./lookout";
import { PLAY_SCORE, playScoreHelp } from "./score";

export const LOOKOUT_REV_CLUES = 9;
export const LOOKOUT_CLUES_CLOCK_MS = 90_000;

/**
 * Trial (Joe's tuning): `every` found words set one space, never the last `hidden` of them; `count`: the level shows how
 * many words the message has.
 */
export const LOOKOUT_CLUES: Readonly<Record<Level, { every: number; hidden: number; count: boolean }>> = {
  easy: { every: 1, hidden: 1, count: true },
  normal: { every: 1, hidden: 2, count: true },
  hard: { every: 2, hidden: 2, count: false },
  expert: { every: 3, hidden: 2, count: false },
};

export const usesLookoutClues = (p: { type?: string; wordSearchRev?: number } | null | undefined): boolean => p?.type === "wordsearch" && (p.wordSearchRev ?? 0) >= LOOKOUT_REV_CLUES;

/** A letter of the message that has lit: its place in the message, its square and what it says. */
export interface LitLetter {
  at: number;
  cell: number;
  ch: string;
}
/** What the words found so far have earned (and, after a right Check, the whole message and the word it uncovered). */
export interface LookoutClue {
  /** How many found words it stands for. */
  found: number;
  letters: LitLetter[];
  gaps: number[];
  uncovered?: WordSearchPlacement;
}

/** The live check's word for "what have these found words earned?", sent with their paths (a verdict that came out of order). */
export const LOOKOUT_CLUE = "lookout-clue";

const MAX_CHECKS = 60;

/** The squares no listed word uses, in reading order: the message's letters. */
export function messageCells(p: WordSearchPuzzleData): number[] {
  const used = new Set((p.placements ?? []).flatMap((x) => x.cells));
  return Array.from({ length: p.size * wsRowsOf(p) }, (_, cell) => cell).filter((cell) => !used.has(cell));
}

/** The clues `found` listed words have earned; `all`: the whole message (every word found, or the message read right). */
export function cluesFor(p: WordSearchPuzzleData, found: number, all = false): LookoutClue {
  const cells = messageCells(p);
  const total = p.placements?.length ?? 0;
  const lit = all || found >= total ? cells.map((_, i) => i) : (p.clueLetters ?? []).slice(0, Math.floor((cells.length * found) / Math.max(1, total)));
  return {
    found,
    letters: [...lit].sort((a, b) => a - b).map((at) => ({ at, cell: cells[at]!, ch: p.grid[cells[at]!]! })),
    gaps: (p.clueGaps ?? []).slice(0, Math.floor(found / Math.max(1, p.clueEvery ?? 1))),
  };
}

/** The word a right Check uncovers: the shortest still to find, the first listed of equals (-1: none is left). */
export function uncoveredWord(p: WordSearchPuzzleData, found: ReadonlySet<number>): number {
  let best = -1;
  (p.placements ?? []).forEach((x, i) => {
    if (!found.has(i) && (best < 0 || x.cells.length < p.placements![best]!.cells.length)) best = i;
  });
  return best;
}

export interface LookoutCheck {
  /** Drags made before it. */
  after: number;
  gaps: number[];
}

export function encodeLookoutClues(selections: readonly number[][], checks: readonly LookoutCheck[]): string {
  return [wsEncode(selections), ...checks.map((c) => `${c.after}:${c.gaps.length ? [...c.gaps].sort((a, b) => a - b).join(".") : "-"}`)].join("|");
}

export function decodeLookoutClues(answer: string, size: number, rows: number): { drags: number[][]; checks: LookoutCheck[] } {
  const [drags, ...checks] = String(answer ?? "").split("|");
  const out: LookoutCheck[] = [];
  let after = 0;
  for (const part of checks.slice(0, MAX_CHECKS)) {
    const m = /^(\d{1,3}):([\d.]+|-)$/.exec(part);
    if (!m) continue;
    // Time runs one way: a Check never stands before the one sent ahead of it.
    after = Math.max(after, Number(m[1]));
    out.push({ after, gaps: [...new Set(m[2] === "-" ? [] : m[2]!.split(".").map(Number).filter((n) => Number.isInteger(n) && n > 0))].sort((a, b) => a - b) });
  }
  return { drags: wsDecode(drags ?? "", size, rows), checks: out };
}

export interface LookoutCluesReplay extends LookoutReplay {
  /** The listed word a right early Check uncovered, or null. */
  uncovered: number | null;
  /** Listed words still to find when the message was read (null: it was not). */
  leftAtRead: number | null;
}

/** The round played again: every drag and every Check in the order they were made. */
export function replayLookoutClues(p: WordSearchPuzzleData, answer: string): LookoutCluesReplay {
  const listed = p.placements ?? [];
  const { drags, checks } = decodeLookoutClues(answer, p.size, wsRowsOf(p));
  const found = new Set<number>();
  let wrong = 0;
  let failed = 0;
  let uncovered: number | null = null;
  let leftAtRead: number | null = null;
  const check = (c: LookoutCheck) => {
    if (leftAtRead !== null) return;
    if (!rightSpacing(p, c.gaps)) {
      failed++;
      return;
    }
    leftAtRead = listed.length - found.size;
    const i = uncoveredWord(p, found);
    if (i < 0) return;
    uncovered = i;
    found.add(i);
  };
  let c = 0;
  drags.forEach((cells, d) => {
    while (c < checks.length && checks[c]!.after <= d) check(checks[c++]!);
    const i = wsMatch(listed, cells);
    if (i < 0) wrong++;
    else found.add(i);
  });
  while (c < checks.length) check(checks[c++]!);
  return { found: [...found].sort((a, b) => a - b), wrong, finished: listed.length > 0 && found.size === listed.length, failed, spacedRight: leftAtRead !== null, uncovered, leftAtRead };
}

/** Listed words the phone names as found: only their number is used, and only names a verdict has given count. */
export function wordsNamed(p: WordSearchPuzzleData, found: readonly string[]): number {
  const named = new Set(found.map((w) => w.toUpperCase()));
  return (p.placements ?? []).filter((x) => named.has(x.word)).length;
}

/**
 * The live answer to a Check, sent with every drag so far (so the word it uncovers is the replay's own): right, the whole
 * message lights and one word still to find is uncovered; wrong, nothing but the verdict.
 */
export function checkLookoutClues(p: WordSearchPuzzleData, marker: string, encoded: readonly string[], gaps: readonly number[]): { valid: boolean; points: number; word: string; clue?: LookoutClue } {
  const found = new Set(wsGrade(p.placements ?? [], wsDecode(encoded.join(","), p.size, wsRowsOf(p))).found);
  if (marker === LOOKOUT_CLUE) return { valid: true, points: 0, word: "", clue: cluesFor(p, found.size) };
  if (!rightSpacing(p, gaps)) return { valid: false, points: 0, word: "" };
  const i = uncoveredWord(p, found);
  return { valid: true, points: 0, word: "", clue: { ...cluesFor(p, found.size, true), gaps: [...gaps], ...(i < 0 ? {} : { uncovered: p.placements![i]! }) } };
}

/** A found word's verdict with the clues it earns. */
export function withLookoutClue<T extends { valid: boolean }>(p: WordSearchPuzzleData, found: readonly string[], verdict: T): T & { clue?: LookoutClue } {
  if (!verdict.valid || !usesLookoutClues(p)) return verdict;
  return { ...verdict, clue: cluesFor(p, Math.min(p.placements?.length ?? 0, wordsNamed(p, found) + 1)) };
}

/** The message as it stands: a blank for each letter still dark. */
export const messageText = (letters: readonly (string | null)[], gaps: readonly number[]): string => spaced(letters.map((ch) => ch ?? "_").join(""), gaps);

/** The round intro's score line. */
export const LOOKOUT_CLUES_INTRO = "Find every word; bonuses for speed and for reading the message. Up to {max}.";

const every = (n: number) => (n === 1 ? "each word" : n === 2 ? "every second word" : "every third word");

/** The "?" help and the round intro (wordSearchRev 9). */
export const LOOKOUT_CLUES_INSTRUCTIONS: PuzzleInstructions = {
  goal: "Find every hidden word and read the leftover message.",
  how: [
    { action: "Drag in a straight line", detail: "through a word, from either end." },
    { action: "Each word you find", detail: "lights letters no word uses. Some set a space in the message too." },
    { action: "Read it early:", detail: "tap the gaps to add the missing spaces, then Check. Right, and one more word is uncovered." },
    { action: "Words run", detail: "any way, backwards too, and may share letters (Easy: across and down only).", helpOnly: true },
    { action: "Gold letters", detail: "on the grid belong to the message, never to a word still to find.", helpOnly: true },
    { action: "Each chip shows", detail: "a word’s letter count and lights up when you find it (Expert has no chips). The found word gets a coloured band on the grid.", helpOnly: true },
    { action: "Your own spaces", detail: `come and go freely. A wrong Check costs ${LOOKOUT_PLAY_MISS} of the message’s ${PLAY_SCORE.skill} points; try again while any are left.`, helpOnly: true },
    { action: "Every word found?", detail: "Space the message and Check, or press Done to bank your search without it.", helpOnly: true },
    {
      action: "Levels:",
      detail: `Easy has ${LOOKOUT_PLAY.easy.words} words, across or down; Easy and Normal show how many words the message has, and ${every(LOOKOUT_CLUES.normal.every)} sets a space. Hard has ${LOOKOUT_PLAY.hard.words} words and ${every(LOOKOUT_CLUES.hard.every)} sets one; Expert ${LOOKOUT_PLAY.expert.words} words, no letter counts, misleading starts, and ${every(LOOKOUT_CLUES.expert.every)}. All have ${LOOKOUT_CLUES_CLOCK_MS / 1000} seconds.`,
      helpOnly: true,
    },
  ],
  score: playScoreHelp({
    finish: "find every listed word",
    levels: LOOKOUT_PLAY,
    what: "find the last word",
    skill: { label: "Message", how: `space it right, early or late, less ${LOOKOUT_PLAY_MISS} for each wrong Check` },
    unfinished: "the share of listed words found",
  }),
};
