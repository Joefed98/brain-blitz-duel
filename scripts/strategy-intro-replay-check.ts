/** Independent proof of both shipped demo rows and the actual eight-second loop. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEMO_LENGTH_TICKS, DEMO_MAX_CHARS, runAtTick } from "../src/lib/arcade/introDemo";
import { bubbleGameFor } from "../src/lib/arcade/bubble";
import { inkBridgeGameFor, INK_INPUT_RELEASE, INK_INPUT_STROKE } from "../src/lib/arcade/inkBridge";
import { decodeBubbleRun, replayBubbleRun } from "../src/lib/duel/bubble";
import { decodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { dealtSignature, stampSignature } from "../src/lib/duel/dealSignature";
import { acceptIntroDemo, pickIntroDemo } from "../src/lib/duel/introDemo.functions";
import { bundledIntroDemo } from "../src/lib/duel/bundledDemos";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { exampleDeal, DEMOS_FIXTURE, type DemoEntry } from "./strategy-demos-record";

const history: DemoEntry[] = JSON.parse(readFileSync(DEMOS_FIXTURE, "utf8"));
/** Changed 22 Dec 2026 (routine consequence of bubbleRev 16): the bundled demo is replayed on the stamp it was recorded on, dealt by that game's pin, and the live intro stops it. */
const HELD: Partial<Record<string, DealPin>> = { bubble: "bubblePreRoots", inkbridge: "inkPreFlex" };
for (const type of ["bubble", "inkbridge"] as const) {
  const held = HELD[type];
  const { full, pub } = held ? withDealOptions({ pins: [held] }, () => exampleDeal(type)) : exampleDeal(type);
  const row = bundledIntroDemo(type)!;
  assert.equal(row.game_type, type);
  assert.deepEqual(row.puzzle, pub);
  assert.equal(row.seed, pub.seed);
  assert.equal(pub.level, undefined);
  assert.equal(row.start_tick, 0);
  assert.equal(row.length_ticks, DEMO_LENGTH_TICKS);
  if (held) {
    assert.notEqual(stampSignature(row.puzzle), dealtSignature(type));
    assert.equal(acceptIntroDemo(type, row), null);
    assert.equal(pickIntroDemo(type, null, row), null);
  } else {
    assert.equal(stampSignature(row.puzzle), dealtSignature(type));
    assert.equal(acceptIntroDemo(type, row), row);
  }
  const original = history.find((d) => d.type === type)!;
  const old = acceptIntroDemo(type, {
    ...row,
    puzzle: original.puzzle as typeof row.puzzle,
    seed: Number(original.puzzle.seed),
    input_log: { run: original.run },
  });
  // 22 Dec 2026: the fixture's demo is recorded on today's stamp, so once saved live it plays and wins over the bundle.
  assert.equal(stampSignature(original.puzzle), dealtSignature(type));
  assert.notEqual(old, null);
  assert.equal(pickIntroDemo(type, old, row), old);
  if (!held) {
    assert.equal(pickIntroDemo(type, null, row), row);
  }
  const live = { ...row };
  if (!held) assert.equal(pickIntroDemo(type, acceptIntroDemo(type, live), row), live);
  const raw = row.input_log.run!;
  assert(raw.length <= DEMO_MAX_CHARS);
  const coral = type === "bubble";
  const decoded = coral ? decodeBubbleRun(raw) : decodeInkBridgeRun(raw);
  assert.equal(decoded.seed, row.seed);
  const replay = (answer: string) =>
    coral ? replayBubbleRun(row.seed, answer, 15) : replayInkBridgeRun(row.seed, answer, 18);
  const complete = replay(raw);
  assert.equal(complete.flagged, false);
  assert.equal(complete.desyncTick, null);
  assert.equal(complete.replayTick, decoded.endTick);
  assert.deepEqual(decoded.checkpoints, complete.checkpoints);
  const grade = gradeAnswer(full, raw, 0);
  assert.equal(grade.score, 190);
  assert.equal(grade.score, complete.score);
  assert(!(grade.extra as Record<string, unknown>)?.flagged);
  const game = coral ? bubbleGameFor(15) : inkBridgeGameFor(18);
  let state = game.init(row.seed);
  const events = new Map(decoded.events.map((e) => [e.t, e]));
  let bounces = 0,
    strokes = 0,
    drops = 0;
  for (let t = 1; t <= complete.replayTick; t++) {
    const event = events.get(t);
    const previous = state;
    state = game.step(state as never, event ?? null);
    if (t <= DEMO_LENGTH_TICKS) {
      if ("bounce" in state && "bounce" in previous && (state.bounce ?? 0) > (previous.bounce ?? 0))
        bounces++;
      if (event?.k === INK_INPUT_STROKE) strokes++;
      if (event?.k === INK_INPUT_RELEASE) drops++;
      // A seek retains the full claim. Only the full log is graded.
      assert.deepEqual(replay(runAtTick(raw, t)).state, state);
      if (t === DEMO_LENGTH_TICKS) {
        if ("shots" in state) {
          assert.equal(state.shots, 4);
          assert((state.banks ?? 0) >= 2);
          assert.equal(bounces, 3);
          console.log("Opening", bounces, "rebounds", state.banks, "scoring banks");
        } else {
          assert.equal(strokes, 79);
          assert.equal(drops, 2);
          assert.equal(state.levels, 2);
          console.log("Opening", strokes, "points", drops, "drops", state.levels, "catches");
        }
      }
    }
  }
  assert(game.isOver(state as never));
  assert.deepEqual(complete.state, state);
  console.log(
    type,
    stampSignature(row.puzzle),
    row.seed,
    complete.replayTick,
    complete.score,
    complete.flagged,
    complete.checkpoints.length,
  );
}
