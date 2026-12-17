// Offline only. Build proof inputs from the original delayed observer, then grade on the requested stamp.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  hoverGameFor,
  hoverBandParts,
  hoverStandardScore,
  hoverCheckpoint,
  hoverSurvived,
  HOVER_CHECKPOINT_INTERVAL,
  HOVER_REV_PROGRESSIVE,
  HOVER_RUN_TICKS,
} from "../../../src/lib/arcade/hover";
import { encodeHoverRun, replayHoverRun } from "../../../src/lib/duel/hover";
export const levels = ["easy", "normal", "hard", "expert"] as const;
export type Difficulty = (typeof levels)[number];
export interface Course {
  level: Difficulty;
  seed: number;
  current: boolean;
  policy: string;
  attempt: number;
  expected: boolean;
  count: number;
  end: number;
}
export const courses: Course[] = readFileSync("docs/experiments/survival/courses.csv", "utf8")
  .trim()
  .split("\n")
  .slice(1)
  .map((line) => {
    const a = line.split(",");
    return {
      level: a[0] as Difficulty,
      seed: Number(a[1]),
      current: a[2] === "1",
      policy: a[10]!,
      attempt: Number(a[11]),
      expected: a[14] === "1",
      count: Number(a[15]),
      end: Number(a[13]),
    };
  });
export function grade(
  { level, seed }: Course,
  taps: number[],
  rev = HOVER_REV_PROGRESSIVE,
  stop = HOVER_RUN_TICKS,
  inspect = false,
) {
  const game = hoverGameFor(rev, level),
    checkpoints = [];
  let s = game.init(seed),
    i = 0,
    last = 0;
  assert(taps.every((t, j) => Number.isInteger(t) && t > 0 && (!j || t - taps[j - 1]! >= 9)));
  while (!game.isOver(s) && s.tick < stop) {
    const tap = taps[i] === s.tick + 1;
    if (tap) i++;
    s = game.step(s, tap);
    if (s.tick % HOVER_CHECKPOINT_INTERVAL === 0) checkpoints.push(hoverCheckpoint(s));
    if (inspect) {
      const old = hoverStandardScore(s),
        value = game.score(s);
      const expected = old
        ? Math.min(100, old) +
          Math.floor((7 * Math.max(0, old - 100)) / 10) +
          Math.max(0, Math.min(20, s.gates - 22)) +
          (hoverSurvived(s) ? 10 : 0)
        : 0;
      assert(value === expected && value >= last && value <= 200);
      assert.equal(value === 200, old === 200 && s.gates === 42 && hoverSurvived(s));
      last = value;
    }
  }
  const score = game.score(s);
  const raw = encodeHoverRun({
    seed,
    inputs: taps.slice(0, i),
    claimedScore: score,
    checkpoints,
    endTick: s.tick,
  });
  const replay = replayHoverRun(seed, raw, rev, level);
  assert(
    !replay.flagged &&
      replay.score === score &&
      replay.survived === hoverSurvived(s) &&
      replay.replayTick === s.tick,
  );
  if (rev === 15) {
    const b = hoverBandParts(s);
    assert.equal(score, b.points + b.bonus);
    assert(
      score < 200 || (replay.survived && !replay.clientLag && s.tick === 3600 && s.gates === 42),
    );
  }
  return {
    score,
    end: s.tick,
    alive: replay.survived,
    perfect: score === 200 && replay.survived,
    breaks: s.shieldBreaks,
    gates: s.gates,
    raw,
    checkpoints,
  };
}
