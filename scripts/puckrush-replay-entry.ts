/**
 * Prints the one run replay-check needs on puckRev 1 (Puck Rush, 18 Dec 2026), for appending once at the end of
 * scripts/fixtures/replay-runs.json's `runs` (never rebuilding the file): the oracle (scripts/puckrush-oracle.ts) on a
 * fixed seed at Normal, graded by gradeAnswer. Deterministic.
 *
 *   bun scripts/puckrush-replay-entry.ts
 */
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { puckRushOracleRun } from "./puckrush-oracle";

const SEED = 181226;
const live = generatePuzzle("puckrush") as unknown as Record<string, unknown>;
const puzzle = { ...live, type: "puckrush", seed: SEED } as unknown as Parameters<typeof gradeAnswer>[0];
const run = puckRushOracleRun(SEED, "normal");
const graded = gradeAnswer(puzzle, run.raw, 0);
const entry = { type: "puckrush", label: "oracle run, today's revision (added 2026-12-18)", puzzle, answer: run.raw, score: graded.score };
console.log(JSON.stringify(entry));
