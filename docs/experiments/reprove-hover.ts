// From the repository root: bun docs/experiments/reprove-hover.ts [easy|normal|hard|expert]
// Reconstruct fresh inputs from the audit recipe. No saved taps are fed to the planner.
import { retroDeal } from "../../src/lib/duel/retroDeals.server";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { hoverGameFor, hoverCheckpoint, hoverSurvived, HOVER_CHECKPOINT_INTERVAL } from "../../src/lib/arcade/hover";
import { encodeHoverRun, replayHoverRun } from "../../src/lib/duel/hover";
import { configureSearch, hoverProofTaps, PROOF_LAG, PROOF_TAP_GAP } from "./hover-observer";

const levels = ["easy", "normal", "hard", "expert"] as const;
const requested = process.argv[2];
assert(!requested || levels.some((l) => l === requested));
assert.equal(PROOF_LAG, 15);
assert.equal(PROOF_TAP_GAP, 9);
const previous: { level: string; seed: number; source: string }[] = JSON.parse(
  gunzipSync(readFileSync("docs/experiments/hover14.json.gz")).toString(),
);
const settings: Record<string, number[][]> = JSON.parse(readFileSync("docs/experiments/hover-search.json", "utf8"));
const layouts = new Set<string>();
for (const level of levels) {
  if (requested && requested !== level) continue;
  const game = hoverGameFor(14, level);
  const prior = new Map(previous.filter((t) => t.level === level).map((t) => [t.seed, t.source]));
  const seeds = new Set<number>();
  let live = 0,
    retained = 0,
    survived = 0;
  const digest = createHash("sha256");
  for (const [seed, period, shift, margin, width, delay, horizon, alternate, cadence] of settings[level]) {
    assert(!seeds.has(seed));
    seeds.add(seed);
    configureSearch(period, shift, margin);
    const { taps } = hoverProofTaps(game, game.init(seed), width, delay, horizon, alternate, cadence);
    assert(taps.every((x, i) => !i || x - taps[i - 1] >= PROOF_TAP_GAP));
    const at = new Set(taps);
    let s = game.init(seed);
    const shape = JSON.stringify(s.pillars.map((p) => [p.x0, p.gapTop, p.gapH, p.gap2Top, p.tightTop]));
    assert(!layouts.has(shape));
    layouts.add(shape);
    const checkpoints = [];
    while (!game.isOver(s) && s.tick < game.runTicks) {
      s = game.step(s, at.has(s.tick + 1));
      if (s.tick % HOVER_CHECKPOINT_INTERVAL === 0) checkpoints.push(hoverCheckpoint(s));
    }
    const raw = encodeHoverRun({ seed, inputs: taps, claimedScore: game.score(s), checkpoints, endTick: s.tick });
    const result = replayHoverRun(seed, raw, 14, level);
    assert(!result.flagged && result.score === 200, level + " " + seed + " scored " + result.score);
    digest.update(raw + "\n");
    if (hoverSurvived(s)) survived++;
    if (prior.has(seed)) retained++;
    if (prior.get(seed) === "live") live++;
  }
  assert.equal(seeds.size, 100);
  const current = new Set([...prior].filter(([, source]) => source === "live").map(([seed]) => seed));
  assert.equal(live, current.size);
  assert.deepEqual(new Set(Array.from({ length: current.size }, (_, i) => retroDeal("hover", level, i))), current);
  assert.equal(retroDeal("hover", level, current.size), retroDeal("hover", level, 0));
  console.log(level, { perfect: seeds.size, live, retained, survived, sha256: digest.digest("hex") });
}
console.log(layouts.size, "distinct layouts");
