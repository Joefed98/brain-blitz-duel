import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  burstGameFor,
  burstCheckpoint,
  BURST_CHECKPOINT_INTERVAL,
  BURST_INPUT_MOVE,
  BURST_MOVE_SNAP,
} from "../src/lib/arcade/burst";
import { decodeBurstRun, encodeBurstRun, replayBurstRun } from "../src/lib/duel/burst";
import { retroSeeds } from "../src/lib/duel/retroDeals.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { LEVELS } from "../src/lib/levels/levels";
const wins = JSON.parse(
  gunzipSync(readFileSync("scripts/fixtures/retro-b-wins.json.gz")).toString(),
).burst;
for (const level of LEVELS) {
  const puzzle = withDealOptions({ pins: ["burstPreDirectional"] }, () => generatePuzzle("burst", { level })),
    game = burstGameFor(16, level);
  assert(puzzle.type === "burst" && puzzle.burstRev === 16);
  const list = retroSeeds.burst[level];
  assert.deepEqual(
    wins[level].map((w: { seed: number }) => w.seed),
    list,
  );
  let moves = 0,
    snaps = 0,
    other = 0,
    affected = 0,
    maxStep = 0,
    orphan = 0,
    repeats = 0;
  for (const { seed, raw } of wins[level]) {
    const run = decodeBurstRun(raw)!;
    const inputs = new Map(run.events.map((e) => [e.t, e]));
    assert.equal(inputs.size, run.events.length);
    assert(run.events.every((e) => e.k !== BURST_INPUT_MOVE || e.c === 0));
    const before = other;
    let held = 0;
    let s = game.init(seed);
    while (!game.isOver(s) && s.tick < game.runTicks) {
      const e = inputs.get(s.tick + 1) ?? null;
      if (e?.k === BURST_INPUT_MOVE) {
        moves++;
        if (e.c === BURST_MOVE_SNAP) snaps++;
        if (e.a !== 0 && e.a !== 390 && e.a !== Math.round(s.x / 256)) other++;
        const dir = e.a === 0 ? -1 : e.a === 390 ? 1 : 0;
        if (dir === held) {
          if (dir) repeats++;
          else orphan++;
        }
        held = dir;
      }
      const x = s.x;
      s = game.step(s, e);
      maxStep = Math.max(maxStep, Math.abs(s.x - x) / 256);
    }
    assert(run.events.every((e) => e.t >= 1 && e.t <= s.tick));
    if (before !== other) affected++;
    const r = replayBurstRun(seed, raw, 16, level),
      g = gradeAnswer({ ...puzzle, seed }, raw, 0);
    assert(!r.flagged && r.score === 200 && g.score === 200 && g.extra?.["flagged"] === false);
  }
  console.log(level, {
    wins: list.length,
    moves,
    snaps,
    other,
    affected,
    maxStep,
    orphan,
    repeats,
  });
  assert.equal(snaps, 0);
  assert.equal(other, 0);
  assert.equal(maxStep, 4);
  assert.equal(orphan, 0);
}
// Reproduce the historical acceptance with a real end tick, score and checkpoints.
for (const c of [0, BURST_MOVE_SNAP]) {
  const seed = 1453580015,
    game = burstGameFor(16, "normal"),
    event = { t: 1, k: BURST_INPUT_MOVE, a: 390, b: 0, c, d: 0 };
  let s = game.init(seed);
  const start = s.x / 256,
    checkpoints = [];
  s = game.step(s, event);
  const after = s.x / 256;
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, null);
    if (s.tick % BURST_CHECKPOINT_INTERVAL === 0) checkpoints.push(burstCheckpoint(s));
  }
  const raw = encodeBurstRun({
    seed,
    claimedScore: game.score(s),
    events: [event],
    endTick: s.tick,
    checkpoints,
  });
  const r = replayBurstRun(seed, raw, 16, "normal"),
    g = gradeAnswer({ type: "burst", burstRev: 16, seed }, raw, 0);
  console.log({
    seed,
    c,
    start,
    after,
    score: g.score,
    flagged: g.extra?.["flagged"],
    tick: s.tick,
  });
  assert.equal(after, c ? 373 : 199);
  assert(!r.flagged && g.score === r.score && g.extra?.["flagged"] === false);
}
