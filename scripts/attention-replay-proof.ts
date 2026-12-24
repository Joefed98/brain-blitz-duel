/** Standalone review evidence. Run with bun scripts/attention-replay-proof.ts.
 * Uses the production grader and result mapper with an isolated in-memory database.
 * No network, migration, recorded fixture or CI registration. */
import assert from "node:assert/strict";
import { Database } from "bun:sqlite";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { mazeKeyTour } from "../src/lib/duel/mazeKeys";
import { mazeColsOf } from "../src/lib/duel/maze";
import { encodeMazeTrail } from "../src/lib/duel/depth/labyrinth";
import {
  gateNextOpen,
  gateOpenAt,
  joinGateTimes,
  splitGateTimes,
  GATE_OPEN_MS,
  GATE_BEAT_MS,
} from "../src/lib/duel/mazeGates";
import { grilleShare } from "../src/puzzles/labyrinthGarden";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { encodePairFlips, sameCard } from "../src/lib/duel/pairmatch";
import { joinPairGoldTime } from "../src/lib/duel/depth/matchmaker";
import { resultColumns, type ResultColumns } from "../src/lib/round/result";
import type { PuzzleData } from "../src/lib/duel/types";
import { TimelineRecorder } from "../src/lib/duel/standard/timeline";

const db = new Database(":memory:");
db.run("CREATE TABLE runs (name TEXT PRIMARY KEY, puzzle TEXT, result TEXT)");
function roundTrip(name: string, puzzle: PuzzleData, sent: string, left: number) {
  const submitted = gradeAnswer(puzzle, sent, left, undefined, left);
  const row = resultColumns(submitted);
  db.run("INSERT INTO runs VALUES (?, ?, ?)", [name, JSON.stringify(puzzle), JSON.stringify(row)]);
  const saved = db
    .query<{ puzzle: string; result: string }, [string]>("SELECT * FROM runs WHERE name=?")
    .get(name)!;
  const stored: ResultColumns = JSON.parse(saved.result);
  assert.deepEqual(stored, JSON.parse(JSON.stringify(row)));
  const replay = gradeAnswer(JSON.parse(saved.puzzle), stored.answer ?? "", stored.ms_remaining);
  assert.equal(replay.answer, stored.answer, name);
  assert.equal(replay.isCorrect, stored.is_correct, name);
  assert.equal(replay.score, stored.score, name);
  assert.equal(replay.extra?.["steps"], stored.extra?.["steps"], name);
  console.log(
    name,
    stored.score,
    replay.score,
    stored.extra?.["steps"] ?? "–",
    "steps",
    stored.extra?.["parSteps"] ?? "–",
    "par",
  );
  return submitted;
}
for (const level of ["normal", "hard", "expert"] as const) {
  const p = withSeededRandom(5, () =>
    generatePuzzle("maze", level === "normal" ? { bankSeed: 5 } : { bankSeed: 5, level }),
  );
  assert(p.type === "maze" && p.gates?.length);
  const cols = mazeColsOf(p),
    route = mazeKeyTour(p.cells, cols, p.start, p.keys ?? [], p.exit);
  const expected = { normal: [0, 132, 132], hard: [2, 176, 190], expert: [4, 212, 348] }[level];
  assert.deepEqual([p.keys?.length ?? 0, p.solution!.length - 1, p.par], expected);
  assert.equal(route.length - 1, p.par);
  for (const k of p.keys ?? []) assert(route.includes(k));
  const entries: { cell: number; time: number }[] = [];
  let ms = 0;
  for (const cell of route.slice(1)) {
    ms += 150;
    const gate = p.gates.find((g) => g.cell === cell);
    if (gate) {
      ms = gateNextOpen(gate, ms);
      entries.push({ cell, time: ms });
      for (const phase of [
        0,
        GATE_OPEN_MS - 300,
        GATE_OPEN_MS - 1,
        GATE_OPEN_MS,
        GATE_BEAT_MS - 1,
      ]) {
        const t = phase + GATE_BEAT_MS - gate.offsetMs;
        assert.equal(gateOpenAt(gate, t), phase < GATE_OPEN_MS);
        assert.equal(grilleShare(gate, t) < 1, gateOpenAt(gate, t));
      }
    }
  }
  const times = entries.map((e) => e.time);
  const trail = encodeMazeTrail(route, cols),
    answer = joinGateTimes(trail, times),
    limit = puzzleTimeLimitMs(p);
  const left = level === "normal" ? 19500 : limit - ms;
  const timeline = new TimelineRecorder();
  timeline.note(answer, ms);
  const win = roundTrip(level, p, timeline.attach(answer), left);
  assert(win.isCorrect);
  assert.equal(win.answer, answer);
  if (level !== "normal") continue;
  assert.equal(win.score, 193);
  const first = p.gates.find((g) => g.cell === entries[0]!.cell)!;
  let shut = times[0]!;
  while (gateOpenAt(first, shut)) shut++;
  for (const [name, a, l, score, steps] of [
    ["missing", trail, left, 24, 32],
    ["shut", joinGateTimes(trail, [shut, ...times.slice(1)]), left, 24, 32],
    ["late", answer, limit, 24, 32],
    ["reversed", joinGateTimes(trail, [times[0]!, 1, ...times.slice(2)]), left, 56, 65],
    ["wall", "tU" + answer.slice(1), left, 0, 0],
    ["partial", joinGateTimes(trail.slice(0, -6), times), left, 114, 126],
    ["timeout", joinGateTimes(trail.slice(0, -3), times), 0, 117, 129],
  ] as const) {
    const result = roundTrip(name, p, a, l);
    assert(!result.isCorrect);
    assert.equal(result.score, score);
    assert.equal(result.extra?.["steps"], steps);
    const retained = entries.filter((e) => route.indexOf(e.cell) <= steps).map((e) => e.time);
    assert.deepEqual(splitGateTimes(result.answer).times, retained);
  }
  assert.equal(roundTrip("surplus", p, answer + ",99999", left).answer, answer);
}
const p = withSeededRandom(77, () => generatePuzzle("pairmatch", { bankSeed: 77, level: "hard" }));
assert(p.type === "pairmatch");
const pairs: number[][] = [];
p.cards.forEach((card, i) => {
  const j = p.cards.findIndex((other, k) => k > i && sameCard(card, other));
  if (j > i) {
    if (sameCard(card, p.gold)) pairs.unshift([i, j]);
    else pairs.push([i, j]);
  }
});
// Expose two partners, then miss nine times with a known partner available.
const [a, b] = pairs[0]!,
  [c, d] = pairs[1]!;
const flips = [a!, c!, ...Array(9).fill([b, d]).flat(), ...pairs.flat()];
const match = roundTrip("hard 77", p, joinPairGoldTime(encodePairFlips(flips), 12000), 18000);
assert(match.isCorrect);
assert.equal(match.score, 150);
assert.equal(match.extra?.["memoryMisses"], 9);
assert.equal(match.extra?.["goldMs"], 12000);
assert.equal(match.extra?.["extrasKept"], 0);
assert.deepEqual(match.extra?.["parts"], {
  kind: "finish",
  base: 150,
  efficiency: 0,
  measure: "bonus",
  speed: 0,
});
db.close();
