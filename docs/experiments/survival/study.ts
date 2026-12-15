// Run from repository root with bun docs/experiments/survival/study.ts POLICY [REPLICATE].
// See docs/retro-survival.md for the policies, columns and how to interpret a failed search.
import { diagnosis } from "./diagnosis";
import { hoverGameFor, hoverCheckpoint, hoverSurvived, HOVER_CHECKPOINT_INTERVAL } from "../../../src/lib/arcade/hover";
import { encodeHoverRun, replayHoverRun } from "../../../src/lib/duel/hover";
import { setNoiseSeed, retry, configureSearch, hoverProofTaps } from "./player";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const prior = JSON.parse(gunzipSync(readFileSync("docs/experiments/hover14.json.gz")).toString());
const settings = JSON.parse(readFileSync("docs/experiments/hover-search.json", "utf8"));
const policy = process.argv[2];
assert(policy);
assert(
  [
    "base",
    "cap",
    "early",
    "retry",
    "rescue",
    "poise",
    "reserve",
    "fixed",
    "average",
    "good",
    "great",
    "near",
    "elite",
  ].includes(policy),
);
// Optional fast reproduction of the retained policy, with no tap logs.
const selected =
  process.env["RETAINED"] === "1"
    ? readFileSync("docs/experiments/survival/courses.csv", "utf8")
        .trim()
        .split("\n")
        .slice(1)
        .map((row) => row.split(","))
    : undefined;
const liveOnly = policy === "rescue" || policy === "reserve";
for (const level of ["easy", "normal", "hard", "expert"] as const) {
  const game = hoverGameFor(14, level);
  for (const [seed, period, shift, margin, width, delay, horizon, alternate, cadence] of settings[level]) {
    const expected = selected?.find((row) => row[0] === level && Number(row[1]) === seed);
    if (selected) {
      assert(expected);
      if (expected[10] !== policy) continue;
    }
    const live = prior.some((r: any) => r.level === level && r.seed === seed && r.source === "live");
    if (process.env["LEVEL"] && process.env["LEVEL"] !== level) continue;
    if (process.env["EXPANSION_ONLY"] === "1" && live) continue;
    if (policy === "reserve" && level !== "expert" && level !== "hard") continue;
    if (liveOnly && !live) continue;
    setNoiseSeed(seed ^ Math.imul(0x9e3779b1, Number(process.argv[3] || 1)));
    const multi = policy === "retry" || policy === "poise" || liveOnly;
    if (multi) retry([], -1);
    const fixed = !["base", "cap", "early", "retry", "rescue", "poise", "reserve"].includes(policy);
    configureSearch(fixed ? 14 : period, fixed ? 11 : shift, fixed ? 64 : margin);
    let { taps, state } = hoverProofTaps(
      game,
      game.init(seed),
      fixed ? 64 : width,
      fixed ? 0 : delay,
      fixed ? 359 : horizon,
      fixed ? 0 : alternate,
      fixed ? 0 : cadence,
    );
    let attempt = -1;
    if (multi && !hoverSurvived(state)) {
      const prefix = taps;
      let end = state.tick;
      for (let i = 0; i < (policy === "retry" ? 32 : policy === "poise" ? 48 : policy === "reserve" ? 144 : 96); i++) {
        if (expected && Number(expected[11]) !== i) continue;
        retry(prefix, i);
        const trial = hoverProofTaps(game, game.init(seed), [72, 128, 48, 96][(i >> 3) % 4], 0, horizon);
        if (game.score(trial.state) === 200 && (hoverSurvived(trial.state) || trial.state.tick > end)) {
          attempt = i;
          taps = trial.taps;
          end = trial.state.tick;
          if (hoverSurvived(trial.state)) break;
        }
      }
    }
    // The trial scores are counterfactual and never sent to the server replay.
    const at = new Set(taps),
      checkpoints = [];
    let s = game.init(seed),
      first = 0,
      partial = 0;
    assert(taps.every((t, i) => !i || t - taps[i - 1]! >= 9));
    const states = [s];
    let progressive = 0;
    while (!game.isOver(s) && s.tick < game.runTicks) {
      s = game.step(s, at.has(s.tick + 1));
      if (s.tick % HOVER_CHECKPOINT_INTERVAL === 0) checkpoints.push(hoverCheckpoint(s));
      states.push(s);
      const v = game.score(s);
      const trial = v
        ? Math.max(1, Math.floor((v * 17) / 20)) + Math.min(20, Math.max(0, s.gates - 22)) + (hoverSurvived(s) ? 10 : 0)
        : 0;
      assert(trial >= progressive && (trial === 200) === (v === 200 && hoverSurvived(s)));
      progressive = trial;
      if (v === 200 && !first) first = s.tick;
      const reserve = v ? Math.max(1, Math.floor((v * 19) / 20)) + (hoverSurvived(s) ? 10 : 0) : 0;
      assert(reserve >= partial && (reserve < 200 || hoverSurvived(s)));
      partial = reserve;
    }
    const score = game.score(s);
    if (multi || policy === "cap" || policy === "base") assert.equal(score, 200);
    if (expected)
      assert.deepEqual([attempt, first, s.tick, +hoverSurvived(s), taps.length], expected.slice(11, 16).map(Number));
    const raw = encodeHoverRun({ seed, inputs: taps, claimedScore: score, checkpoints, endTick: s.tick });
    const result = replayHoverRun(seed, raw, 14, level);
    assert(!result.flagged && result.score === score, JSON.stringify({ level, seed, score, result }));
    console.log(
      [
        policy,
        level,
        seed,
        +live,
        score,
        first,
        s.tick,
        +hoverSurvived(s),
        partial,
        s.shieldBreaks,
        taps.length,
        attempt,
        progressive,
        diagnosis(states, taps),
      ].join(","),
    );
  }
}
