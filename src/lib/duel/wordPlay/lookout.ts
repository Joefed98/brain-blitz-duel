/**
 * Lookout `wordSearchRev 8` (the Word gameplay build, 22 Dec 2026, docs/gameplay/games/wordsearch.md), shared by the
 * phone and the server, pure.
 *
 * - Finding every listed word is the finish. The letters no listed word uses then light up: in reading order they spell a
 *   short message with its spaces missing.
 * - The final challenge: put the spaces back (a tap on a gap adds or removes one, free) and Check. A right Check ends the
 *   run; a wrong one costs 5 of the message's 20 points. Done banks the search at once.
 * - The speed points count the time to the last listed word, so the message never costs any.
 *
 * The answer: the drags as every Lookout answer writes them ("start.end,start.end"), then for each Check "|" and its
 * gaps ("4.7.10": a space after the 4th, 7th and 10th letter; "-" for none).
 */
import type { Level } from "@/lib/levels/levels";
import type { PuzzleInstructions } from "../instructions";
import type { WordSearchPuzzleData } from "../types";
import { wsDecode, wsEncode, wsGrade, wsRowsOf } from "../wordSearch";
import { playScoreHelp, PLAY_SCORE } from "./score";

/** What the message's spacing guide shows: its word lengths, how many words it has, or nothing. */
export type LookoutGuide = "lengths" | "count" | "none";

/**
 * Trial (Joe's tuning): each level's board, words, guide, clock and full-speed time. The grid is as big as its words and
 * a short message need, because every letter no word uses is part of the message. `shared`: squares used by two or more
 * words; `starts`: listed words whose first three letters also stand somewhere else in the grid.
 */
export const LOOKOUT_PLAY: Readonly<
  Record<Level, { cols: number; rows: number; words: number; diagonal: boolean; guide: LookoutGuide; chips: boolean; shared: number; starts: number; timeLimitMs: number; fullByMs: number }>
> = {
  easy: { cols: 7, rows: 7, words: 5, diagonal: false, guide: "lengths", chips: true, shared: 0, starts: 0, timeLimitMs: 120_000, fullByMs: 40_000 },
  normal: { cols: 7, rows: 8, words: 6, diagonal: true, guide: "count", chips: true, shared: 0, starts: 0, timeLimitMs: 120_000, fullByMs: 40_000 },
  hard: { cols: 8, rows: 9, words: 8, diagonal: true, guide: "none", chips: true, shared: 3, starts: 0, timeLimitMs: 100_000, fullByMs: 45_000 },
  expert: { cols: 9, rows: 9, words: 10, diagonal: true, guide: "none", chips: false, shared: 3, starts: 3, timeLimitMs: 90_000, fullByMs: 60_000 },
};
/** Points of the message's 20 a wrong Check costs. */
export const LOOKOUT_PLAY_MISS = 5;
/** The live check's word for "is this spacing right?" (the paths of every listed word go with it). */
export const LOOKOUT_SPACE = "lookout-space";

const MAX_CHECKS = 60;

/** The spaces of a message as gaps: after how many letters each one stands. */
export function gapsOf(line: string): number[] {
  const out: number[] = [];
  let n = 0;
  for (const word of line.split(" ").slice(0, -1)) out.push((n += word.length));
  return out;
}

/** The letters with their spaces in. */
export function spaced(letters: string, gaps: readonly number[]): string {
  const at = new Set(gaps);
  return [...letters].map((ch, i) => (i > 0 && at.has(i) ? ` ${ch}` : ch)).join("");
}

export function encodeLookout(selections: readonly number[][], checks: readonly (readonly number[])[]): string {
  return [wsEncode(selections), ...checks.map((g) => (g.length ? [...g].sort((a, b) => a - b).join(".") : "-"))].join("|");
}

/** The drags' part of an answer (all of it on the stamps before). */
export const lookoutDrags = (answer: string | null | undefined): string => String(answer ?? "").split("|")[0]!;

export function decodeLookout(answer: string, size: number, rows: number): { drags: number[][]; checks: number[][] } {
  const [drags, ...checks] = String(answer ?? "").split("|");
  return {
    drags: wsDecode(drags ?? "", size, rows),
    checks: checks.slice(0, MAX_CHECKS).map((c) => [...new Set(c.split(".").map(Number).filter((n) => Number.isInteger(n) && n > 0))].sort((a, b) => a - b)),
  };
}

