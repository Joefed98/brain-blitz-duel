/**
 * Writes scripts/fixtures/pattern-dec22-legacy.json.gz (pattern-dec22-legacy-lib.ts): recorded once on main 73e2e2bc2,
 * before any game of the 22 Dec 2026 Pattern gameplay build changed. It refuses to write over an existing file.
 *
 *   bun scripts/pattern-dec22-legacy-record.ts
 */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { LEGACY_FIXTURE, LEGACY_LEVELS, LEGACY_SEEDS, LEGACY_TYPES, beforeDec22, dealAt, legacyAnswers, type LegacyCase } from "./pattern-dec22-legacy-lib";

if (existsSync(LEGACY_FIXTURE)) throw new Error(`${LEGACY_FIXTURE} exists: it is main's record and is never rebuilt`);
const out: LegacyCase[] = [];
for (const type of LEGACY_TYPES)
  for (const level of LEGACY_LEVELS)
    for (const seed of LEGACY_SEEDS) {
      const puzzle = beforeDec22(() => dealAt(type, level, seed));
      out.push({ type, level, seed, puzzle, answers: legacyAnswers(puzzle, seed).map((a) => ({ ...a, graded: gradeAnswer(puzzle, a.answer, a.msLeft) })) });
    }
writeFileSync(LEGACY_FIXTURE, gzipSync(Buffer.from(JSON.stringify(out)), { level: 9 }));
const by = new Map<string, number[]>();
for (const c of out) by.set(c.type, [...(by.get(c.type) ?? []), ...c.answers.map((a) => (a.graded as { score: number }).score)]);
for (const [t, s] of by) console.log(`${t}: ${s.length} answers, scores ${Math.min(...s)}–${Math.max(...s)}, ${s.filter((x) => x >= 150).length} finishes`);
