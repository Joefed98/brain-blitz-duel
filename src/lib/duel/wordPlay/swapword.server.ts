/** Swapword `swapwordRev 9`: the deal, the live marks and the grade, server only (rules in swapword.ts). */
import type { Level } from "@/lib/levels/levels";
import type { Graded } from "../resultShape";
import { decodeSwapwordFor, encodeSwapword, SW_EXPERT_LATTICE, SW_HARD_LATTICE, SW_NORMAL_LATTICE, swapwordMarks, swLatticeOf, type SwLattice, type SwView } from "../swapword";
import type { SwapwordPuzzleData } from "../types";
import { rngBelow, seededRng, wordGameSeed } from "../wordSeed.server";
import type { PlayInput } from "./grade.server";
import { playEfficiency, playFinish, playSpeed, playUnfinished } from "./score";
import { WORD_PLAY_STAMPS } from "./stamps";
import { levelPace2Live } from "../levelPace";
import { replaySwaps, solvedWords, SWAPWORD_PACE2_MADE, SWAPWORD_PLAY, swapShare } from "./swapword";
import { SWAPWORD_PLAY_BANK, type SwapwordBankEntry } from "./swapwordBank.server";

export const swapwordPlayLattice = (level: Level): SwLattice => (level === "hard" ? SW_HARD_LATTICE : level === "expert" ? SW_EXPERT_LATTICE : SW_NORMAL_LATTICE);

export function swapwordPuzzle(level: Level, [solution, start, repair]: SwapwordBankEntry): SwapwordPuzzleData {
  const s = SWAPWORD_PLAY[level];
  const par = repair.split(",").length;
  const lattice = swapwordPlayLattice(level);
  return {
    type: "swapword",
    swapwordRev: WORD_PLAY_STAMPS.swapword!.rev,
    start,
    minSwaps: par,
    maxSwaps: par + s.spare,
    solution,
    repair,
    timeLimitMs: s.timeLimitMs,
    fullByMs: s.fullByMs,
    ...(s.lattice ? { lattice: { cols: lattice.cols, rows: lattice.rows, cells: [...lattice.cells], slots: lattice.slots.map((x) => ({ ...x })) } } : {}),
  };
}

export function dealSwapwordPlay(level: Level, seed: number | undefined): SwapwordPuzzleData {
  const bank = SWAPWORD_PLAY_BANK[level];
  const entry = bank[rngBelow(seededRng(wordGameSeed(`swapword:play:${level}`, seed)), bank.length)]!;
  const made = levelPace2Live() ? (SWAPWORD_PACE2_MADE[level] ?? 0) : 0;
  if (!made) return swapwordPuzzle(level, entry);
  // The fewest swaps left once some of a fewest-swaps repair are made is the rest of it.
  const [solution, start, repair] = entry;
  const swaps = repair.split(",");
  const from = replaySwaps(start, decodeSwapwordFor(swapwordPuzzle(level, entry), swaps.slice(0, made).join(",")), made, solution).board;
  return swapwordPuzzle(level, [solution, from, swaps.slice(made).join(",")]);
}

/** Live check: the marks for the board the swaps lead to. */
export function swapwordPlayView(p: SwapwordPuzzleData, moves: string): SwView {
  const swaps = decodeSwapwordFor(p, moves);
  const run = replaySwaps(p.start, swaps, p.maxSwaps, p.solution ?? "");
  return { marks: swapwordMarks(run.board, p.solution ?? "", swLatticeOf(p)), swaps: run.swaps, solved: run.solved, over: run.over, count: swaps.length };
}

export function gradeSwapwordPlay(p: SwapwordPuzzleData, { answer, msLeft, limitMs }: PlayInput): Graded {
  const solution = p.solution ?? "";
  const run = replaySwaps(p.start, decodeSwapwordFor(p, answer), p.maxSwaps, solution);
  const words = solvedWords(p, run.board);
  const score = run.solved
    ? playFinish(playSpeed(limitMs - msLeft, limitMs, p.fullByMs ?? limitMs), playEfficiency(run.swaps, p.minSwaps, p.maxSwaps), "swaps")
    : playUnfinished(swapShare(p.start, run.board, solution));
  return {
    answer: encodeSwapword(run.counted),
    score: score.score,
    isCorrect: run.solved,
    correctCount: words,
    errors: Math.max(0, run.swaps - p.minSwaps),
    reactionAvgMs: null,
    storedMs: msLeft,
    extra: { solved: run.solved, swaps: run.swaps, minSwaps: p.minSwaps, words, wordsOf: swLatticeOf(p).slots.length, parts: score.parts, standard: 1 },
  };
}
