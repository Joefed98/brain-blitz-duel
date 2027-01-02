/**
 * Adds one flawless run on an Arcade · Sports game's agreed-gameplay stamp (22 Dec 2026) to
 * scripts/fixtures/replay-runs.json (replay-check's stored runs), after every run already there. It never touches a
 * stored run and refuses a stamp that already has one.
 *
 *   bun scripts/sports-gameplay-replay-run.ts <type> [--set=controls|arcade-b|feel|race]
 *
 * `--set=controls` takes the natural-controls stamps (23 Dec 2026, scripts/sports-controls/), `--set=arcade-b` those of
 * "Game changes, Arcade B" (26 Dec 2026, scripts/arcade-b/), `--set=feel` those of "Sports feel" (30 Dec 2026, scripts/sports-feel/),
 * `--set=race` Downhill's race (31 Dec 2026, scripts/downhill-race/).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { arcadeBProofFor } from "./arcade-b/proof";
import { proof as raceProof } from "./downhill-race/proof";
import { controlsProofFor } from "./sports-controls/proof";
import { feelProofFor } from "./sports-feel/proof";
import { phoneAnswer, proofFor } from "./sports-gameplay/proof";

const FILE = "scripts/fixtures/replay-runs.json";
const type = process.argv[2]!;
const controls = process.argv.includes("--set=controls");
const arcadeB = process.argv.includes("--set=arcade-b");
const feel = process.argv.includes("--set=feel");
const race = process.argv.includes("--set=race");
const p = race && type === raceProof.type ? raceProof : await (controls ? controlsProofFor : arcadeB ? arcadeBProofFor : feel ? feelProofFor : proofFor)(type);
const text = readFileSync(FILE, "utf8");
const all = JSON.parse(text) as { runs: { type: string; puzzle: Record<string, unknown> }[] };
if (all.runs.some((r) => r.type === type && r.puzzle[p.field] === p.rev)) throw new Error(`${type} ${p.field} ${p.rev} already has a stored run`);
const seed = p.seeds("normal")[0]!;
const puzzle = { ...p.puzzle("normal", seed), speedPar: 1, puzzleScoreRev: 3 };
const { raw } = phoneAnswer(p, "normal", puzzle, p.oracle("normal", seed)!);
const score = gradeAnswer(puzzle, raw, 0).score;
if (score !== 200) throw new Error(`the run scores ${score}`);
const run = JSON.stringify({ type, label: `flawless run, today's revision (added ${race ? "2026-12-31" : controls ? "2026-12-23" : arcadeB ? "2026-12-26" : feel ? "2026-12-30" : "2026-12-22"})`, puzzle, answer: raw, score });
// Every byte already there stays as it is: the run goes in after the last one.
const mark = text.lastIndexOf('],"puzzles":');
if (mark < 0) throw new Error("the runs list's end was not found");
const next = `${text.slice(0, mark)},${run}${text.slice(mark)}`;
const check = JSON.parse(next) as { runs: unknown[] };
if (check.runs.length !== all.runs.length + 1 || JSON.stringify(check.runs.slice(0, -1)) !== JSON.stringify(all.runs)) throw new Error("a stored run would change");
writeFileSync(FILE, next);
console.log(`${type} ${p.field} ${p.rev}: one run added, ${all.runs.length} kept`);
