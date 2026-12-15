// bun scripts/strategy-expert-bridge.ts
// The four unshipped seeds use the real, slower, unpacked generator in this process.
import assert from "node:assert/strict";
import { recordInput, type ArcadeInputEvent as Event } from "../src/lib/arcade/engine";
import {
  inkBridgeGameFor,
  inkCheckpoint,
  inkLiveNow,
  INK_INPUT_RELEASE,
  INK_INPUT_STROKE,
  INK_WORLD_W,
  INK_SKY_H,
} from "../src/lib/arcade/inkBridge";
import { InkInputQueue } from "../src/lib/arcade/inkInputQueue";
import { encodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { proofInput } from "./ink-x200-oracle";
import { expertBank, noise, type Witness } from "./strategy-expert-bank";
import targets from "./fixtures/strategy-expert-releases.json";

const game = inkBridgeGameFor(18, "expert");
type Board = { pre: Event[][]; hand: Event[][]; release: number };
type Mode = "timing" | "shift" | "drift" | "wide";
function run(row: Witness, boards: Board[], trial = 0, mode?: Mode) {
  const { seed } = row;
  const q = new InkInputQueue(),
    events: Event[] = [],
    checkpoints: ReturnType<typeof inkCheckpoint>[] = [];
  let s = game.init(seed);
  const attempts = Array(10).fill(0),
    first = Array(10).fill(false);
  const over = () => game.isOver(s) || s.tick >= game.runTicks;
  function tick(p = q.next(inkLiveNow(s) && !!s.dropping)) {
    if (over()) return;

    const e = p ? recordInput(events, { ...p, t: s.tick + 1, d: 0 }, game.inputRanges) : null;
    if (p) assert(e && p.a === e.a && p.b === e.b && p.c === e.c);
    s = game.step(s, e);
    if (s.tick % 300 === 0) checkpoints.push(inkCheckpoint(s));
  }
  function idle(ticks: number) {
    for (let i = 0; i < ticks && !over(); i++) tick();
  }
  if (!mode) {
    const times = (targets as Record<string, number[]>)[String(seed)]!;
    assert.equal(times.length, 10);
    boards.push(...times.map((release) => ({ release, pre: [], hand: [] })));
    let i = 0;
    while (!over()) {
      const e = row.events[i];
      if (e?.t === s.tick + 1) {
        const b = boards[s.level]!;
        if (e.k === INK_INPUT_STROKE) {
          const lines = s.dropping ? b.hand : b.pre;
          if (e.c) lines.push([]);
          lines.at(-1)!.push(e);
        }
        const next = row.events[++i];
        tick(proofInput(q, s, e, next?.t === e.t + 1 ? next : undefined));
        continue;
      }
      tick();
    }
    assert.deepEqual(events, row.events);
  } else {
    while (!over()) {
      const level = s.level,
        b = boards[level]!,
        period = s.list[level]!.slidePeriod;
      const attempt = attempts[level]++;
      const random = noise(trial, level + 10 * attempt);
      const reaction = 39 + random(9),
        releaseError = random(6),
        handDelay = 20 + random(3);
      function line(points: Event[], live: boolean) {
        // Keep the timing stream paired, including for the zero-error control.
        const limit = mode === "wide" ? 4 : 2;
        const x = random(limit),
          y = random(limit),
          x1 = random(limit),
          y1 = random(limit);
        for (const [i, p] of points.entries()) {
          if (over() || (live && !s.dropping)) return;
          const end = i === points.length - 1;
          const k = mode === "shift" ? 0 : i / Math.max(1, points.length - 1);
          const dx = mode === "timing" ? 0 : Math.round(x + (x1 - x) * k);
          const dy = mode === "timing" ? 0 : Math.round(y + (y1 - y) * k);
          const a = Math.max(0, Math.min(INK_WORLD_W, p.a + dx)),
            b = Math.max(0, Math.min(INK_SKY_H, p.b + dy));
          q.pointer(!i ? "down" : end ? "up" : "move", a, b, live);
          if (!i && end) q.pointer("up", a, b, live);
          tick();
          if (!live && !end && random(3) === 0) idle(1);
        }
        while (q.pending.length && !over()) tick();
      }
      idle(reaction);
      for (const [i, points] of b.pre.entries()) {
        if (i) idle(8);
        line(points, false);
      }
      if (over()) break;
      // If a player misses the target phase, wait for its next occurrence.
      // Stationary targets can be released as soon as the hand is ready.
      const earliest = s.tick + 16;
      let t = b.release + releaseError;
      if (t < earliest) t += Math.ceil((earliest - t) / period) * period;
      idle(t - s.tick - 1);
      if (over()) break;
      q.press(INK_INPUT_RELEASE);
      tick();
      if (b.hand.length) {
        idle(handDelay - 1);
        for (const points of b.hand) line(points, true);
      }
      while (s.dropping && !over()) tick();
      if (!attempt && s.levels > level) first[level] = true;
    }
  }
  const score = game.score(s);
  const raw = encodeInkBridgeRun({
    seed,
    events,
    checkpoints,
    claimedScore: score,
    endTick: s.tick,
  });
  const replay = replayInkBridgeRun(seed, raw, 18, "expert");
  assert(!replay.flagged && replay.score === score);
  assert.deepEqual(replay.state, s);
  if (!mode) assert.equal(score, 200);
  return { score, levels: s.levels, tick: s.tick, attempts, first };
}
for (const row of expertBank.inkbridge) {
  const boards: Board[] = [];
  const proof = run(row, boards);
  const sample = (mode: Mode) => Array.from({ length: 128 }, (_, i) => run(row, boards, i, mode));
  console.log(
    JSON.stringify({
      seed: row.seed,
      index: row.index,
      proof: proof.score,
      timing: sample("timing"),
      shift: sample("shift"),
      drift: sample("drift"),
      wide: sample("wide"),
    }),
  );
}
