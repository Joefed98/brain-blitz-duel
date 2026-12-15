// Run once per retained policy. The input player is unaware of the new score.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { hoverGameFor } from "../../../src/lib/arcade/hover";
import { configureSearch, hoverProofTaps, retry } from "../survival/player";
import { courses, grade } from "./trials";
const settings = JSON.parse(readFileSync("docs/experiments/hover-search.json", "utf8"));
const policy = process.argv[2];
const expand = process.argv[3] === "alternates";
if (expand) assert.equal(policy, "reserve");
for (const row of courses.filter((c) =>
  expand ? c.level === "expert" && !c.current && !c.expected : c.policy === policy,
)) {
  const c = { ...row };
  const game = hoverGameFor(14, c.level);
  const [, period, shift, margin, width, delay, horizon, alternate, cadence] = settings[
    c.level
  ].find((r: number[]) => r[0] === c.seed);
  if (c.attempt >= 0 || expand) retry([], -1);
  configureSearch(period, shift, margin);
  let { taps } = hoverProofTaps(game, game.init(c.seed), width, delay, horizon, alternate, cadence);
  if (expand) {
    // Extra offline effort only for unresolved, non-current Expert candidates.
    const prefix = taps;
    for (let i = 0; i < 96; i++) {
      retry(prefix, i);
      const attempt = hoverProofTaps(
        game,
        game.init(c.seed),
        [72, 128, 48, 96][(i >> 3) % 4],
        0,
        horizon,
      );
      if (
        !attempt.state.crashed &&
        game.score(attempt.state) === 200 &&
        attempt.state.tick === 3600
      ) {
        taps = attempt.taps;
        Object.assign(c, { attempt: i, count: taps.length, expected: true, policy, end: 3600 });
        break;
      }
    }
    if (!c.expected) continue;
  } else if (c.attempt >= 0) {
    retry(taps, c.attempt);
    taps = hoverProofTaps(
      game,
      game.init(c.seed),
      [72, 128, 48, 96][(c.attempt >> 3) % 4],
      0,
      horizon,
    ).taps;
  }
  const old = grade(c, taps, 14),
    now = grade(c, taps, 15, 3600, true);
  assert.deepEqual([old.score, old.end, old.alive, taps.length], [200, c.end, c.expected, c.count]);
  assert.deepEqual(old.checkpoints, now.checkpoints);
  assert.deepEqual([now.end, now.alive, now.perfect], [old.end, c.expected, c.expected]);
  assert.equal(grade(c, []).score, 0);
  if (now.perfect) {
    assert.equal(grade(c, taps, 15, 3599).score, 190);
    assert.equal(grade(c, taps, 15, 3596).score, 189);
  }
  const hash = createHash("sha256").update(now.raw).digest("hex");
  console.log(JSON.stringify({ ...c, taps, hash, score: now.score, breaks: now.breaks }));
}
