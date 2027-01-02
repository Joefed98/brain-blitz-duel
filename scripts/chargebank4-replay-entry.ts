/**
 * Appends the one run replay-check needs on Charge & Bank's bankRev 4 at the end of scripts/fixtures/replay-runs.json's `runs`:
 * a dealt seed's best line, graded by gradeAnswer. Every stored run stays byte for byte; a second go writes nothing.
 *
 *   bun scripts/chargebank4-replay-entry.ts
 */
import { readFileSync, writeFileSync } from "node:fs";

import { BANK_REV_CATCH } from "../src/lib/arcade/chargebank4";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData } from "../src/lib/duel/types";
import { bestRun4 } from "./chargebank4-lib";

const PATH = "scripts/fixtures/replay-runs.json";
const text = readFileSync(PATH, "utf8");
const { runs } = JSON.parse(text) as { runs: { type: string; puzzle: { bankRev?: number } }[] };
if (runs.some((r) => r.type === "chargebank" && r.puzzle.bankRev === BANK_REV_CATCH)) {
  console.log("already there");
  process.exit(0);
}
const puzzle = withSeededRandom(20270101, () => generatePuzzle("chargebank")) as Extract<PuzzleData, { type: "chargebank" }>;
const answer = bestRun4(puzzle.seed).raw;
const { score } = gradeAnswer(puzzle, answer, 0);
if (puzzle.bankRev !== BANK_REV_CATCH || score !== 200) throw new Error(`not a perfect run on bankRev 4: ${score}`);
const entry = JSON.stringify({ type: "chargebank", label: "the deal's best run, today's revision (added 2027-01-01)", puzzle, answer, score });
const end = text.indexOf('],"puzzles":');
if (end < 0) throw new Error("the fixture's shape changed");
writeFileSync(PATH, `${text.slice(0, end)},${entry}${text.slice(end)}`);
console.log(`added: ${entry.slice(0, 160)}…`);
