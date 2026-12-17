/**
 * Records the Regions legacy fixture for regions-rev3-check (the Logic redesign, 14 Dec 2026): run on the commit before
 * fillominoRev 3 (f2d73cc2, in its own worktree), it stores, at every level (Normal, Easy, Hard, Expert), the deals
 * rooms made then (fillominoRev 2) and with the Logic overhaul pinned off (fillominoRev 1), each with a set of answers
 * and their grades: a clean finish with a timeline, a finish after a stroke of wrong squares, a finish with no timeline,
 * half the board right with one wrong, an empty board, and the answer at the buzzer.
 *
 *   (in a worktree at f2d73cc2, with this file copied in)
 *   bun scripts/regions-rev3-record.ts --out=<repo>/scripts/fixtures/regions-rev3-legacy.json.gz
 *
 * Only the APIs both trees share (generatePuzzle, gradeAnswer, withSeededRandom, the timeline recorder) are used.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeFillomino } from "../src/lib/duel/fillomino";
import { pinPreLogic2 } from "../src/lib/duel/logicOverhaul2";
import type { FillominoPuzzleData } from "../src/lib/duel/types";
import { sentAnswer } from "./standard-lib";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "scripts/fixtures/regions-rev3-legacy.json.gz";
const LEVELS = [null, "easy", "hard", "expert"] as const;
// 66 (Normal) and 147 (Easy) deal a board whose givens miss a size (a 2): fillominoRev 3 adds one there.
const SEEDS = [3, 41, 207, 5003, 66, 147];

interface Case {
  answer: string;
  msRemaining: number;
  score: number;
  isCorrect: boolean;
  extra: unknown;
}
interface Entry {
  level: string;
  pinned: boolean;
  seed: number;
  puzzle: FillominoPuzzleData;
  cases: Case[];
}

function answersFor(p: FillominoPuzzleData): { answer: string; msRemaining: number }[] {
  const sol = p.solution!;
  const limit = p.timeLimitMs ?? 90_000;
  const blanks = p.givens.flatMap((g, c) => (g ? [] : [c]));
  const enc = (f: (c: number) => number) => encodeFillomino(p.givens.map((g, c) => (g ? g : f(c))));
  const wrong = (c: number) => (sol[c] === 1 ? 2 : 1);
  const finished = enc((c) => sol[c]!);
  const three = new Set(blanks.slice(0, 3));
  const half = new Set(blanks.slice(0, Math.floor(blanks.length / 2)));
  const last = blanks[blanks.length - 1]!;
  return [
    { answer: sentAnswer(p, [{ answer: finished, atMs: 25_000 }]), msRemaining: limit - 25_000 },
    {
      answer: sentAnswer(p, [
        { answer: enc((c) => (three.has(c) ? wrong(c) : 0)), atMs: 2_000 },
        { answer: enc(() => 0), atMs: 3_000 },
        { answer: finished, atMs: 40_000 },
      ]),
      msRemaining: limit - 40_000,
    },
    { answer: finished, msRemaining: limit - 60_000 },
    { answer: enc((c) => (half.has(c) ? sol[c]! : c === last ? wrong(c) : 0)), msRemaining: 0 },
    { answer: enc(() => 0), msRemaining: 0 },
    { answer: enc((c) => (half.has(c) ? sol[c]! : 0)), msRemaining: 0 },
  ];
}

const entries: Entry[] = [];
for (const pinned of [false, true]) {
  pinPreLogic2(pinned);
  for (const level of LEVELS)
    for (const seed of SEEDS) {
      const puzzle = withSeededRandom(seed, () => generatePuzzle("fillomino", { bankSeed: seed, ...(level ? { level } : {}) })) as FillominoPuzzleData;
      const cases = answersFor(puzzle).map(({ answer, msRemaining }) => {
        const g = gradeAnswer(puzzle, answer, msRemaining) as { score: number; isCorrect: boolean; extra?: unknown };
        return { answer, msRemaining, score: g.score, isCorrect: g.isCorrect, extra: g.extra ?? null };
      });
      entries.push({ level: level ?? "normal", pinned, seed, puzzle, cases });
      console.log(`${pinned ? "pinned" : "live"} ${level ?? "normal"} ${seed}: rev ${puzzle.fillominoRev}, ${cases.map((c) => c.score).join(" ")}`);
    }
}
pinPreLogic2(false);
writeFileSync(out, gzipSync(JSON.stringify(entries)));
console.log(`wrote ${entries.length} deals to ${out}`);
