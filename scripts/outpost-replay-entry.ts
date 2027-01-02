/**
 * Prints the one run replay-check needs on Outpost's stamp of the day, for appending once at the end of
 * scripts/fixtures/replay-runs.json's `runs` (never rebuilding the file), graded by gradeAnswer. Deterministic.
 * outpostRev 1 (19 Dec 2026) was the oracle on seed 191226; outpostRev 2 (22 Dec 2026) the proved deal's first
 * Normal run; outpostRev 3 (2 Jan 2027) is its own proved deal's first Normal run.
 *
 *   bun scripts/outpost-replay-entry.ts            (prints it)
 *   bun scripts/outpost-replay-entry.ts --append   (adds it at the end of the list, unless it is there)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { OUTPOST_VALLEYS_BANK, valleysRunString } from "./outpost-valleys-deal";
import { candidateSeed, readWitnesses } from "./strategy-deal-lib";

const w = readWitnesses(OUTPOST_VALLEYS_BANK.witness).witnesses.find((v) => v.level === "normal")!;
const seed = candidateSeed(w.i);
const live = generatePuzzle("outpost") as unknown as Record<string, unknown>;
const puzzle = { ...live, type: "outpost", seed } as unknown as Parameters<typeof gradeAnswer>[0];
const answer = valleysRunString(seed, "normal", decodeInputEvents(w.log));
const entry = { type: "outpost", label: "proved run, today's revision (added 2027-01-02)", puzzle, answer, score: gradeAnswer(puzzle, answer, 0).score };
const file = new URL("./fixtures/replay-runs.json", import.meta.url);
const text = readFileSync(file, "utf8");
const line = JSON.stringify(entry);
if (!process.argv.includes("--append")) console.log(line);
else if (text.includes(line)) console.log("already there");
else {
  const end = text.indexOf('],"puzzles":[');
  if (end < 0) throw new Error("the runs list has no end");
  writeFileSync(file, `${text.slice(0, end)},${line}${text.slice(end)}`);
  console.log(`added: outpostRev ${String(live["outpostRev"])}, score ${entry.score}`);
}
