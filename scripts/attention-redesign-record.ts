/**
 * Records the legacy fixture for attention-redesign-check (the Attention redesign, 14 Dec 2026): Double Take, Labyrinth,
 * Bomb Defusal and Matchmaker as rooms and practice dealt them before the redesign (every level), dealt and graded by
 * the base tree. Run it in a checkout of the base (it only uses APIs the base has):
 *
 *   bun scripts/attention-redesign-record.ts --out=<path>/scripts/fixtures/attention-redesign-legacy.json.gz
 *
 * Each deal is stored with its seed and level, so the check can prove that, with the redesign pinned off
 * (`pinPreAttentionRedesign(true)`), the same seed deals the same puzzle; each case is a real answer as a phone sends
 * it (every prefix of kit play at three skills, and the kit's spam) graded at three times left.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { withSeededRandom } from "../src/lib/duel/random";
import { KITS } from "./puzzle-fairness/kits";
import { SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";
import { sentAnswer } from "./standard-lib";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "scripts/fixtures/attention-redesign-legacy.json.gz";
const GAMES: PuzzleType[] = ["spotdiff", "maze", "bomb", "pairmatch"];
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const SEEDS = [14_001, 14_029, 14_057];

interface Deal { type: PuzzleType; level: string; seed: number; puzzle: PuzzleData }
const deals: Deal[] = [];
const cases: { d: number; answer: string; msLeft: number; score: number; correct: boolean; extra: unknown }[] = [];

for (const type of GAMES) {
  const kit = KITS[type]!;
  for (const level of LEVELS) {
    for (const seed of SEEDS) {
      const ctx = level === "normal" ? { bankSeed: seed } : { bankSeed: seed, level };
      const puzzle = withSeededRandom(seed, () => generatePuzzle(type, ctx as never));
      const index = deals.push({ type, level, seed, puzzle }) - 1;
      const limit = puzzleTimeLimitMs(puzzle);
      const answers: string[] = [];
      for (const skill of ["average", "good", "near"] as const) {
        const steps = kit.play(puzzle, makeRng(hashText(`attn-r:${type}:${level}:${seed}:${skill}`)), SKILLS[skill], limit).steps.map((s) => ({ answer: s.answer, atMs: s.atMs }));
        const stride = Math.max(1, Math.floor(steps.length / 6));
        for (let i = stride; i <= steps.length; i += stride) answers.push(sentAnswer(puzzle, steps.slice(0, i)));
        if (steps.length) answers.push(sentAnswer(puzzle, steps));
      }
      answers.push(...kit.spam(puzzle, makeRng(hashText(`attn-r:${type}:${level}:${seed}:spam`)), limit).map((s) => s.answer));
      answers.push("");
      for (const answer of new Set(answers)) {
        for (const msLeft of [0, Math.round(limit * 0.4), limit - 8_000]) {
          const g = gradeAnswer(puzzle, answer, msLeft);
          cases.push({ d: index, answer, msLeft, score: g.score, correct: g.isCorrect, extra: g.extra ?? null });
        }
      }
    }
  }
}
writeFileSync(out, gzipSync(JSON.stringify({ deals, cases })));
console.log(`${deals.length} deals, ${cases.length} cases → ${out}`);
