/**
 * Records the legacy fixture for pattern-redesign-flow-check (the Pattern redesign, 14 Dec 2026): Chroma Lines as the
 * tree before the redesign dealt and graded it, on flowRev 3 (Easy, Normal, Hard, Expert, by the room seed) and flowRev
 * 2 (pinned with pinPrePatternNov15). Each board is played by the fairness kit at every skill (the full run with its
 * draft timeline, and the run cut short at the buzzer), at nothing and at random, with the score and extra the tree
 * graded. Run on the base tree (f2d73cc2); the check regrades every entry on today's tree and fails on any difference,
 * and deals each recorded board again with the redesign pinned off (pinPrePatternDec14) to prove the deal unchanged.
 *
 *   bun scripts/pattern-redesign-flow-record.ts [--out=scripts/fixtures/pattern-redesign-flow-legacy.json.gz]
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { pinPrePatternNov15 } from "../src/lib/duel/patternNov15";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData } from "../src/lib/duel/types";
import { LEVELS, SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";
import { sentAnswer } from "./standard-lib";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "scripts/fixtures/pattern-redesign-flow-legacy.json.gz";
const SEEDS = [7301, 7319, 7333, 7349];
const GAME_LEVELS = ["easy", "normal", "hard", "expert"] as const;
const kit = KITS.flow!;
type Deal = { seed: number; level: string; era: string };
const puzzles: PuzzleData[] = [];
const deals: Deal[] = [];
const cases: { p: number; answer: string; msLeft: number; score: number; correct: boolean; extra: unknown }[] = [];

function deal(seed: number, level: string): PuzzleData {
  return withSeededRandom(seed, () => generatePuzzle("flow", level === "normal" ? { bankSeed: seed } : ({ bankSeed: seed, level } as never)));
}

function record(p: PuzzleData, d: Deal): void {
  const pi = puzzles.push(p) - 1;
  deals.push(d);
  const limit = puzzleTimeLimitMs(p);
  const add = (answer: string, msLeft: number) => {
    const g = gradeAnswer(p, answer, msLeft);
    cases.push({ p: pi, answer, msLeft, score: g.score, correct: g.isCorrect, extra: g.extra ?? null });
  };
  const tag = `prf:${d.era}:${d.level}:${d.seed}`;
  add(kit.nothing(p), 0);
  for (const s of kit.spam(p, makeRng(hashText(`${tag}:spam`)), limit)) add(s.answer, 0);
  for (const skill of LEVELS) {
    const play = kit.play(p, makeRng(hashText(`${tag}:${skill}`)), SKILLS[skill], limit);
    const inTime = play.steps.filter((s) => s.atMs <= limit);
    if (!inTime.length) continue;
    const last = inTime[inTime.length - 1]!;
    add(sentAnswer(p, inTime), Math.max(0, limit - last.atMs));
    const half = inTime.slice(0, Math.max(1, Math.floor(inTime.length / 2)));
    add(sentAnswer(p, half), 0);
  }
}

for (const seed of SEEDS) {
  for (const level of GAME_LEVELS) record(deal(seed, level), { seed, level, era: "rev3" });
  const before = pinPrePatternNov15(true);
  try {
    record(deal(seed, "normal"), { seed, level: "normal", era: "rev2" });
  } finally {
    pinPrePatternNov15(before);
  }
}
writeFileSync(out, gzipSync(JSON.stringify({ recorded: "base f2d73cc2, before the Pattern redesign's Chroma Lines (14 Dec 2026)", puzzles, deals, cases })));
console.log(`wrote ${out}: ${puzzles.length} puzzles, ${cases.length} cases`);
console.log("stamps", puzzles.map((p) => (p as { flowRev?: number }).flowRev).join(","));
