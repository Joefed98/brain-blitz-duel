// Optional, offline audit. Run from the repository root with bun docs/experiments/verify-hover.ts.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { hoverGameFor, hoverSurvived } from "../../src/lib/arcade/hover";
import { decodeHoverRun, replayHoverRun } from "../../src/lib/duel/hover";

const rows = JSON.parse(gunzipSync(readFileSync("docs/experiments/hover14.json.gz")).toString());
const layouts = new Set<string>();
assert.equal(rows.length, 400);
for (const level of ["easy", "normal", "hard", "expert"] as const) {
  const game = hoverGameFor(14, level);
  const seeds = new Set<number>();
  const openings = new Set<string>();
  const gates: number[] = [];
  const moving: number[] = [],
    split: number[] = [],
    tight: number[] = [],
    stars: number[] = [];
  const routes: number[][] = [];
  let minGap = Infinity,
    survived = 0;
  for (const row of rows) {
    if (row.level !== level) continue;
    const { seed, raw } = row;
    seeds.add(seed);
    const result = replayHoverRun(seed, raw, 14, level);
    assert.equal(result.flagged, false);
    assert.equal(result.score, 200);
    let state = game.init(seed);
    const course = state.pillars.slice(0, state.totalGates);
    moving.push(course.filter((p) => p.movePhase !== undefined).length);
    split.push(course.filter((p) => p.gap2Top !== undefined).length);
    tight.push(course.filter((p) => p.tightTop !== undefined).length);
    stars.push(course.filter((p) => p.starDy !== undefined).length);
    routes.push(course.map((p) => p.gapTop + p.gapH / 2));
    const shape = state.pillars.map((p) => [p.x0, p.gapTop, p.gapH, p.gap2Top, p.tightTop]);
    const hash = createHash("sha256").update(JSON.stringify(shape)).digest("hex");
    assert.equal(hash, row.id);
    layouts.add(hash);
    openings.add(JSON.stringify(shape.slice(0, 4)));
    const { inputs } = decodeHoverRun(raw);
    for (let i = 1; i < inputs.length; i++) minGap = Math.min(minGap, inputs[i]! - inputs[i - 1]!);
    const taps = new Set(inputs);
    while (!game.isOver(state) && state.tick < game.runTicks)
      state = game.step(state, taps.has(state.tick + 1));
    if (hoverSurvived(state)) survived++;
    gates.push(state.gates);
  }
  assert.equal(seeds.size, 100);
  assert.equal(gates.length, 100);
  assert(minGap >= 9);
  gates.sort((a, b) => a - b);
  // Even the nearest pair of courses should differ across the route. Compare
  // initial main gap centres only, ignoring stars, alternate paths and motion.
  let nearest = Infinity;
  for (const [i, a] of routes.entries()) {
    for (const b of routes.slice(0, i)) {
      assert.equal(a.length, b.length);
      const total = a.reduce((sum, y, k) => sum + Math.abs(y - b[k]!), 0);
      nearest = Math.min(nearest, total / (256 * a.length));
    }
  }
  const range = (xs: number[]) => [Math.min(...xs), Math.max(...xs)];
  console.log(level, {
    moving: range(moving),
    split: range(split),
    tight: range(tight),
    stars: range(stars),
    nearest,
  });
  console.log(level, {
    openings: openings.size,
    minGap,
    survived,
    gates: [gates[0], (gates[49]! + gates[50]!) / 2, gates[99]],
  });
}
assert.equal(layouts.size, 400);
console.log("400 distinct layouts, 400 unflagged scores of 200");
