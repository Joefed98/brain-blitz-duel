/**
 * Records the Number redesign's legacy fixture: run from a checkout of the base before the redesign (the foundations
 * batch, f2d73cc2) with `scripts/number-redesign/` and this file copied in:
 *   bun scripts/number-redesign-record.ts > scripts/fixtures/number-redesign-legacy.json
 * Every game at every level on seeds 0–5: the dealt puzzle (whole), and each answer graded at three times left.
 */
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { answersFor, LEVELS, NUMBER_REDESIGN_GAMES } from "./number-redesign/answers";
import type { PuzzleType } from "../src/lib/duel/types";

const out: { type: string; level: string; seed: number; puzzle: unknown; grades: { answer: string; ms: number; score: number; isCorrect: boolean; extra: unknown }[] }[] = [];
const games = process.argv.slice(2).length ? process.argv.slice(2) : [...NUMBER_REDESIGN_GAMES];
for (const type of games)
  for (const level of LEVELS)
    for (let seed = 0; seed < 6; seed++) {
      const puzzle = withSeededRandom(seed * 7919 + 11, () => generatePuzzle(type as PuzzleType, level === "normal" ? {} : { level }));
      const grades = [];
      for (const answer of answersFor(puzzle, seed))
        for (const ms of [0, 20_000, 60_000]) {
          const g = gradeAnswer(puzzle, answer, ms);
          grades.push({ answer, ms, score: g.score, isCorrect: g.isCorrect, extra: g.extra ?? null });
        }
      out.push({ type, level, seed, puzzle, grades });
    }
console.log(JSON.stringify(out));
