// bun scripts/moon-gestures-check.ts
import { deepStrictEqual, equal, ok } from "node:assert/strict";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  moonBuildDeal,
  moonGameFor,
  moonInput,
  moonDeal,
  moonCheckpoint,
  moonGestureFallback,
  moonPlayEvents,
  moonScore,
  moonWitnessHuman,
  MOON_FALLBACK_SEED,
  MOON_GESTURE_REV,
  MOON_HUMAN_MOVE_TICKS,
  MOON_HUMAN_LAND_TICKS,
  MOON_HUMAN_REACT_TICKS,
  MODE_FLIGHT,
  MODE_RIDE,
  NINJA_INPUT_TAP,
  NINJA_CHECKPOINT_INTERVAL,
  ninjaBodyFor,
  type MoonLevel,
  type MoonState,
} from "../src/lib/arcade/ricochetNinja";
import { onMoonVine } from "./moon-control-proof";
import { encodeMoonRun, replayMoonRun } from "../src/lib/duel/ricochet";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";

const rev = MOON_GESTURE_REV;
const hash = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex");
const stable = (v: unknown) =>
  JSON.parse(
    JSON.stringify(v, (k, v) => (["diag", "replayMs", "clientLag"].includes(k) ? undefined : v)),
  );
// Recorded on 5e4d4bc53 before introducing revision 8. The replay digest includes
// the full simulation state, checkpoints, score, flags and diagnostics.
const rows = JSON.parse(
  gunzipSync(readFileSync("scripts/fixtures/moon-5e4d4bc53.json.gz")).toString(),
);
equal(rows.length, 24);
for (const { p, raw, digest, grade, replay } of rows) {
  const lv = p.level ?? null;
  equal(hash(moonDeal(p.seed, 7, lv)), digest);
  equal(hash(replayMoonRun(p.seed, raw, 7, lv)), replay);
  deepStrictEqual(stable(gradeAnswer(p, raw, 0)), grade);
}
console.log("8 revision 7 deals and 24 replays and grades identical");
deepStrictEqual(ninjaBodyFor(rev), ninjaBodyFor(7));

function run(
  seed: number,
  level: MoonLevel | null,
  events: ArcadeInputEvent[],
  inspect?: (prev: MoonState, next: MoonState, e: ArcadeInputEvent | null) => void,
) {
  const g = moonGameFor(rev, level);
  const log: ArcadeInputEvent[] = [];
  let s = g.init(seed),
    i = 0;
  const checkpoints = [];
  while (!s.ended) {
    const e = events[i]?.t === s.tick + 1 ? events[i++]! : null;
    if (e) deepStrictEqual(recordInput(log, e, g.inputRanges), e);
    const prev = s;
    s = g.step(s, e);
    inspect?.(prev, s, e);
    if (s.tick % NINJA_CHECKPOINT_INTERVAL === 0) checkpoints.push(moonCheckpoint(s));
  }
  equal(i, events.length);
  const raw = encodeMoonRun({
    seed,
    claimedScore: g.score(s),
    endTick: s.tick,
    events: log,
    checkpoints,
  });
  const p = { type: "ricochet", seed, ricoRev: rev, ...(level ? { level } : {}) } as const;
  const grade = gradeAnswer(p, raw, 0);
  equal(grade.score, g.score(s));
  equal((grade.extra as { flagged: boolean }).flagged, false);
  const replay = replayMoonRun(seed, raw, rev, level);
  equal(replay.flagged, false);
  deepStrictEqual(replay.checkpoints, checkpoints);
  return { p, s, raw, score: grade.score, checkpoints };
}

