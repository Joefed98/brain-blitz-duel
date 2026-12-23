/**
 * Appends the one run replay-check needs on each new stamp of the four Sports games whose control changed on 23 Dec 2026
 * at the end of scripts/fixtures/replay-runs.json's `runs`: the game's own proved run, graded by gradeAnswer. Every stored
 * run stays byte for byte; an entry already there is never written again.
 *
 *   bun scripts/sports-controls-replay-entries.ts <type>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

const PATH = "scripts/fixtures/replay-runs.json";
const type = process.argv[2] as PuzzleType;

/** The stamp and a perfect run of a dealt Normal puzzle. */
const RUNS: Partial<Record<PuzzleType, { stamp: string; rev: number; run: () => Promise<{ over: Record<string, unknown>; raw: string }> }>> = {
  puckrush: {
    stamp: "puckRev",
    rev: 3,
    run: async () => {
      const { puckRushOracleRun } = await import("./puckrush-oracle");
      return { over: { seed: 231226 }, raw: puckRushOracleRun(231226, "normal", 3).raw };
    },
  },
  homerun: {
    stamp: "homerunRev",
    rev: 9,
    run: async () => {
      const { oracleRunV9, rawV9 } = await import("./homerun-v9-oracle");
      const { HOMERUN_DEAL_V8 } = await import("../src/lib/duel/homerunDealV8.server");
      const seed = HOMERUN_DEAL_V8.normal[0]!;
      return { over: { seed }, raw: rawV9(seed, oracleRunV9(seed, "normal", "power").events, "normal") };
    },
  },
  minigolf: {
    stamp: "golfRev",
    rev: 7,
    run: async () => {
      const { rawV7, witnessV7 } = await import("./minigolf-v7-play");
      const { withSeededRandom } = await import("../src/lib/duel/random");
      const { generateMinigolf } = await import("../src/lib/duel/sports.server");
      const p = withSeededRandom(231227, () => generateMinigolf("normal"));
      return { over: { ...p }, raw: rawV7(p, "normal", witnessV7()).raw };
    },
  },
  pool: {
    stamp: "poolRev",
    rev: 9,
    run: async () => {
      const { playV8, POOL_WITNESS_V8 } = await import("./pool-bank-v8");
      const { POOL_BANK_V8 } = await import("../src/lib/duel/poolBankV8.server");
      const seed = POOL_BANK_V8.normal[0]!;
      const shots = (JSON.parse(readFileSync(POOL_WITNESS_V8, "utf8")) as Record<string, number[][]>)[`normal:${seed}`]!;
      return { over: { seed }, raw: playV8(seed, shots.map(([a, b, c, d]) => ({ a: a!, b: b!, c: c!, d: d! })), "normal").raw };
    },
  },
};

const spec = RUNS[type];
if (!spec) throw new Error(`no entry for ${type}`);
const text = readFileSync(PATH, "utf8");
const stored = JSON.parse(text) as { runs: { type: string; puzzle: Record<string, unknown> }[] };
if (stored.runs.some((r) => r.type === type && r.puzzle[spec.stamp] === spec.rev)) {
  console.log(`${type} ${spec.stamp} ${spec.rev} is already stored: nothing written`);
} else {
  const { over, raw } = await spec.run();
  const puzzle = { ...(generatePuzzle(type) as unknown as Record<string, unknown>), ...over } as unknown as PuzzleData;
  if ((puzzle as unknown as Record<string, unknown>)[spec.stamp] !== spec.rev) throw new Error(`${type} is not dealt on ${spec.stamp} ${spec.rev}`);
  const { score } = gradeAnswer(puzzle, raw, 0);
  if (score !== 200) throw new Error(`${type}: the proved run scores ${score}`);
  const entry = JSON.stringify({ type, label: "proved run, today's revision (added 2026-12-23)", puzzle, answer: raw, score });
  const cut = text.indexOf('],"puzzles":');
  if (cut < 0 || text.indexOf('],"puzzles":', cut + 1) >= 0) throw new Error("replay-runs.json: the end of `runs` is not where it was");
  writeFileSync(PATH, `${text.slice(0, cut)},${entry}${text.slice(cut)}`);
  console.log(`${type} ${spec.stamp} ${spec.rev}: one run appended, stored ${score}`);
}
