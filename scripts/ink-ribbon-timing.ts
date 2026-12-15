// bun scripts/ink-ribbon-timing.ts > timing.jsonl
// Offline sensitivity study using the public levels and the current proof inputs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { ArcadeInputEvent as Event } from "../src/lib/arcade/engine";
import {
  inkBridgeGameFor,
  inkCheckpoint,
  INK_INPUT_RELEASE,
  INK_INPUT_STROKE,
  type InkDiff,
  type InkState,
} from "../src/lib/arcade/inkBridge";
import { InkInputQueue } from "../src/lib/arcade/inkInputQueue";
import { encodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { proofInput } from "./ink-x200-oracle";

type Row = { type: string; level: InkDiff | null; seed: number; events: Event[] };
const shift = (events: Event[], dt: number) => events.map((e) => ({ ...e, t: e.t + dt }));
// 60 Hz. Leave 500 ms to react to each new board and at least 250 ms
// between the last pre-draw point and the earliest possible RELEASE.
const radius = 18;
const react = 30;
const settle = 15;

function study({ level, seed, events }: Row) {
  const game = inkBridgeGameFor(18, level);
  const initial = game.init(seed);
  const step = (s: InkState, e: Event | null = null) => game.step(s, e);
  const parts: { pre: Event[]; drop: Event[]; end: InkState }[] = [];
  function replay(log: Event[], original = false, checkQueue = false) {
    let s = initial,
      i = 0,
      start = 0,
      rel = 0,
      buttons = 0;
    const queue = new InkInputQueue();
    const checkpoints = [];
    while (!game.isOver(s) && s.tick < game.runTicks) {
      const e = log[i]?.t === s.tick + 1 ? log[i++]! : null;
      if (e && (original || checkQueue)) {
        if (e.k === INK_INPUT_RELEASE) rel = i - 1;
        const next = log[i];
        assert.deepEqual(
          { ...proofInput(queue, s, e, next?.t === e.t + 1 ? next : undefined), d: 0, t: e.t },
          e,
        );
        if (e.k !== INK_INPUT_STROKE) assert.equal(e.a, ++buttons % 256);
      }
      s = step(s, e);
      if (original && s.levels > parts.length) {
        parts.push({ pre: log.slice(start, rel), drop: log.slice(rel, i), end: s });
        start = i;
      }
      if (s.tick % 300 === 0) checkpoints.push(inkCheckpoint(s));
    }
    const raw = encodeInkBridgeRun({
      seed,
      events: log,
      claimedScore: game.score(s),
      endTick: s.tick,
      checkpoints,
    } as never);
    const result = replayInkBridgeRun(seed, raw, 18, level);
    return !result.flagged && result.score === 200 && game.score(s) === 200 && i === log.length;
  }
  assert(replay(events, true));
  assert.equal(parts.length, 10);
  // Negative control: a late start with no retargeting.
  const delayed = replay(shift(events, 15));
  let s = initial,
    latest = 0;
  const route: { pre: Event[]; drop: Event[]; margin: number }[] = [];
  for (const { pre, drop, end } of parts) {
    const draw = shift(pre, latest + react + 1 - pre[0]!.t);
    let i = 0;
    while (s.tick < draw.at(-1)!.t + settle) {
      assert(!game.isOver(s) && s.tick < game.runTicks);
      s = step(s, draw[i]?.t === s.tick + 1 ? draw[i++]! : null);
    }
    const lvl = s.list[s.level]!;
    let band: InkState[] = [],
      best: InkState[] = [],
      target = 0;
    // Scan one moving-pot cycle plus enough ticks for a band straddling its boundary.
    for (let j = 0; j < lvl.slidePeriod + 2 * radius && best.length < 2 * radius + 1; j++) {
      const dt = s.tick + 1 - drop[0]!.t;
      const flight = shift(drop, dt);
      let k = 0,
        r = s;
      do {
        r = step(r, flight[k]?.t === r.tick + 1 ? flight[k++]! : null);
      } while (r.dropping && !game.isOver(r));
      if (
        k === flight.length &&
        r.levels === end.levels &&
        r.inkPar! >= end.inkPar! &&
        r.tricks! >= end.tricks! &&
        r.shamrocks! >= end.shamrocks!
      ) {
        band.push(r);
        if (band.length > best.length) {
          best = band.slice();
          target = dt - band.length + 1;
        }
      } else band = [];
      s = step(s);
    }
    if (!best.length) return { level, seed, delayed, failed: end.levels };
    const margin = Math.floor((best.length - 1) / 2);
    route.push({ pre: draw, drop: shift(drop, target + margin), margin });
    latest = Math.max(...best.map((r) => r.tick));
    s = best[margin]!;
  }
  const margin = Math.min(...route.map((r) => r.margin));
  // Anchor each level to its own absolute target. Live hands follow the actual release.
  const verify = (offset: (i: number) => number) =>
    replay(
      route.flatMap(({ pre, drop }, i) => [...pre, ...shift(drop, offset(i))]),
      false,
      true,
    );
  assert(
    verify(() => 0),
    String(seed),
  );
  for (let dt = -margin; dt <= margin; dt++) if (dt) assert(verify(() => dt));
  if (margin) for (const sign of [-1, 1]) assert(verify((i) => (i % 2 ? -sign : sign) * margin));
  // Isolate live-stroke reaction time, holding the chosen release ticks fixed.
  const hands = route.some((r) => r.drop.length > 1);
  const handPass: number[] = [];
  if (hands) {
    for (let dt = -6; dt <= 6; dt++) {
      if (replay(route.flatMap(({ pre, drop }) => [...pre, drop[0]!, ...shift(drop.slice(1), dt)])))
        handPass.push(dt);
    }
  }
  // Independent errors on each release and live hand. Keep the experiment reproducible.
  let random = seed;
  function jitter(limit: number) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    return (random % (2 * limit + 1)) - limit;
  }
  let mixed = 0;
  for (let trial = 0; trial < 10; trial++) {
    const log = route.flatMap(({ pre, drop }) => {
      const dt = jitter(6);
      return [...pre, { ...drop[0]!, t: drop[0]!.t + dt }, ...shift(drop.slice(1), dt + jitter(3))];
    });
    if (replay(log, false, true)) mixed++;
  }
  return {
    mixed,
    level,
    seed,
    delayed,
    margin,
    handPass,
    finish: latest,
    windows: route.map((r) => r.margin),
    release: route.map((r) => r.drop[0]!.t),
  };
}
const rows: Row[] = JSON.parse(
  gunzipSync(readFileSync("scripts/fixtures/strategy-visual-proofs.json.gz")).toString(),
);
const ink = rows.filter((r) => r.type === "inkbridge");
assert.equal(ink.length, 87);
for (const row of ink) console.log(JSON.stringify(study(row)));
