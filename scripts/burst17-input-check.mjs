// Exercise the puzzle's actual control callbacks and tick mapper without a frame timer.
// In Chromium the same callbacks feed the shared canvas recorder.
import assert from "node:assert/strict";
import { mock } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { burstControls } from "../src/lib/arcade/burstControls";
import { recordInput } from "../src/lib/arcade/engine";
import { encodeBurstRun, decodeBurstRun, replayBurstRun } from "../src/lib/duel/burst";
import { appendClientCounters, arcadeCounters } from "../src/lib/arcade/diagnostics";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { LEVELS } from "../src/lib/levels/levels";
let stage;
const buttons = [];
mock.module("../src/components/puzzles/ArcadeCanvasStage", () => ({
  ArcadeCanvasStage: (p) => {
    stage = p;
    return null;
  },
}));
mock.module("../src/components/puzzles/ArcadeControlButton", () => ({
  ArcadeControlButton: (p) => {
    buttons.push(p);
    return null;
  },
}));
const { burstPuzzle } = await import("../src/puzzles/burst");
const seed = 1453580015;
const puzzle = { ...generatePuzzle("burst"), seed };
assert.equal(puzzle.burstRev, 17);
function mount(p) {
  buttons.length = 0;
  renderToStaticMarkup(
    createElement(burstPuzzle.Stage, {
      puzzle: p,
      phaseStartedAt: 0,
      now: 0,
      locked: false,
      onSubmit: () => {},
    }),
  );
  assert.equal(buttons.length, 2);
  assert(stage.portraitFill);
  const events = [],
    checkpoints = [];
  let s = stage.game.init(seed),
    sent = "";
  const key = (kind, k, repeat = false) =>
    assert(stage.keys(kind, k, () => assert.fail("unbuffered key"), s, { repeat }));
  const tap = () => assert.equal(stage.pointer("down", 185, 140), null);
  const press = (i, id) => buttons[i].onPressStart({ pointerId: id });
  const release = (i, id) => buttons[i].onPressEnd({ pointerId: id });
  function tick() {
    const e = stage.tickInput(s);
    if (e) {
      const id = [e.k, e.a, e.b, e.c].join(",");
      assert.notEqual(id, sent);
      sent = id;
      assert.deepEqual(recordInput(events, e, stage.game.inputRanges), e);
    }
    const x = s.x;
    s = stage.game.step(s, e);
    assert(!s.invalidInput && Math.abs(x - s.x) <= 4 * 256);
    if (s.tick % stage.interval === 0) checkpoints.push(stage.checkpoint(s));
    return e;
  }
  function verify() {
    const score = stage.game.score(s);
    const body = stage.encodeRun({
      seed,
      claimedScore: score,
      endTick: s.tick,
      events,
      checkpoints,
    });
    const raw = appendClientCounters(body, arcadeCounters("burst", s, score));
    const r = replayBurstRun(seed, raw, 17, p.level),
      g = gradeAnswer(p, raw, 0);
    assert(
      !r.flagged && r.score === score && g.score === score && g.extra.flagged === false,
      JSON.stringify([s.tick, r.reason, g.score, score]),
    );
    assert.deepEqual(r.state, s);
    return body;
  }
  return { key, tap, press, release, tick, verify, state: () => s };
}
const { key, tap, press, release, tick, verify, state } = mount(puzzle);
verify(); // first-frame draft
// A tap cancelled before dispatch must never reappear after a reversal or blur.
const interrupted = burstControls();
interrupted.press("touch:3", 1);
interrupted.shoot("tap");
const startMove = interrupted.tick(state());
assert.equal(startMove.a, 390);
const moving = stage.game.step(state(), startMove);
interrupted.cancelTap();
assert.equal(interrupted.tick(moving), null);
interrupted.shoot("key");
interrupted.clear();
const stop = interrupted.tick(moving);
assert.equal(stop.a, 199);
assert.equal(interrupted.tick(stage.game.step(moving, stop)), null);
press(1, 1);
tap();
tap();
assert.equal(tick().a, 390);
assert.equal(state().x / 256, 199);
assert.equal(tick().b, 1);
assert.equal(state().x / 256, 203);
assert.equal(tick(), null);
press(0, 2);
assert.equal(tick().a, 0);
press(0, 3);
release(0, 2);
release(0, 2);
assert.equal(tick(), null);
key("down", "d");
assert.equal(tick().a, 390);
key("down", "ArrowLeft");
key("down", "d", true);
assert.equal(tick().a, 0);
key("up", "ArrowLeft");
assert.equal(tick().a, 390);
key("up", "d");
assert.equal(tick().a, 0);
release(0, 3);
assert.equal(tick().a, 390);
key("down", " ");
key("down", " ", true);
assert.equal(tick().b, 0);
key("down", " ", true);
key("up", " ");
assert.equal(tick(), null);
for (let i = 0; i < 100; i++) tick();
assert.equal(state().x / 256, 373);
release(1, 1);
assert.equal(tick().a, 373);
assert.equal(state().heldDir, 0);
tap();
press(0, 4);
tick();
release(0, 4);
tick();
assert.equal(tick().k, 0); // delayed through one down/up pair
tap();
press(0, 5);
tick();
press(1, 6);
tick();
release(1, 6);
tick();
assert.equal(tick(), null); // stale shot expired
release(0, 5);
tick();
for (let i = 0; i < 80; i++) {
  key("down", i % 2 ? "a" : "d");
  key("up", i % 2 ? "d" : "a");
  assert.equal(tick().a, i % 2 ? 0 : 390);
}
assert.equal(state().heldDir, -1);
verify();
console.log(
  "PASS simultaneous shots, overlap, cancellation, reversals, wall, keyboard, queue, held draft",
);
for (const level of LEVELS) {
  const p = { ...generatePuzzle("burst", { level }), seed },
    u = mount(p);
  let random = 1234567;
  while (!stage.game.isOver(u.state())) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    const id = (random >>> 8) % 6;
    if (random & 1) u.press((random >>> 12) % 2, id);
    else u.release(0, id);
    if (random & 4) u.tap();
    if (random & 8) u.key("down", "d", Boolean(random & 16));
    else u.key("up", "d");
    u.tick();
  }
  u.verify();
  const v = mount(p);
  v.press(1, 1);
  while (!stage.game.isOver(v.state())) v.tick();
  assert.equal(v.state().heldDir, 1);
  const raw = v.verify(),
    run = decodeBurstRun(raw);
  console.log("PASS", level, "random and held to end", run.endTick);
  if (level === "normal" && run.endTick < 5400) {
    const after = encodeBurstRun({
      ...run,
      endTick: run.endTick + 1,
      events: [...run.events, { ...run.events[0], t: run.endTick + 1, a: 0 }],
    });
    reject(after, "after game over");
  }
}
function reject(raw, label) {
  const r = replayBurstRun(seed, raw, 17),
    g = gradeAnswer(puzzle, raw, 0);
  assert(
    r.flagged && r.score === 0 && g.score === 0 && g.extra.flagged === true && !g.isCorrect,
    label,
  );
}
const start = "1:7:390:0:0:0",
  fire = "1:0:0:1:0:0";
