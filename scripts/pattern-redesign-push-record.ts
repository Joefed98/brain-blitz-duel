/**
 * Records pattern-redesign-push-check's legacy fixture (scripts/fixtures/pattern-redesign-push-legacy.json.gz): Heave
 * puzzles as rooms dealt them before the Pattern redesign (pushRev 3, at Normal and each level), each with the
 * fairness kit's answers (the empty answer, the kit's spam, and each skill level's middle and last answer, at its own
 * time and at the buzzer, timelines attached as the phone sends them), graded before the redesign. The check regrades
 * every case on the branch (the stored puzzle, so its own stamp) and fails on any difference, and deals each seed again
 * with `pinPrePatternDec14(true)` and fails unless it is the stored puzzle.
 *
 *   bun scripts/pattern-redesign-push-record.ts [--out=<path>]
 *
 * Recorded on the base f2d73cc2 (14 Dec 2026), before Heave's redesign; never re-record over it.
 */
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { PushPuzzleData } from "../src/lib/duel/types";
import { KITS } from "./puzzle-fairness/kits";
import { LEVELS, SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";
import { sentAnswer } from "./standard-lib";

export const PUSH_REDESIGN_SEEDS = [14_120, 14_137, 14_154, 14_171];
export const PUSH_REDESIGN_LEVELS = ["normal", "easy", "hard", "expert"] as const;
export type PushRedesignLevel = (typeof PUSH_REDESIGN_LEVELS)[number];

export interface PushRedesignCase {
  level: PushRedesignLevel;
  seed: number;
  label: string;
  answer: string;
  msLeft: number;
  score: number;
  isCorrect: boolean;
  extra: unknown;
}

/** A room's deal at a level (Normal: no level), seeded as rooms seed it. */
export function dealPushAt(level: PushRedesignLevel, seed: number): PushPuzzleData {
  const context = level === "normal" ? { bankSeed: seed } : { bankSeed: seed, level };
  return withSeededRandom(seed, () => generatePuzzle("push", context as never)) as PushPuzzleData;
}

/** The answers recorded for one puzzle (labels and times), before grading. */
export function pushRedesignAnswers(seed: number, puzzle: PushPuzzleData): { label: string; answer: string; msLeft: number }[] {
  const kit = KITS.push!;
  const limit = puzzleTimeLimitMs(puzzle);
  const out: { label: string; answer: string; msLeft: number }[] = [{ label: "nothing", answer: kit.nothing(puzzle), msLeft: 0 }];
  for (const spam of kit.spam(puzzle, makeRng(hashText(`push:redesign:${seed}`)), limit).slice(0, 2)) {
    out.push({ label: `spam ${spam.label}`, answer: spam.answer, msLeft: 0 });
  }
  for (const level of LEVELS) {
    const play = kit.play(puzzle, makeRng(hashText(`push:redesign:${seed}:${level}`)), SKILLS[level], limit);
    const inTime = play.steps.filter((x) => x.atMs <= limit);
    for (const [name, at] of [["middle", Math.floor(inTime.length / 2)], ["last", inTime.length - 1]] as const) {
      const step = inTime[at];
      if (!step) continue;
      const answer = sentAnswer(puzzle, inTime.slice(0, at + 1));
      out.push({ label: `${level} ${name}`, answer, msLeft: Math.max(0, limit - step.atMs) }, { label: `${level} ${name} buzzer`, answer, msLeft: 0 });
    }
  }
  return out;
}

if (import.meta.main) {
  const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "scripts/fixtures/pattern-redesign-push-legacy.json.gz";
  const puzzles: { level: PushRedesignLevel; seed: number; puzzle: PushPuzzleData }[] = [];
  const cases: PushRedesignCase[] = [];
  for (const level of PUSH_REDESIGN_LEVELS) {
    for (const seed of PUSH_REDESIGN_SEEDS) {
      const puzzle = dealPushAt(level, seed);
      puzzles.push({ level, seed, puzzle });
      for (const a of pushRedesignAnswers(seed, puzzle)) {
        const g = gradeAnswer(puzzle, a.answer, a.msLeft);
        cases.push({ level, seed, ...a, score: g.score, isCorrect: g.isCorrect, extra: g.extra ?? null });
      }
    }
  }
  writeFileSync(out, gzipSync(JSON.stringify({ recordedOn: "f2d73cc2 (14 Dec 2026), before Heave's redesign", puzzles, cases })));
  console.log(`${cases.length} cases on ${puzzles.length} puzzles recorded to ${out}`);
}