for (const level of ["easy", null, "hard", "expert"] as const) {
  const context = level ? { level } : {};
  for (const [pins, want] of [
    [["ricoPreGestures"], 7],
    [["ricoPreVines"], 6],
    [["ricoPreRace"], 8],
    [["ricoPreHero"], 9],
    [["actionPreFeel"], 10],
    [["arcadePreDifficulty"], 11],
    [[], 12],
  ] as const) {
    const p = generatePuzzle("ricochet", context, { pins });
    ok(p.type === "ricochet");
    equal(p.ricoRev, want);
    equal(p.level ?? null, level);
  }
  const fallback = moonGestureFallback(level);
  equal(fallback.fallback, true);
  const g = moonGameFor(rev, level);
  const seed = MOON_FALLBACK_SEED;
  deepStrictEqual(fallback.tower, g.init(seed).tower);
  deepStrictEqual(moonBuildDeal(seed, rev, level), moonDeal(seed, rev, level));
  equal(run(seed, level, fallback.witness.map(moonInput)).score, 200);
  equal(moonScore(moonPlayEvents(seed, fallback.witness, rev, level)), 200);
  // A keyboard can press another key before the first one comes up.
  const key = (t: number, a: number, b: number) => ({ t, k: NINJA_INPUT_TAP, a, b, c: 0, d: 0 });
  const keyboard = run(seed, level, [
    key(2, 0, 1),
    key(12, -1, 1),
    key(16, 0, -1),
    key(19, -1, -1),
    key(90, 1, 1),
  ]);
  ok(keyboard.s.leaps > 0 && keyboard.s.djs > 0);
  const zero = key(1, 0, 0);
  equal(recordInput([], zero, g.inputRanges), null);
  deepStrictEqual(g.step(g.init(seed), zero), g.step(g.init(seed), null));
  // Inject a forbidden event into an otherwise winning answer. The rest of
  // the route would still earn 200 if the replay just ignored that event.
  const proof = fallback.witness.map(moonInput);
  const { p, checkpoints } = run(seed, level, proof);
  for (const bad of [zero, key(1, 1, 2), key(1, 2, 1), { ...zero, k: 999 }]) {
    const raw = encodeMoonRun({
      seed,
      claimedScore: 200,
      events: [bad, ...proof],
      endTick: g.runTicks,
      checkpoints,
    });
    const r = replayMoonRun(seed, raw, rev, level);
    ok(r.flagged);
    equal(r.score, 0);
    equal(r.metres, 0);
    equal(r.leaps, 0);
    const grade = gradeAnswer(p, raw, 0);
    equal(grade.score, 0);
    equal(grade.isCorrect, false);
    equal((grade.extra as { flagged: boolean }).flagged, true);
  }
  let catches = 0,
    launches = 0,
    held = false,
    through = false,
    neutral = false;
  for (let n = 0; n < 64; n++) {
    const seed = 12345 + n * 7919;
    const { tower, witness } = moonDeal(seed, rev, level);
    const events = witness.map(moonInput);
    equal(events.length % 2, 0);
    ok(moonWitnessHuman(tower, witness, rev, level));
    const vineStarts: number[] = [],
      neutrals: ArcadeInputEvent[] = [];
    let next = MOON_HUMAN_REACT_TICKS,
      rest = 0,
      index = 0,
      dir = 0;
    const result = run(seed, level, events, (s, after, e) => {
      if (s.mode === MODE_FLIGHT && after.mode !== MODE_FLIGHT) {
        rest = after.tick;
        if (onMoonVine(after)) catches++;
      }
      if (!e) return;
      equal(Math.abs(e.a), 1);
      equal(e.b, index % 2 === 0 ? 1 : -1);
      if (e.b === 1) {
        ok(e.t >= next);
        next = e.t + MOON_HUMAN_MOVE_TICKS;
        if (s.mode !== MODE_FLIGHT) ok(e.t - rest >= MOON_HUMAN_LAND_TICKS);
        if (onMoonVine(s)) vineStarts.push(index);
        dir = s.mode === MODE_RIDE ? e.a : 0;
      } else {
        equal(e.t - events[index - 1]!.t, 3);
        equal(e.a, events[index - 1]!.a);
        if (onMoonVine(s) && after.mode === MODE_FLIGHT) launches++;
      }
      neutrals.push({ ...e, a: dir });
      index++;
    });
    equal(result.score, 200);
    equal(result.s.hits, 0);
    equal(moonScore({ ...result.s, ocExtra: 0 }), 200);
    if (!neutral) {
      equal(run(seed, level, neutrals).score, 200);
      neutral = true;
    }
    // Branch from real landings. Exercise both a press on the vine and a
    // press held through contact, followed by slide and a fresh short tap.
    for (const i of vineStarts) {
      if (i < 2 || (held && through)) continue;
      const down = events[i]!,
        prior = events[i - 1]!;
      for (const airborne of [false, true]) {
        if (airborne ? through : held) continue;
        const up = down.t + 18;
        if (up + 15 > g.runTicks) continue;
        const trial = [
          ...events.slice(0, airborne ? i - 1 : i),
          ...(airborne ? [] : [down]),
          key(up, airborne ? prior.a : down.a, -1),
          key(up + 12, 1, 1),
          key(up + 15, 1, -1),
        ];
        const at = new Map<number, MoonState>();
        run(seed, level, trial, (_, s) => {
          if ([down.t - 1, up - 1, up, up + 11, up + 15].includes(s.tick)) at.set(s.tick, s);
        });
        const before = at.get(down.t - 1)!,
          high = at.get(up - 1)!,
          released = at.get(up)!,
          low = at.get(up + 11)!;
        if (
          ![before, high, released, low].every(onMoonVine) ||
          high.y <= before.y ||
          low.y >= high.y
        )
          continue;
        equal(at.get(up + 15)!.mode, MODE_FLIGHT);
        if (airborne) {
          ok((before.pressTick ?? 0) < 0);
          through = true;
        } else held = true;
      }
    }
  }
  ok(through && held && neutral && catches > 0 && launches > 0);
  console.log(level ?? "normal", { proofs: 64, catches, launches, held, through, neutral });
}
