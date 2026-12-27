/**
 * Writes scripts/fixtures/puzzles-b-legacy.json.gz (puzzles-b-legacy-lib.ts): recorded once on claude/gameplay-batch-dec22
 * at 580bb7eef, before any of the six games changed. It refuses to write over an existing file.
 *
 *   bun scripts/puzzles-b-legacy-record.ts
 */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { LEGACY_FIXTURE, LEGACY_LEVELS, LEGACY_SEEDS, LEGACY_TYPES, beforePuzzlesB, dealAt, legacyAnswers, type LegacyCase } from "./puzzles-b-legacy-lib";

if (existsSync(LEGACY_FIXTURE)) throw new Error(`${LEGACY_FIXTURE} exists: it is the batch's record and is never rebuilt`);
const out: LegacyCase[] = [];
for (const type of LEGACY_TYPES)
  for (const level of LEGACY_LEVELS)
    for (const seed of LEGACY_SEEDS) {
      const puzzle = beforePuzzlesB(() => dealAt(type, level, seed));
      out.push({ type, level, seed, puzzle, answers: legacyAnswers(puzzle, seed).map((a) => ({ ...a, graded: gradeAnswer(puzzle, a.answer, a.msLeft) })) });
    }
writeFileSync(LEGACY_FIXTURE, gzipSync(Buffer.from(JSON.stringify(out)), { level: 9 }));
const by = new Map<string, number[]>();
for (const c of out) by.set(c.type, [...(by.get(c.type) ?? []), ...c.answers.map((a) => (a.graded as { score: number }).score)]);
for (const [t, s] of by) console.log(`${t}: ${s.length} answers, scores ${Math.min(...s)}–${Math.max(...s)}, ${s.filter((x) => x >= 150).length} finishes`);
