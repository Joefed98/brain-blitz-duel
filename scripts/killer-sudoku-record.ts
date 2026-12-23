/**
 * Records the Box Six legacy fixture for killer-sudoku-check (the Logic redesign, 14 Dec 2026): run on the commit before
 * Killer Sudoku (f2d73cc2, in its own worktree), it stores, at every level (Normal, Easy, Hard, Expert), the deals rooms
 * made then (sudokuRev 1 on depthRev 3), with the Logic overhaul pinned off, and with the scoring standard pinned off
 * (the older score shape), each with a set of answers and their
 * grades: a clean finish with a timeline, a finish after two wrong digits, a finish with no timeline, half the blanks
 * right with one wrong, an empty grid, half right, and every blank wrong.
 *
 *   (in a worktree at f2d73cc2, with this file copied in)
 *   bun scripts/killer-sudoku-record.ts --out=<repo>/scripts/fixtures/killer-sudoku-legacy.json.gz
 *
 * Only the APIs both trees share (generatePuzzle, gradeAnswer, withSeededRandom, the timeline recorder) are used.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeSudoku } from "../src/lib/duel/logic";
import { pinPreLogicOverhaul1 } from "../src/lib/duel/logicOverhaul1";
import { pinPreStandard } from "../src/lib/duel/standard/stamps";
import type { SudokuPuzzleData } from "../src/lib/duel/types";
import { sentAnswer } from "./standard-lib";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "scripts/fixtures/killer-sudoku-legacy.json.gz";
const LEVELS = [null, "easy", "hard", "expert"] as const;
const SEEDS = [3, 41, 207, 5003, 66, 147];

function answersFor(p: SudokuPuzzleData): { answer: string; msRemaining: number }[] {
  const sol = p.solution!;
  const limit = p.timeLimitMs ?? 90_000;
  const blanks = p.givens.flatMap((g, c) => (g ? [] : [c]));
  const enc = (f: (c: number) => number) => encodeSudoku(p.givens.map((g, c) => (g ? g : f(c))));
  const wrong = (c: number) => (sol[c]! % 6) + 1;
  const finished = enc((c) => sol[c]!);
  const two = new Set(blanks.slice(0, 2));
  const half = new Set(blanks.slice(0, Math.floor(blanks.length / 2)));
  const last = blanks[blanks.length - 1]!;
  return [
    { answer: sentAnswer(p, [{ answer: finished, atMs: 25_000 }]), msRemaining: limit - 25_000 },
    {
      answer: sentAnswer(p, [
        { answer: enc((c) => (two.has(c) ? wrong(c) : 0)), atMs: 2_000 },
        { answer: enc(() => 0), atMs: 3_000 },
        { answer: finished, atMs: 40_000 },
      ]),
      msRemaining: limit - 40_000,
    },
    { answer: finished, msRemaining: limit - 60_000 },
    { answer: enc((c) => (half.has(c) ? sol[c]! : c === last ? wrong(c) : 0)), msRemaining: 0 },
    { answer: enc(() => 0), msRemaining: 0 },
    { answer: enc((c) => (half.has(c) ? sol[c]! : 0)), msRemaining: 0 },
    { answer: enc((c) => wrong(c)), msRemaining: 0 },
  ];
}

const entries: { level: string; pinned: boolean; era: string; seed: number; puzzle: SudokuPuzzleData; cases: unknown[] }[] = [];
for (const era of ["live", "preLogicOverhaul1", "preStandard"] as const) {
  const pinned = era !== "live";
  pinPreLogicOverhaul1(era === "preLogicOverhaul1");
  pinPreStandard(era === "preStandard");
  for (const level of LEVELS)
    for (const seed of SEEDS) {
      const puzzle = withSeededRandom(seed, () => generatePuzzle("sudoku", { bankSeed: seed, ...(level ? { level } : {}) })) as SudokuPuzzleData;
      const cases = answersFor(puzzle).map(({ answer, msRemaining }) => {
        const g = gradeAnswer(puzzle, answer, msRemaining) as { score: number; isCorrect: boolean; extra?: unknown };
        return { answer, msRemaining, score: g.score, isCorrect: g.isCorrect, extra: g.extra ?? null };
      });
      entries.push({ level: level ?? "normal", pinned, era, seed, puzzle, cases });
      console.log(`${era} ${level ?? "normal"} ${seed}: rev ${puzzle.sudokuRev} depth ${puzzle.depthRev}, ${cases.map((c) => c.score).join(" ")}`);
    }
}
pinPreLogicOverhaul1(false);
pinPreStandard(false);
writeFileSync(out, gzipSync(JSON.stringify(entries)));
console.log(`wrote ${entries.length} deals to ${out}`);