const illegal = {
  snap: "1:7:390:0:1:0",
  target: "1:7:300:0:0:0",
  orphan: "1:7:195:0:0:0",
  repeat: start + ",2:7:390:0:0:0",
  wrongX: start + ",2:7:195:0:0:0",
  doubleRelease: start + ",2:7:199:0:0:0,3:7:199:0:0:0",
  badFire: "1:0:0:0:0:0",
  repeatFire: fire + ",2:0:0:1:0:0",
  sameTick: start + "," + fire,
  reverseTime: "2:7:0:0:0:0," + fire,
  zero: "0:7:0:0:0:0",
  late: "10:7:390:0:0:0",
  far: "1:7:391:0:0:0",
  negative: "1:7:-1:0:0:0",
  decimal: "1:7:390.5:0:0:0",
  damaged: start + ",bad",
  unknown: "1:6:390:0:0:0",
  moveB: "1:7:0:1:0:0",
  moveD: "1:7:0:0:0:1",
  fireA: "1:0:1:1:0:0",
  fireC: "1:0:0:1:1:0",
  overflow: Array(6002).fill(start).join(","),
};
for (const [label, events] of Object.entries(illegal))
  reject([seed, 0, events, 9, ""].join("|"), label);
console.log("PASS", Object.keys(illegal).length, "invalid event cases");
