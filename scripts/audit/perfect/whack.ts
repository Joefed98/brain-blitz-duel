/**
 * Bonk, matching seed slots. Rates independently vary the reaction time
 * and the reach from each hand. All scores come back from gradeAnswer.
 * The horizon between useful actions includes both ends of the round.
 */
import { strict as assert } from "node:assert";
import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../../src/lib/duel/random";
import { whackRoute } from "../../../src/lib/duel/whackDeal.server";
import { encodeWhackRun } from "../../../src/lib/duel/whack";
import type { WhackPuzzleData } from "../../../src/lib/duel/types";
import { LEVELS } from "../../../src/lib/levels/levels";
import {
  whackCheckpoint,
  whackGameFor,
  WHACK_CHECKPOINT_INTERVAL,
  WHACK_INPUT_TAP,
  WHACK_RUN_TICKS,
  WHACK_STATUS_HIT,
  type WhackState,
} from "../../../src/lib/arcade/whack";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { KITS } from "../../puzzle-fairness/kits";
import { SKILLS, hashText, makeRng } from "../../puzzle-fairness/kit";
import { replayAudit } from "./replay";

const audit = replayAudit();
const n = Number(process.argv[2] || 40);
const proofOnly = process.argv.includes("--prove");
const mean = (a: number[]) => Number((a.reduce((x, y) => x + y, 0) / a.length).toFixed(2));
function quantile(values: number[], q: number) {
  return [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) * q)]!;
}
const event = (t: number, a: number): ArcadeInputEvent => ({
  t,
  k: WHACK_INPUT_TAP,
  a,
  b: 0,
  c: 0,
  d: 0,
});
function schedule(s: WhackState) {
  const { at, hole, from, to } = s.schedule;
  return at
    .flatMap((a, i) => (from![i] ? [{ i, at: a, h: hole[i]!, f: from![i]!, end: to![i]! }] : []))
    .sort((a, b) => a.f - b.f || a.end - b.end);
}
function fixed(s: WhackState, react: number, hand?: number) {
  const taps: ArcadeInputEvent[] = [];
  let free = 0;
  for (const { f, h, end } of schedule(s)) {
    const col = ((h % s.cols!) + 0.5) / s.cols!,
      row = (Math.floor(h / s.cols!) + 0.5) / s.rows!;
    const reach =
      hand === undefined ? 0 : Math.round(12 * Math.hypot((col - hand) * 0.55, 1 - row));
    const t = Math.max(free, f + react + reach);
    if (t < end) {
      taps.push(event(t, h));
      free = t + 12;
    }
  }
  return taps;
}
function play(p: WhackPuzzleData, events: ArcadeInputEvent[]) {
  const game = whackGameFor(p.whackRev, p.bonkLevel);
  let s = game.init(p.seed);
  const checkpoints: ReturnType<typeof whackCheckpoint>[] = [];
  let k = 0;
  while (!game.isOver(s)) {
    s = game.step(s, events[k]?.t === s.tick + 1 ? events[k++]! : null);
    if (s.tick % WHACK_CHECKPOINT_INTERVAL === 0) checkpoints.push(whackCheckpoint(s));
  }
  assert.equal(k, events.length);
  const raw = encodeWhackRun({
    seed: p.seed,
    claimedScore: game.score(s),
    events,
    endTick: s.tick,
    checkpoints,
  });
  const { score } = audit.grade(p, raw, 0, undefined, 0);
  assert.equal(score, game.score(s));
  return { score, s };
}
for (const level of LEVELS) {
  const values: Record<string, number[]> = {};
  const add = (key: string, x: number) => (values[key] ??= []).push(x);
  const distinct = new Set<number>();
  const rows = [0, 0, 0, 0, 0, 0, 0, 0],
    totals = rows.slice();
  for (let i = 0; i < n; i++) {
    const seed = 41030 + i * 7919;
    const p = withSeededRandom(seed, () =>
      generatePuzzle("whack", { bankSeed: seed, level }),
    ) as WhackPuzzleData;
    distinct.add(p.seed);
    const s = whackGameFor(p.whackRev, p.bonkLevel).init(p.seed);
    const targets = schedule(s);
    const { taps } = whackRoute(p.seed, p.bonkLevel ?? null);
    const route = play(p, taps);
    assert.equal(route.score, 200, level + " " + seed);
    add("missAt200", targets.length - route.s.hits);
    add("targets", targets.length);
    const starts = targets.map((t) => t.f);
    const gaps = starts
      .map((t, k) => t - (starts[k - 1] ?? 0))
      .concat(WHACK_RUN_TICKS - starts.at(-1)!);
    const drought = targets.reduce(
      ({ end, max }, t) => ({ end: Math.max(t.end, end), max: Math.max(t.f - end, max) }),
      { end: 0, max: 0 },
    );
    add("idle", Math.max(drought.max, WHACK_RUN_TICKS - drought.end));
    add("opening", starts[0]!);
    add("maxGap", Math.max(...gaps));
    add(
      "peak",
      Math.max(...starts.map((t) => targets.filter((x) => x.f <= t && t < x.end).length)),
    );
    add("switches", s.schedule.flips.length);
    add("waitForSwitch", targets.filter((t) => t.f > t.at).length);
    if (!i)
      console.log(
        level,
        p.whackRev,
        p.seed,
        s.cols,
        s.rows,
        targets.length,
        starts[0],
        Math.max(...gaps),
        Math.max(drought.max, WHACK_RUN_TICKS - drought.end),
      );
    if (proofOnly) continue;
    for (const skill of ["average", "good", "great", "near"] as const) {
      const rng = makeRng(hashText("whack:perfect:" + seed + ":" + skill));
      const raw = KITS.whack!.play(p, rng, SKILLS[skill], 60_000).steps.at(-1)!.answer;
      add(skill, audit.grade(p, raw, 0, undefined, 0).score);
    }
    for (const delay of [16, 20, 22, 24, 26, 28, 31])
      add("t" + delay, play(p, fixed(s, delay)).score);
    add("dropOne", play(p, taps.slice(1)).score);
    for (const hand of [0, 1]) {
      const { s: result, score } = play(p, fixed(s, 23, hand));
      add(hand ? "right" : "left", score);
      for (const t of targets) {
        const k =
          hand * 4 + (Math.floor(t.h / s.cols!) < s.rows! / 2 ? 0 : 2) + (t.f < 1800 ? 0 : 1);
        totals[k]!++;
        if (result.status[t.i] === WHACK_STATUS_HIT) rows[k]!++;
      }
    }
  }
  console.log(
    level,
    n,
    "different",
    distinct.size,
    "[mean,min,median,p95,max]",
    JSON.stringify(
      Object.fromEntries(
        Object.entries(values).map(([k, v]) => [
          k,
          [mean(v), Math.min(...v), quantile(v, 0.5), quantile(v, 0.95), Math.max(...v)],
        ]),
      ),
    ),
  );
  if (!proofOnly)
    console.log(
      "upper then lower by half left then right",
      rows.map((a, k) => ((100 * a) / totals[k]!).toFixed(1)).join(" "),
    );
}
audit.close();
