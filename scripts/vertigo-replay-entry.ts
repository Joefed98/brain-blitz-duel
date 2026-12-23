/**
 * Prints the one run replay-check needs on vertigoRev 1 (Vertigo, 18 Dec 2026), for appending once at the end of
 * scripts/fixtures/replay-runs.json's `runs` (never rebuilding the file): the oracle (scripts/vertigo-oracle.ts) on a
 * fixed seed at Normal, graded by gradeAnswer. Deterministic.
 *
 *   bun scripts/vertigo-replay-entry.ts
 */
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { vertigoOracleRun } from "./vertigo-oracle";

const SEED = 181227;
const live = generatePuzzle("vertigo") as unknown as Record<string, unknown>;
const puzzle = { ...live, type: "vertigo", seed: SEED } as unknown as Parameters<typeof gradeAnswer>[0];
const run = vertigoOracleRun(SEED, "normal");
const graded = gradeAnswer(puzzle, run.raw, 0);
const entry = { type: "vertigo", label: "oracle run, today's revision (added 2026-12-18)", puzzle, answer: run.raw, score: graded.score };
console.log(JSON.stringify(entry));
