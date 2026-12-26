/**
 * Appends Meteor's snakeRev 18 runs to scripts/fixtures/replay-runs.json, once: one run a level on the puzzle a room
 * deals, by the average player of meteor-loops-bot.ts, graded by gradeAnswer. Every stored run stays as it is, byte for
 * byte. Refuses when a snakeRev 18 run is already there.
 *
 *   bun scripts/meteor-loops-replay-entry.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeSnakeRun } from "../src/lib/duel/snake";
import { SNAKE_CHECKPOINT_INTERVAL, snakeCheckpoint } from "../src/lib/arcade/snake";
import { snakeLoopsFor } from "../src/lib/arcade/snakeLoops";
import { LEVELS } from "../src/lib/levels/levels";
import { PEOPLE, playLoops } from "./meteor-loops-bot";

const FILE = "scripts/fixtures/replay-runs.json";
const text = readFileSync(FILE, "utf8");
const data = JSON.parse(text) as { runs: { type: string; puzzle: { snakeRev?: number } }[] };
if (JSON.stringify(data) !== text.trimEnd()) throw new Error("the file does not round-trip; append by hand");
if (data.runs.some((r) => r.type === "snake" && r.puzzle.snakeRev === 18)) throw new Error("snakeRev 18 runs are already stored");
for (const level of LEVELS) {
  const puzzle = withSeededRandom(181222, () => generatePuzzle("snake", level === "normal" ? undefined : ({ level } as never))) as unknown as { seed: number; snakeRev: number };
  const run = playLoops(level, puzzle.seed, "loops", PEOPLE.average, 1);
  const game = snakeLoopsFor(level);
  const at = new Map(run.events.map((e) => [e.t, e]));
  const checkpoints: ReturnType<typeof snakeCheckpoint>[] = [];
  let s = game.init(puzzle.seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % SNAKE_CHECKPOINT_INTERVAL === 0) checkpoints.push(snakeCheckpoint(s));
  }
  const answer = encodeSnakeRun({ seed: puzzle.seed, claimedScore: game.score(s), events: run.events, endTick: s.tick, checkpoints });
  const graded = gradeAnswer(puzzle as never, answer, 0);
  data.runs.push({ type: "snake", label: `average planner at ${level}, today's revision (added 2026-12-22)`, puzzle, answer, score: graded.score } as never);
  console.log(level, puzzle.seed, puzzle.snakeRev, graded.score);
}
writeFileSync(FILE, JSON.stringify(data) + (text.endsWith("\n") ? "\n" : ""));
