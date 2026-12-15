/** Reproduce the two Normal recordings without saving anything to practice or the demo table.
 * Prints a new bundle row to stdout. Only the game inputs reach the simulation. */
import assert from "node:assert/strict";
import { eliteRun, exampleDeal } from "./strategy-demos-record";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { appendClientCounters, arcadeCounters } from "../src/lib/arcade/diagnostics";
import { dragLaunch, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  bubbleGameFor,
  bubCheckpoint,
  bubFastLevel,
  BUB_CHECKPOINT_INTERVAL,
  BUB_SPEED,
  BUB_INPUT_SHOT,
} from "../src/lib/arcade/bubble";
import { encodeBubbleRun, decodeBubbleRun, replayBubbleRun } from "../src/lib/duel/bubble";
import {
  inkBridgeGameFor,
  INK_INPUT_RELEASE,
  INK_CHECKPOINT_INTERVAL,
  inkCheckpoint,
  inkLiveNow,
} from "../src/lib/arcade/inkBridge";
import { InkInputQueue } from "../src/lib/arcade/inkInputQueue";
import { encodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { DEMO_LENGTH_TICKS, DEMO_START_TICK } from "../src/lib/arcade/introDemo";

async function coral(seed: number) {
  const game = bubbleGameFor(15);
  // Re-aim the first four shots on the example, then play the skill bot's remaining
  // directions. Record a fresh round from tick zero, including all its own checkpoints.
  const follow = decodeBubbleRun(await eliteRun("bubble")).events;
  const opening = [
    [60, -41, 94],
    [180, 59, 94],
    [310, 14.3, 150],
    [416, -50, 94],
  ] as const;
  const shots = opening.map(([t, deg, length]) => {
    const angle = (deg * Math.PI) / 180;
    const v = dragLaunch(Math.sin(angle) * length, -Math.cos(angle) * length, BUB_SPEED)!;
    return { t, k: BUB_INPUT_SHOT, a: v.vx, b: v.vy, c: bubFastLevel(length), d: 0 };
  });
  const events = [
    ...shots,
    ...follow.slice(shots.length).map((e) => ({ ...e, t: e.t - follow[shots.length]!.t + 510 })),
  ];
  const byTick = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s = game.init(seed);
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const e = byTick.get(s.tick + 1);
    if (e) assert.equal(s.flightColour, 0);
    s = game.step(s, e ?? null);
    if (s.tick % BUB_CHECKPOINT_INTERVAL === 0) checkpoints.push(bubCheckpoint(s));
    if (s.tick === 480) assert((s.banks ?? 0) >= 2);
  }
  assert.equal(s.shots, events.length);
  const claimedScore = game.score(s);
  const run = appendClientCounters(
    encodeBubbleRun({ seed, claimedScore, events, endTick: s.tick, checkpoints }),
    arcadeCounters("bubble", s, claimedScore),
  );
  const replay = replayBubbleRun(seed, run, 15);
  assert(!replay.flagged);
  assert.deepEqual(replay.state, s);
  return run;
}

function rainbow(seed: number) {
  const q = new InkInputQueue(),
    events: ArcadeInputEvent[] = [],
    checkpoints: ReturnType<typeof inkCheckpoint>[] = [],
    game = inkBridgeGameFor(18);
  let s = game.init(seed);
  const live = () => inkLiveNow(s) && !!s.dropping;
  function step() {
    const input = q.next(live()),
      event = input ? { ...input, t: s.tick + 1, d: 0 } : null;
    if (event) events.push(event);
    s = game.step(s, event);
    if (s.tick % INK_CHECKPOINT_INTERVAL === 0) checkpoints.push(inkCheckpoint(s));
  }
  function wait(n: number) {
    for (let j = 0; j < n; j++) step();
  }
  function stroke(points: [number, number][], duration?: number) {
    let [x, y] = points[0]!;
    q.pointer("down", x, y, live());
    step();
    for (const point of points.slice(1)) {
      const [a, b] = point,
        n = duration ?? Math.ceil(Math.hypot(a - x, b - y) / 5);
      for (let i = 1; i <= n; i++) {
        q.pointer(
          i === n && point === points.at(-1) ? "up" : "move",
          Math.round(x + ((a - x) * i) / n),
          Math.round(y + ((b - y) * i) / n),
          live(),
        );
        step();
      }
      x = a;
      y = b;
    }
    while (q.pending.length) step();
  }
  function release() {
    q.press(INK_INPUT_RELEASE);
    step();
  }
  function catchCoin() {
    const before = s.levels;
    while (s.dropping && !game.isOver(s)) step();
    assert.equal(s.levels, before + 1);
  }
  const paths: [number, number][][] = [
    [
      [122, 112],
      [204, 232],
      [285, 568],
    ],
    [
      [169, 112],
      [347, 440],
      [318, 570],
    ],
    [
      [217, 112],
      [105, 498],
    ],
    [
      [39, 112],
      [120, 235],
      [154, 568],
    ],
    [
      [50, 112],
      [179, 254],
      [295, 565],
    ],
    [
      [259, 112],
      [114, 569],
    ],
    [
      [168, 112],
      [267, 223],
      [292, 495],
    ],
    [
      [131, 112],
      [239, 230],
      [297, 566],
    ],
  ];
  for (const path of paths) {
    wait(20);
    stroke(path);
    wait(26);
    release();
    catchCoin();
  }
  // Last two levels require a second stroke during the drop.
  wait(34);
  stroke(
    [
      [83, 112],
      [155, 276],
    ],
    14,
  );
  wait(24);
  release();
  wait(19);
  stroke(
    [
      [171, 286],
      [299, 561],
    ],
    19,
  );
  catchCoin();
  wait(34);
  stroke(
    [
      [301, 112],
      [238, 211],
    ],
    9,
  );
  wait(101);
  release();
  wait(19);
  stroke(
    [
      [183, 286],
      [113, 562],
    ],
    19,
  );
  catchCoin();
  assert(game.isOver(s));
  const claimedScore = game.score(s);
  const run = appendClientCounters(
    encodeInkBridgeRun({ seed, claimedScore, events, endTick: s.tick, checkpoints }),
    arcadeCounters("inkbridge", s, claimedScore),
  );
  const replay = replayInkBridgeRun(seed, run, 18);
  assert(!replay.flagged);
  assert.deepEqual(replay.state, s);
  return run;
}

if (import.meta.main) {
  const type = process.argv[2];
  assert(type === "bubble" || type === "inkbridge");
  const { full, pub: puzzle } = exampleDeal(type);
  assert.equal(puzzle[type === "bubble" ? "bubbleRev" : "inkRev"], type === "bubble" ? 15 : 18);
  const seed = Number(puzzle.seed);
  const run = type === "bubble" ? await coral(seed) : rainbow(seed);
  const grade = gradeAnswer(full, run, 0);
  assert.equal(grade.score, Number(run.split("|")[1]));
  assert(!(grade.extra as Record<string, unknown>)?.flagged);
  console.log(
    JSON.stringify({
      game_type: type,
      seed,
      puzzle,
      input_log: { run },
      start_tick: DEMO_START_TICK,
      length_ticks: DEMO_LENGTH_TICKS,
    }),
  );
}