const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** True when these gaps are the message's spacing, or one of the others that read just as well. */
export function rightSpacing(puzzle: WordSearchPuzzleData, gaps: readonly number[]): boolean {
  const sorted = [...gaps].sort((a, b) => a - b);
  return (puzzle.messages ?? []).some((line) => same(gapsOf(line), sorted));
}

export interface LookoutReplay {
  /** Listed words found, as placement indices. */
  found: number[];
  wrong: number;
  finished: boolean;
  /** Wrong Checks before the right one (Checks sent before every word was found never count). */
  failed: number;
  spacedRight: boolean;
}

export function replayLookout(puzzle: WordSearchPuzzleData, answer: string): LookoutReplay {
  const listed = puzzle.placements ?? [];
  const { drags, checks } = decodeLookout(answer, puzzle.size, wsRowsOf(puzzle));
  const g = wsGrade(listed, drags);
  const finished = listed.length > 0 && g.found.length === listed.length;
  const right = finished ? checks.findIndex((c) => rightSpacing(puzzle, c)) : -1;
  return { found: g.found, wrong: g.wrong, finished, failed: finished ? (right < 0 ? checks.length : right) : 0, spacedRight: right >= 0 };
}

/** The live answer to a Check: true only once every listed path is proved. */
export function checkLookoutSpacing(puzzle: WordSearchPuzzleData, encoded: readonly string[], gaps: readonly number[]) {
  const listed = puzzle.placements ?? [];
  const all = listed.length > 0 && wsGrade(listed, wsDecode(encoded.join(","), puzzle.size, wsRowsOf(puzzle))).found.length === listed.length;
  return { valid: all && rightSpacing(puzzle, gaps), points: 0, word: "" };
}

/** What the message still pays after `failed` wrong Checks. */
export const messageWorth = (failed: number): number => Math.max(0, PLAY_SCORE.skill - LOOKOUT_PLAY_MISS * failed);

const N = LOOKOUT_PLAY.normal;

/** The round intro's score line. */
export const LOOKOUT_PLAY_INTRO = "Find every word; bonuses for speed and for spacing the message. Up to {max}.";

/** The "?" help and the round intro (wordSearchRev 8). */
export const LOOKOUT_PLAY_INSTRUCTIONS: PuzzleInstructions = {
  goal: `Find the hidden theme words (${N.words} on Normal), then read the message their unused letters spell.`,
  how: [
    { action: "Drag in a straight line", detail: "through a word, from either end." },
    { action: "Find every word", detail: "to finish. The letters no word used then light up." },
    { action: "Tap the gaps", detail: "between those letters to space the message, then Check." },
    { action: "Words run", detail: "any way, backwards too, and may share letters (Easy: across and down only).", helpOnly: true },
    { action: "Each chip shows", detail: "a word’s letter count and lights up when you find it. The found word gets a coloured band on the grid.", helpOnly: true },
    { action: "Adding and removing spaces", detail: `is free. A wrong Check costs ${LOOKOUT_PLAY_MISS} of the message’s ${PLAY_SCORE.skill} points; try again while there is time.`, helpOnly: true },
    { action: "Done", detail: "banks your search at once, without the message.", helpOnly: true },
    {
      action: "Levels:",
      detail: `Easy has ${LOOKOUT_PLAY.easy.words} words, across or down, and shows the message’s word lengths, ${LOOKOUT_PLAY.easy.timeLimitMs / 1000} seconds; Normal shows how many words the message has; Hard has ${LOOKOUT_PLAY.hard.words} words and no guide, ${LOOKOUT_PLAY.hard.timeLimitMs / 1000} seconds; Expert ${LOOKOUT_PLAY.expert.words} words, no letter counts and misleading starts, ${LOOKOUT_PLAY.expert.timeLimitMs / 1000} seconds.`,
      helpOnly: true,
    },
  ],
  score: playScoreHelp({
    finish: "find every listed word",
    fullByMs: N.fullByMs,
    what: "find the last word",
    skill: { label: "Message", how: `space it right, less ${LOOKOUT_PLAY_MISS} for each wrong Check` },
    unfinished: "the share of listed words found",
  }),
};
