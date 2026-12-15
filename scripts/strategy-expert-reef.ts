// bun scripts/strategy-expert-reef.ts [worker index] [worker count]
import assert from "node:assert/strict";
import {
  bubbleGameFor,
  bubCheckpoint,
  bubRemaining,
  bubFastLevel,
  BUB_INPUT_SHOT,
  BUB_SPEED,
  type BubState,
} from "../src/lib/arcade/bubble";
import { dragLaunch, recordInput, type ArcadeInputEvent as Event } from "../src/lib/arcade/engine";
import { encodeBubbleRun, replayBubbleRun } from "../src/lib/duel/bubble";
import { expertBank, noise, type Witness } from "./strategy-expert-bank";

const game = bubbleGameFor(15, "expert");
function aim(degrees: number, length = 220) {
  const angle = (degrees * Math.PI) / 180;
  const { vx, vy } = dragLaunch(length * Math.cos(angle), -length * Math.sin(angle), BUB_SPEED)!;
  return { k: BUB_INPUT_SHOT, a: vx, b: vy, c: bubFastLevel(length), d: 0 };
}
type Shot = ReturnType<typeof aim>;
function fly(start: BubState, shot: Shot) {
  let s = game.step(start, { ...shot, t: start.tick + 1 });
  while (s.flightColour && !game.isOver(s)) s = game.step(s, null);
  return s;
}
// Same one-shot lookahead and tie order as strategy-redesign-deals, specialised
// to Expert. Re-aim from the actual reef after an error. No lookahead at the noise.
const angles = Array.from({ length: 77 }, (_, i) => 14 + 2 * i);
const choices = angles.map((angle) => aim(angle));
function choose(s: BubState) {
  let best = -Infinity,
    target = 0;
  for (const [i, shot] of choices.entries()) {
    const a = fly(s, shot);
    const gain = bubRemaining(s) - bubRemaining(a);
    const landed = a.grid.findIndex((v, j) => v && !s.grid[j]);
    const d = Math.floor(landed / 10) % 2 ? 0 : -1;
    const pair =
      landed >= 0 &&
      [-1, 1, -10 + d, -9 + d, 10 + d, 11 + d].some((j) => a.grid[landed + j] === a.grid[landed]);
    const value =
      (a.dead ? -1000 : 0) +
      ((a.banks ?? 0) > (s.banks ?? 0) && (s.banks ?? 0) < s.banksFull! ? 2 : 0) +
      (gain > 0 ? 12 : 0) +
      gain -
      (a.tick - s.tick) / 50 +
      (pair ? 2 : 0) -
      Math.floor(a.grid.findLastIndex(Boolean) / 10) * 0.75;
    if (value > best) {
      best = value;
      target = angles[i]!;
    }
  }
  return target;
}
function run(
  row: Witness,
  mode: "proof" | "pace" | "mixed" | "fine" | "power" | "fixed",
  trial = 0,
) {
  const { seed } = row;
  let s = game.init(seed);
  const events: Event[] = [],
    checkpoints: ReturnType<typeof bubCheckpoint>[] = [];
  function tick(e: Event | null = null) {
    s = game.step(s, e);
    if (s.tick % 300 === 0) checkpoints.push(bubCheckpoint(s));
  }
  const sensitivity = [0, 0, 0],
    critical: number[] = [];
  let fragileBanks = 0;
  while (!game.isOver(s)) {
    const i = events.length,
      rand = noise(trial, i);
    const wait = mode === "proof" ? 0 : mode === "fixed" ? trial : 21 + rand(9);
    const planned = row.events[i];
    const at = mode === "proof" ? planned!.t : s.tick + wait + 1;
    while (s.tick + 1 < at && !game.isOver(s)) tick();
    if (game.isOver(s)) break;
    const shot =
      mode === "mixed" || mode === "fine"
        ? aim(choose(s) + rand(100) / (mode === "fine" ? 400 : 100), 220 + rand(10))
        : mode === "power"
          ? aim(choose(s), 200 + rand(20))
          : planned!;
    const e = recordInput(events, { ...shot, t: s.tick + 1 }, game.inputRanges);
    assert(e && !s.flightColour);
    if (mode === "proof") {
      assert.deepEqual(e, planned!);
      const angle = Math.round((Math.atan2(-e.b, e.a) * 180) / Math.PI);
      assert.deepEqual({ ...aim(angle), t: e.t }, e);
      const intended = fly(s, e);
      let misses = 0;
      for (const [j, delta] of [0.5, 1, 2].entries())
        for (const sign of [-1, 1]) {
          const a = fly(s, aim(angle + sign * delta));
          if (
            a.banks === intended.banks &&
            a.chests === intended.chests &&
            a.combos === intended.combos &&
            a.grid.every((v, k) => v === intended.grid[k])
          )
            sensitivity[j]!++;
          else if (delta === 1) misses++;
        }
      if (misses === 2) critical.push(i + 1);
      if (misses && (intended.banks ?? 0) > (s.banks ?? 0)) fragileBanks++;
    }
    tick(e);
    while (s.flightColour && !game.isOver(s)) tick();
  }
  const score = game.score(s);
  const raw = encodeBubbleRun({ seed, events, checkpoints, claimedScore: score, endTick: s.tick });
  const result = replayBubbleRun(seed, raw, 15, "expert");
  assert(!result.flagged && result.score === score);
  assert.deepEqual(result.state, s);
  if (mode === "proof") {
    assert.equal(score, 200);
    assert.equal(events.length, row.events.length);
  }
  return {
    score,
    tick: s.tick,
    cleared: s.cleared,
    shots: s.shots,
    banks: s.banks,
    ...(mode === "proof" ? { sensitivity, critical, fragileBanks } : {}),
  };
}
const worker = Number(process.argv[2] ?? 0),
  count = Number(process.argv[3] ?? 1);
assert(
  Number.isInteger(worker) &&
    Number.isInteger(count) &&
    worker >= 0 &&
    worker < count &&
    count <= expertBank.bubble.length,
);
for (const [i, row] of expertBank.bubble.entries()) {
  if (i % count !== worker) continue;
  const proof = run(row, "proof");
  const trials = (n: number, m: "mixed" | "pace" | "fine" | "power") =>
    Array.from({ length: n }, (_, j) => run(row, m, j));
  console.log(
    JSON.stringify({
      seed: row.seed,
      index: row.index,
      proof,
      fixed: [24, 30, 36].map((t) => run(row, "fixed", t)),
      fine: trials(16, "fine"),
      power: trials(16, "power"),
      pace: trials(24, "pace"),
      mixed: trials(16, "mixed"),
    }),
  );
}
