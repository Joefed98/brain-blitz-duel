/** CHECKS_FULL=1 flies all four complete pools through the server.
 * Quick depth keeps a fixed slice at each level and the hardest search. */
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { makeStepper } from "../src/lib/replay/steppers";
import type { HoverPuzzleData } from "../src/lib/duel/types";
import { replayHoverRun } from "../src/lib/duel/hover";
import { replayHoverRaceRun } from "../src/lib/duel/hoverRace";
import { replayHoverPitchRun } from "../src/lib/duel/hoverPitch";
import { stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import {
  HP_BEST, HP_GATES, HP_LIMIT, HP_PRESS, HP_RELEASE, HP_SPLIT, HOVER_PITCH_SPEC, HOVER_REV_PITCH,
  hoverPitchCheckpoint, hoverPitchGameFor, hoverPitchParts, hpTouches,
} from "../src/lib/arcade/hoverPitch";
import { HR_INPUT, HR_SHIP_R, HR_SHIP_X, HOVER_REV_RACE } from "../src/lib/arcade/hoverRace";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { gradeSubmission } from "../src/lib/duel/grade";
import { generateHover } from "../src/lib/duel/hover.server";
import { HOVER16_DEALS } from "../src/lib/duel/hoverDealV16.server";
import { HOVER_PITCH_TIME_MS, HOVER_RACE_TIME_MS } from "../src/lib/duel/types";
import { pitchLine, pitchPlay } from "./hoverPitch-pilot";

const full = process.env["CHECKS_FULL"] === "1";
assert.equal(stdSpecMax(HOVER_PITCH_SPEC), 200);
assert.equal(LIVE_BANDS.hover!.rev, HOVER_REV_PITCH);
assert.equal(HOVER_PITCH_TIME_MS, HP_LIMIT * 1000 / 60 + 3000);
const game = hoverPitchGameFor();
const start = game.init(5);
const edge = (t: number, a: number) => ({ t, k: HR_INPUT, a, b: 0, c: 0, d: 0 });
const up = game.step(start, edge(1, HP_PRESS));
assert.equal(start.vy, 0);
assert(up.vy < 0 && up.y < start.y);
assert.notEqual(hoverPitchCheckpoint(up).checksum, hoverPitchCheckpoint({ ...up, pressed: 0 }).checksum);
let tap = game.step(up, edge(2, HP_RELEASE));
let hold = game.step(up, null);
for (let i = 0; i < 14; i++) {
  tap = game.step(tap, null);
  hold = game.step(hold, null);
}
assert(tap.vy > 0 && hold.vy < 0 && tap.y > hold.y);
const first = start.course.items[0]!;
assert(!hpTouches(first, first.x - HR_SHIP_X, first.top + HR_SHIP_R));
assert(hpTouches(first, first.x - HR_SHIP_X, first.top + HR_SHIP_R - 1));
assert(!hpTouches(first, first.x - HR_SHIP_X - HR_SHIP_R, first.top));
const bounce = game.step({ ...up, y: HR_SHIP_R + 128, vy: -700 }, null);
assert(bounce.vy > 0 && !bounce.hold && bounce.used === 1 && bounce.distance > up.distance);
assert.equal(pitchPlay(5, "normal", []).result.score, 0);
const pinned = pitchPlay(5, "normal", [edge(1, HP_PRESS)]);
assert(pinned.result.score > 0 && pinned.result.score < 10 && !pinned.result.finished);
assert(pitchPlay(5, "normal", [edge(1, HP_PRESS)], 200).result.flagged);
for (let i = 0; i <= 50; i++) {
  const tick = HP_BEST + i * HP_SPLIT;
  assert.equal(game.score({ ...up, distance: start.course.len, ended: 1, tick }), 200 - i);
  assert.equal(game.score({ ...up, distance: start.course.len - 1, ended: 2, tick }), 149);
}
for (let share = 0; share < 100; share++) {
  const parts = hoverPitchParts({ ...up, tick: HP_LIMIT, ended: 2, distance: Math.ceil(start.course.len * share / 100) });
  assert.deepEqual(parts.map((p) => p.points), [Math.floor(150 * share / 100), 0]);
}

for (const level of ["easy", "normal", "hard", "expert"] as const) {
  const pool = HOVER16_DEALS[level];
  const deal = generateHover(level);
  assert(pool.includes(deal.seed) && deal.hoverRev === HOVER_REV_PITCH && deal.timeLimitMs === HOVER_PITCH_TIME_MS);
  const prev = withDealOptions({ pins: ["hoverPrePitch"] }, () => generateHover(level));
  assert(prev.hoverRev === HOVER_REV_RACE && prev.timeLimitMs === HOVER_RACE_TIME_MS);
  const seeds = full ? pool : pool.filter((seed, i) => i === 0 || i === pool.length - 1 || seed === 418537453);
  assert(seeds.length > 0);
  let maxEdges = 0;
  for (const seed of seeds) {
    const flight = pitchLine(seed, level);
    assert(flight, `${level} ${seed} needs a clean line`);
    const { result: r, raw, events } = flight;
    assert.equal(r.score, 200);
    assert(!r.flagged && !r.clientLag && r.finished && !r.desyncTick && !r.state.used && !r.state.wrecks);
    assert.equal(r.state.tick, HP_BEST);
    assert.equal(r.state.next, HP_GATES);
    assert.equal(r.state.clean, HP_GATES);
    assert.equal(r.state.narrows, 4);
    assert.deepEqual(r.parts.map((p) => p.points), [150, 50]);
    assert(events.every((e, i) => e.t - (events[i - 1]?.t ?? 0) >= 8));
    maxEdges = Math.max(maxEdges, events.length);
    const graded = gradeSubmission({ ...deal, ...(level === "normal" ? {} : { level }), seed }, raw, 43_000);
    assert.equal(graded.score, 200);
    assert.equal(graded.extra?.["flagged"], false);
    assert.equal(graded.extra?.["fastExits"], HP_GATES);
  }
  console.log(`Hover 17 ${level}: ${seeds.length}/${pool.length} deals proved at ${HP_BEST} ticks. At most ${maxEdges} input edges.`);
}
for (const seed of HOVER16_DEALS.normal.slice(0, 6)) {
  const safe = pitchLine(seed, "normal", true);
  assert(safe && safe.result.finished && !safe.result.state.narrows && !safe.result.flagged);
  assert.equal(safe.result.state.tick, HP_BEST + 4 * HP_SPLIT);
  assert.equal(safe.result.score, 196);
}
// Preserve every stored revision, including the new one. Fixture runs
// without checkpoints may report their historical desync diagnostic.
const fixtures = JSON.parse(readFileSync(new URL("./fixtures/replay-runs.json", import.meta.url), "utf8"));
const saved = fixtures.runs.filter((run: { type: string }) => run.type === "hover");
assert(saved.some((r: { puzzle: HoverPuzzleData }) => r.puzzle.hoverRev === HOVER_REV_PITCH));
for (const { puzzle, answer, score } of saved) {
  const { seed, hoverRev, level } = puzzle as HoverPuzzleData;
  const replay = hoverRev === HOVER_REV_PITCH ? replayHoverPitchRun(seed, answer, level)
    : hoverRev === HOVER_REV_RACE ? replayHoverRaceRun(seed, answer, level)
    : replayHoverRun(seed, answer, hoverRev, level);
  assert.equal(replay.score, score);
  assert.equal(gradeSubmission(puzzle, answer, 0).score, score);
  const stepper = makeStepper(puzzle, answer);
  assert(stepper);
  let s = stepper.init();
  for (let t = 1; t <= replay.replayTick; t++) s = stepper.step(s, t);
  assert.deepEqual(s, replay.state);
}
console.log(`Hover 17 PASS including ${saved.length} stored runs`);
