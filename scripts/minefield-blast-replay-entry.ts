/**
 * Appends one person-like run on each of Minefield's minesRev 12 to 15 (2 Jan 2027: a mine locks the board and costs every
 * time) at the end of scripts/fixtures/replay-runs.json's `runs`, graded by gradeAnswer. Every stored run stays byte for
 * byte; a second go writes nothing.
 *
 *   bun scripts/minefield-blast-replay-entry.ts
 */
import { readFileSync, writeFileSync } from "node:fs";

import { minesGeoFor, minesweeperGameFor } from "../src/lib/arcade/minesweeper";

import { gradeAnswer } from "../src/lib/duel/generate.server";
import type { MinesweeperPuzzleData, PuzzleData } from "../src/lib/duel/types";
import { LEVELS } from "../src/lib/levels/levels";
import { bot } from "./arcade-skill-bands/bots/minesweeper";
import { Human } from "./arcade-skill-bands/human";
import { encodeOracle } from "./cards-board-oracles";
import { dealAt } from "./level-tune";
import { LIMITS } from "./pattern-logic-human";

const PATH = "scripts/fixtures/replay-runs.json";
const text = readFileSync(PATH, "utf8");
const { runs } = JSON.parse(text) as { runs: { type: string; puzzle: { minesRev?: number } }[] };
if (runs.some((r) => r.type === "minesweeper" && (r.puzzle.minesRev ?? 0) >= 12)) {
  console.log("already there");
  process.exit(0);
}
const entries = LEVELS.map((level) => {
  const puzzle = dealAt("minesweeper", level, 1) as unknown as MinesweeperPuzzleData;
  const rev = puzzle.minesRev!;
  const game = minesweeperGameFor(rev);
  const { events } = bot({ game, seed: puzzle.seed, rev, human: new Human("minesweeper", puzzle.seed, "near", LIMITS), fixes: true });
  const answer = encodeOracle(puzzle.seed, (events ?? []).filter((e) => e.t <= minesGeoFor(rev).runTicks), "minesweeper", rev);
  const { score } = gradeAnswer(puzzle as unknown as PuzzleData, answer, 0);
  if (rev < 12 || score < 150) throw new Error(`${level}: minesRev ${rev} scored ${score}`);
  return JSON.stringify({ type: "minesweeper", label: `a master's run, today's revision (added 2027-01-02, ${level})`, puzzle, answer, score });
});
const end = text.indexOf('],"puzzles":');
if (end < 0) throw new Error("the fixture's shape changed");
writeFileSync(PATH, `${text.slice(0, end)},${entries.join(",")}${text.slice(end)}`);
console.log(entries.map((e) => e.slice(0, 260)).join("\n"));
