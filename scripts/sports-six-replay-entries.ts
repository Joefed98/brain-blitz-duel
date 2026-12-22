/**
 * Appends the one run replay-check needs on each new stamp of the six Sports games of 22 Dec 2026 (the agreed gameplay
 * decisions) at the end of scripts/fixtures/replay-runs.json's `runs`: the game's oracle on its first dealt Normal seed,
 * graded by gradeAnswer. Every stored run stays byte for byte; an entry already there is never written again.
 *
 *   bun scripts/sports-six-replay-entries.ts <type>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

const PATH = "scripts/fixtures/replay-runs.json";
const type = process.argv[2] as PuzzleType;

/** The stamp and a perfect run of a dealt Normal puzzle. */
const RUNS: Partial<Record<PuzzleType, { stamp: string; rev: number; run: () => Promise<{ over: Record<string, unknown>; raw: string }> }>> = {
  homerun: {
    stamp: "homerunRev",
    rev: 8,
    run: async () => {
      const { HOMERUN_DEAL_V8 } = await import("../src/lib/duel/homerunDealV8.server");
      const { oracleRunV8 } = await import("./homerun-v8-oracle");
      const { rawV8 } = await import("./homerun-v8-deal");
      const seed = HOMERUN_DEAL_V8.normal[0]!;
      return { over: { seed }, raw: rawV8(seed, oracleRunV8(seed, "normal", "contact").events, "normal") };
    },
  },
  minigolf: {
    stamp: "golfRev",
    rev: 6,
    run: async () => {
      const { MINIGOLF_HOLES_BANK_V6 } = await import("../src/lib/duel/minigolfHolesBankV6.server");
      const { minigolfGameFor } = await import("../src/lib/arcade/minigolf");
      const { encodeSportsRun } = await import("../src/lib/arcade/sportsKit");
      const { playCourseV6, WITNESS_FILE_V6 } = await import("./minigolf-holes-bank-v6");
      const picks = MINIGOLF_HOLES_BANK_V6.map((slot) => slot[0]!);
      const holes = picks.map((e) => e.id);
      const pars = picks.map((e) => e.pars[1]!);
      const run = playCourseV6(holes, pars, "normal", JSON.parse(readFileSync(WITNESS_FILE_V6, "utf8")));
      const raw = encodeSportsRun({ seed: 6, claimedScore: minigolfGameFor(pars, 6, { holes }).score(run.state), events: run.events, endTick: run.state.tick, checkpoints: run.checkpoints });
      return { over: { seed: 6, holes, pars }, raw };
    },
  },
  pool: {
    stamp: "poolRev",
    rev: 8,
    run: async () => {
      const { POOL_BANK_V8 } = await import("../src/lib/duel/poolBankV8.server");
      const { playV8, POOL_WITNESS_V8 } = await import("./pool-bank-v8");
      const seed = POOL_BANK_V8.normal[0]!;
      const shots = (JSON.parse(readFileSync(POOL_WITNESS_V8, "utf8")) as Record<string, number[][]>)[`normal:${seed}`]!;
      return { over: { seed }, raw: playV8(seed, shots.map(([a, b, c, d]) => ({ a: a!, b: b!, c: c!, d: d! })), "normal").raw };
    },
  },
  racing: {
    stamp: "racingRev",
    rev: 6,
    run: async () => {
      const { RACING_DEAL_V4 } = await import("../src/lib/duel/racingDealV4.server");
      const { oracleRun } = await import("./racing-oracle");
      const { racingSubmission } = await import("./racing-deal");
      const seed = RACING_DEAL_V4[0]!;
      return { over: { seed }, raw: racingSubmission(seed, oracleRun(seed, 6), 6) };
    },
  },
  slipstream: {
    stamp: "slipstreamRev",
    rev: 2,
    run: async () => {
      const { planOf, readWitness } = await import("./slipstream-witness-v2");
      const { slipstreamEncodeAndReplay, slipstreamRideEvents } = await import("./slipstream-oracle");
      const row = readWitness().normal[0]!;
      const seed = row[0]!;
      return { over: { seed }, raw: slipstreamEncodeAndReplay(seed, slipstreamRideEvents(seed, planOf(row), "normal", 2).events, "normal", 2).raw };
    },
  },
  puckrush: {
    stamp: "puckRev",
    rev: 2,
    run: async () => {
      const { puckRushOracleRun } = await import("./puckrush-oracle");
      return { over: { seed: 221226 }, raw: puckRushOracleRun(221226, "normal", 2).raw };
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
  const entry = JSON.stringify({ type, label: "oracle run, today's revision (added 2026-12-22)", puzzle, answer: raw, score });
  const cut = text.indexOf('],"puzzles":');
  if (cut < 0 || text.indexOf('],"puzzles":', cut + 1) >= 0) throw new Error("replay-runs.json: the end of `runs` is not where it was");
  writeFileSync(PATH, `${text.slice(0, cut)},${entry}${text.slice(cut)}`);
  console.log(`${type} ${spec.stamp} ${spec.rev}: one run appended, stored ${score}`);
}
