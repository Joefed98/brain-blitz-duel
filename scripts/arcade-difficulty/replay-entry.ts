/**
 * Appends the one run replay-check needs on each re-tuned game's new stamp to the end of scripts/fixtures/replay-runs.json
 * (never rebuilding it): the good player's run on a dealt Normal round. A run this pass itself appended for the same stamp, before
 * anybody was dealt one, is replaced in its place when the game was tuned again; no other stored run is ever touched.
 *
 *   bun scripts/arcade-difficulty/replay-entry.ts <games…> [--append]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync, writeFileSync } from "node:fs";
import { gradeAnswer } from "../../src/lib/duel/generate.server";
import type { PuzzleType } from "../../src/lib/duel/types";
import { dealAt } from "./lib";
import { playerFor } from "./players";

const FILE = new URL("../fixtures/replay-runs.json", import.meta.url).pathname;
const stamps = (p: object) => JSON.stringify(Object.entries(p).filter(([k]) => /(Rev|Version)$/.test(k)).sort());
for (const type of process.argv.slice(2).filter((a) => !a.startsWith("--")) as PuzzleType[]) {
  const puzzle = dealAt(type, "normal", 7);
  const { raw } = (await playerFor(type))(puzzle, "good", "normal");
  const entry = { type, label: "good player's run, today's revision (added 2027-01-02)", puzzle, answer: raw, score: gradeAnswer(puzzle, raw, 0).score };
  const text = readFileSync(FILE, "utf8");
  const runs = (JSON.parse(text) as { runs: { type: string; label: string; puzzle: object; score: number }[] }).runs;
  const was = runs.find((r) => r.type === type && stamps(r.puzzle) === stamps(puzzle));
  if (was) {
    const old = JSON.stringify(was);
    if (was.label !== entry.label || text.split(old).length !== 2) throw new Error(`${type} already has a run on ${stamps(puzzle)}`);
    if (process.argv.includes("--append")) writeFileSync(FILE, text.split(old).join(JSON.stringify(entry)));
    console.log(`${type}: this pass's run ${old === JSON.stringify(entry) ? "is unchanged" : `replaced, ${was.score} points before`}, ${entry.score} now`);
    continue;
  }
  const last = JSON.stringify(runs[runs.length - 1]);
  const at = text.indexOf(last) + last.length;
  if (at < 1000 || text[at] !== "]") throw new Error("the runs don't end where expected");
  if (process.argv.includes("--append")) writeFileSync(FILE, `${text.slice(0, at)},${JSON.stringify(entry)}${text.slice(at)}`);
  console.log(`${type}: ${entry.score} points${process.argv.includes("--append") ? ", appended" : ""}`);
}
