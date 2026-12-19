/**
 * Prints the one run replay-check needs on outpostRev 1 (Outpost, 19 Dec 2026), for appending once at the end of
 * scripts/fixtures/replay-runs.json's `runs` (never rebuilding the file): the oracle (scripts/outpost-oracle.ts) on a
 * fixed seed at Normal, graded by gradeAnswer. Deterministic.
 *
 *   bun scripts/outpost-replay-entry.ts
 */
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { outpostOracleRun } from "./outpost-oracle";

const SEED = 191226;
const live = generatePuzzle("outpost") as unknown as Record<string, unknown>;
const puzzle = { ...live, type: "outpost", seed: SEED } as unknown as Parameters<typeof gradeAnswer>[0];
const run = outpostOracleRun(SEED, "normal");
const graded = gradeAnswer(puzzle, run.raw, 0);
const entry = { type: "outpost", label: "oracle run, today's revision (added 2026-12-19)", puzzle, answer: run.raw, score: graded.score };
console.log(JSON.stringify(entry));
