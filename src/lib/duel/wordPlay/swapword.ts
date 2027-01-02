/**
 * Swapword `swapwordRev 9` (the Word gameplay build, 22 Dec 2026, docs/gameplay/games/swapword.md), shared by the phone
 * and the server, pure. The crossing words, the clue colours and the swap limit stay; new:
 *
 * - boards are scrambled in loops of three and four tiles (A sits where B belongs, B where C does…), so a swap can put
 *   one tile home and leave the next one ready;
 * - every tile can be moved, a gold one too; an exchange of two equal letters is refused and costs nothing;
 * - the last allowed swap is scored before the limit ends the round;
 * - 20 points for par swaps, falling evenly to 0 at the limit; unfinished, the tiles put home less the ones moved out.
 */
import type { Level } from "@/lib/levels/levels";
import type { PuzzleInstructions } from "../instructions";
import { decodeSwapwordFor, replaySwapword, swGeometry, swLatticeOf, type SwReplay, type SwSwap } from "../swapword";
import type { SwapwordPuzzleData } from "../types";
import { playScoreHelp } from "./score";
import { usesWordPlay } from "./stamps";

/**
 * Trial (Joe's tuning): each level's board, how many tiles start out of place, the loops they are scrambled in (3 or 4
 * long), how many of the tiles where two words cross start wrong at least (shared mistakes), the spare swaps over par,
 * the clock and the full-speed time.
 */
export const SWAPWORD_PLAY: Readonly<
  Record<Level, { lattice?: "hard" | "expert"; moved: readonly [min: number, max: number]; crossings: number; spare: number; timeLimitMs: number; fullByMs: number }>
> = {
  easy: { moved: [9, 11], crossings: 2, spare: 16, timeLimitMs: 120_000, fullByMs: 45_000 },
  normal: { moved: [15, 17], crossings: 4, spare: 12, timeLimitMs: 120_000, fullByMs: 60_000 },
  hard: { lattice: "hard", moved: [21, 24], crossings: 6, spare: 8, timeLimitMs: 110_000, fullByMs: 70_000 },
  expert: { lattice: "expert", moved: [26, 29], crossings: 6, spare: 6, timeLimitMs: 110_000, fullByMs: 75_000 },
};

/** The second lap (paceRev 2): this many of the board's own repair swaps already made, so a good player can finish Hard. */
export const SWAPWORD_PACE2_MADE: Partial<Record<Level, number>> = { hard: 2 };

export interface SwPlayReplay extends SwReplay {
  /** The swaps that counted, in order. */
  counted: SwSwap[];
}

/** Applies the swaps: equal letters are skipped free; nothing after the board is solved or the limit is spent. */
export function replaySwaps(start: string, swaps: readonly SwSwap[], maxSwaps: number, solution?: string): SwPlayReplay {
  const board = [...start];
  const counted: SwSwap[] = [];
  let solved = solution !== undefined && start === solution;
  for (const [a, b] of swaps) {
    if (solved || counted.length >= maxSwaps) break;
    if (board[a] === board[b]) continue;
    [board[a], board[b]] = [board[b]!, board[a]!];
    counted.push([a, b]);
    solved = solution !== undefined && board.join("") === solution;
  }
  return { board: board.join(""), swaps: counted.length, solved, over: !solved && counted.length >= maxSwaps, counted };
}

/** A stored round's board after an answer, on its own stamp's rules. */
export function runSwapword(p: SwapwordPuzzleData, answer: string): SwReplay {
  const swaps = decodeSwapwordFor(p, answer);
  return usesWordPlay(p, "swapword") ? replaySwaps(p.start, swaps, p.maxSwaps, p.solution) : replaySwapword(p.start, swaps, p.maxSwaps, p.solution);
}

/** The words standing solved on a board. */
export function solvedWords(p: SwapwordPuzzleData, board: string): number {
  return swGeometry(swLatticeOf(p)).slotTiles.filter((tiles) => tiles.every((t) => board[t] === p.solution?.[t])).length;
}

/** The unfinished round's share: tiles put home less tiles moved out of theirs, over the tiles that started wrong. */
export function swapShare(start: string, board: string, solution: string): number {
  const home = (b: string) => [...solution].filter((ch, t) => b[t] === ch).length;
  const wrong = solution.length - home(start);
  return wrong > 0 ? Math.max(0, home(board) - home(start)) / wrong : 0;
}

const N = SWAPWORD_PLAY.normal;
const E = SWAPWORD_PLAY.easy;
const H = SWAPWORD_PLAY.hard;
const X = SWAPWORD_PLAY.expert;

/** The round intro's score line. */
export const SWAPWORD_PLAY_INTRO = "Mend every word; bonuses for speed and for few swaps. Up to {max}.";

/** The "?" help and the round intro (swapwordRev 9). */
export const SWAPWORD_PLAY_INSTRUCTIONS: PuzzleInstructions = {
  goal: "Swap tiles until every word reads correctly, in as few swaps as you can.",
  how: [
    { action: "Drag a tile onto another", detail: "to swap them. The words they belong to light up first." },
    { action: "Gold", detail: "is in place; mint belongs elsewhere in its word; cream fits neither of its words." },
    { action: "The flag", detail: "shows the fewest swaps that mend the board. The arrows show how many you have left." },
    { action: "Or tap one tile", detail: "then the other.", helpOnly: true },
    { action: "Mint tiles", detail: "belong elsewhere in a word through them; cream tiles fit neither word. A letter shows mint only as often as it is still needed.", helpOnly: true },
    { action: "Every swap counts,", detail: "a swap back too. Two tiles with the same letter can’t be swapped, and trying costs nothing.", helpOnly: true },
    { action: "Tiles are out of place in loops.", detail: "If three squares hold B, C, A and need A, B, C, two swaps mend them.", helpOnly: true },
    { action: "Spare swaps", detail: `over the fewest: ${E.spare} on Easy, ${N.spare} on Normal, ${H.spare} on Hard, ${X.spare} on Expert. The round ends when they are spent, after your last swap is counted.`, helpOnly: true },
    {
      action: "Levels:",
      detail: `Easy has fewer tiles out of place and ${E.spare} spare swaps, ${E.timeLimitMs / 1000} seconds; Hard three loops of words, 30 tiles on a bigger board and ${H.spare} spare swaps, ${H.timeLimitMs / 1000} seconds; Expert six 7-letter words, 33 tiles and ${X.spare} spare swaps, ${X.timeLimitMs / 1000} seconds.`,
      helpOnly: true,
    },
  ],
  score: playScoreHelp({
    finish: "mend every word",
    levels: SWAPWORD_PLAY,
    skill: { label: "Swaps", how: "all of it at the fewest swaps, then evenly down to 0 at the swap limit" },
    unfinished: "tiles put in place, less any moved out of place",
  }),
};
