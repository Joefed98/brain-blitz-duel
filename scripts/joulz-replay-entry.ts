/**
 * Prints the one run replay-check needs on a Joulz arcade game's new revision (22 Dec 2026), for appending once at the
 * end of scripts/fixtures/replay-runs.json's `runs` (never rebuilding the file). Deterministic.
 *
 *   bun scripts/joulz-replay-entry.ts storm            # print it
 *   bun scripts/joulz-replay-entry.ts storm --append   # add it at the end, unless the same stamp is already there
 */
import { readFileSync, writeFileSync } from "node:fs";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { CHARGEBANK2_DEALS } from "../src/lib/duel/chargebank2Deal.server";
import { CIRCUIT_DEALS } from "../src/lib/duel/circuitDeal.server";
import { DIVIDE_DEALS } from "../src/lib/duel/divideDeal.server";
import { STORM_DEAL } from "../src/lib/duel/stormDeal.server";
import { steadyRun } from "./chargebank2-lib";
import { pacedRun } from "./circuit2-lib";
import { deepRun } from "./divide2-lib";
import REACTOR_PROOFS from "./fixtures/reactor2-proofs.json";
import { proofOf } from "./reactor2-lib";
import { ORACLE_OPTS, stormEncodeAndReplay, stormOracleEvents } from "./storm-oracle";

const SOURCES: Record<string, () => { seed: number; raw: string; label: string }> = {
  storm: () => {
    const seed = STORM_DEAL[7]!;
    return { seed, raw: stormEncodeAndReplay(seed, stormOracleEvents(seed, "normal", ORACLE_OPTS, 2, 2).events, "normal", 2).raw, label: "oracle run with dodges" };
  },
  chargebank: () => {
    const seed = CHARGEBANK2_DEALS.normal[7]!;
    return { seed, raw: steadyRun(seed, "normal").raw, label: "steady run" };
  },
  circuit: () => {
    const seed = CIRCUIT_DEALS.normal[7]!;
    return { seed, raw: pacedRun(seed, "normal").raw, label: "paced run" };
  },
  divide: () => {
    const seed = DIVIDE_DEALS.normal[7]!;
    return { seed, raw: deepRun(seed, "normal").raw, label: "paced run" };
  },
  reactor: () => {
    const [seed, pc] = REACTOR_PROOFS.normal[7] as [number, number[]];
    return { seed, raw: proofOf(seed, "normal", pc).raw, label: "two-thumb run" };
  },
};

const type = process.argv[2] ?? "";
const source = SOURCES[type];
if (!source) throw new Error(`no entry for "${type}": ${Object.keys(SOURCES).join(", ")}`);
const live = generatePuzzle(type as "storm") as unknown as Record<string, unknown>;
const { seed, raw, label } = source();
const puzzle = { ...live, seed } as unknown as Parameters<typeof gradeAnswer>[0];
const entry = { type, label: `${label}, today's revision (added 2026-12-22)`, puzzle, answer: raw, score: gradeAnswer(puzzle, raw, 0).score };
if (process.argv.includes("--append")) {
  const file = new URL("./fixtures/replay-runs.json", import.meta.url).pathname;
  const text = readFileSync(file, "utf8");
  const stamps = (p: object) => JSON.stringify(Object.entries(p).filter(([k]) => /Rev$/.test(k)).sort());
  const runs = (JSON.parse(text) as { runs: { type: string; puzzle: object }[] }).runs;
  if (runs.some((r) => r.type === type && stamps(r.puzzle) === stamps(puzzle))) throw new Error(`${type} already has a run on ${stamps(puzzle)}`);
  // The runs are followed by "puzzles": put the entry after the last run and leave every other byte alone.
  const at = text.indexOf(JSON.stringify(runs[runs.length - 1])) + JSON.stringify(runs[runs.length - 1]).length;
  if (at < 1000 || text[at] !== "]") throw new Error("the runs don't end where expected");
  writeFileSync(file, `${text.slice(0, at)},${JSON.stringify(entry)}${text.slice(at)}`);
  console.log(`${type}: appended (${entry.score} points)`);
} else console.log(JSON.stringify(entry));
