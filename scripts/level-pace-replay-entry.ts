/**
 * Appends one master's run on today's stamps for every replayable game the level pace restamped (paceRev 1, fragileRev 3,
 * landingRev 3, oneMatchRev 3, tightFitRev 3; 2 Jan 2027) at the end of scripts/fixtures/replay-runs.json's `runs`, graded by
 * gradeAnswer. Every stored run stays byte for byte; a game that has its run already is left alone.
 *
 *   bun scripts/level-pace-replay-entry.ts
 */
import { readFileSync, writeFileSync } from "node:fs";

import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { play, sent } from "./difficulty/measure";

const GAMES: readonly PuzzleType[] = ["whack", "clayshoot", "tendrop", "fragile", "landing", "onematch", "tightfit"];
const PATH = "scripts/fixtures/replay-runs.json";
const text = readFileSync(PATH, "utf8");
const { runs } = JSON.parse(text) as { runs: { type: string; puzzle: PuzzleData }[] };
const stamps = (p: PuzzleData) => JSON.stringify(Object.entries(p).filter(([k]) => /Rev$/.test(k) && k !== "puzzleScoreRev").sort());

const entries: string[] = [];
for (const type of GAMES) {
  let best: { puzzle: PuzzleData; answer: string; score: number } | null = null;
  for (let n = 0; n < 4; n++) {
    const puzzle = generatePuzzle(type, {});
    play(structuredClone(puzzle), "master", n);
    const { score } = gradeAnswer(puzzle, sent.answer, 0);
    if (!best || score > best.score) best = { puzzle, answer: sent.answer, score };
  }
  if (runs.some((r) => r.type === type && stamps(r.puzzle) === stamps(best!.puzzle))) continue;
  if (best!.score < 150) throw new Error(`${type}: the best run scored ${best!.score}`);
  entries.push(JSON.stringify({ type, label: "a master's run, today's revision (added 2027-01-02)", ...best! }));
  console.log(`${type}: ${stamps(best!.puzzle)} ${best!.score}`);
}
const end = text.indexOf('],"puzzles":');
if (end < 0) throw new Error("the fixture's shape changed");
if (entries.length) writeFileSync(PATH, `${text.slice(0, end)},${entries.join(",")}${text.slice(end)}`);
console.log(`${entries.length} added`);
