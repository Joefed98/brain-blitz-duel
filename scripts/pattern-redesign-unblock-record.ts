/**
 * Records pattern-redesign-unblock-check's legacy fixture (scripts/fixtures/pattern-redesign-unblock-legacy.json.gz):
 * Gridlock puzzles dealt live on the tree before the Pattern redesign (unblockRev 4, base f2d73cc2) at every level and
 * a few room seeds, each with every kit level's answer, the flawless line's prefixes, the kit's spam and hand-made
 * Undo / Reset answers, graded there. The check regrades them on the branch and fails on any difference, and deals the
 * same seeds under `pinPrePatternDec14(true)` and fails unless each puzzle is the stored one.
 *
 *   bun scripts/pattern-redesign-unblock-record.ts [--out=<path>]     (run on the base tree, then copy the file back)
 *
 * Recorded on f2d73cc2 (14 Dec 2026), before unblockRev 5; never re-record over it.
 */
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { PuzzleData, UnblockPuzzleData } from "../src/lib/duel/types";
import { KITS } from "./puzzle-fairness/kits";
import { LEVELS, SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";
import { sentAnswer } from "./standard-lib";
import { markerAnswers } from "./pattern-overhaul-unblock-record";

export const REDESIGN_SEEDS = [8100, 8117, 8134, 8151, 8168];
export const REDESIGN_LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type RedesignLevel = (typeof REDESIGN_LEVELS)[number];

export interface RedesignCase {
  level: RedesignLevel;
  seed: number;
  label: string;
  answer: string;
  msLeft: number;
  score: number;
  isCorrect: boolean;
  extra: unknown;
}

/** The deal a room makes at this level and seed (practice and rooms deal through the same call). */
export function dealAt(level: RedesignLevel, seed: number): UnblockPuzzleData {
  return withSeededRandom(seed, () => generatePuzzle("unblock", level === "normal" ? { bankSeed: seed } : { bankSeed: seed, level })) as UnblockPuzzleData;
}

/** Every case for one puzzle (answers built from the dealt puzzle alone, so the check rebuilds the same). */
export function redesignCases(level: RedesignLevel, seed: number, p: UnblockPuzzleData): Omit<RedesignCase, "score" | "isCorrect" | "extra">[] {
  const out: Omit<RedesignCase, "score" | "isCorrect" | "extra">[] = [];
  const limit = puzzleTimeLimitMs(p as PuzzleData);
  const kit = KITS.unblock!;
  const flawless = kit.play(p, makeRng(hashText(`prd:${level}:${seed}:line`)), { ...SKILLS.near, err: 0 }, limit).steps;
  for (const i of [0, Math.floor(flawless.length / 2), flawless.length - 1]) {
    if (i < 0 || !flawless[i]) continue;
    out.push({ level, seed, label: `line ${i + 1}`, answer: sentAnswer(p, flawless.slice(0, i + 1)), msLeft: i === flawless.length - 1 ? Math.max(0, limit - flawless[i]!.atMs) : 0 });
  }
  for (const skill of LEVELS) {
    const play = kit.play(p, makeRng(hashText(`prd:${level}:${seed}:${skill}`)), SKILLS[skill], limit);
    const steps = play.steps.filter((s) => s.atMs <= limit);
    const last = steps[steps.length - 1];
    if (last) out.push({ level, seed, label: skill, answer: sentAnswer(p, steps), msLeft: play.solved ? Math.max(0, limit - last.atMs) : 0 });
  }
  for (const sp of kit.spam(p, makeRng(hashText(`prd:${level}:spam:${seed}`)), limit)) out.push({ level, seed, label: `spam ${sp.label}`, answer: sp.answer, msLeft: 0 });
  for (const m of markerAnswers(p)) out.push({ level, seed, ...m });
  return out;
}

if (import.meta.main) {
  const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "scripts/fixtures/pattern-redesign-unblock-legacy.json.gz";
  const cases: RedesignCase[] = [];
  const puzzles: { level: RedesignLevel; seed: number; puzzle: UnblockPuzzleData }[] = [];
  for (const level of REDESIGN_LEVELS) {
    for (const seed of REDESIGN_SEEDS) {
      const p = dealAt(level, seed);
      puzzles.push({ level, seed, puzzle: p });
      for (const c of redesignCases(level, seed, p)) {
        const g = gradeAnswer(p, c.answer, c.msLeft);
        cases.push({ ...c, score: g.score, isCorrect: g.isCorrect, extra: g.extra ?? null });
      }
    }
  }
  writeFileSync(out, gzipSync(JSON.stringify({ puzzles, cases })));
  const stamps = [...new Set(puzzles.map((x) => `${x.level}:${x.puzzle.unblockRev}`))].join(" ");
  console.log(`wrote ${out}: ${puzzles.length} puzzles (${stamps}), ${cases.length} cases`);
}
