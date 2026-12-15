// On f2d73cc27 the --record path captured two unmodified runs per game and
// level. Exclusive creation prevents replacing the fixture on later stamps.
import { skylineGameFor, SKYLINE_KIND_GOLD, skylineStdParts } from "../src/lib/arcade/skyline";
import { swingGameFor, swingDarkFrom, SWING_NO_DARK } from "../src/lib/arcade/swing";
import { readLadderWitnesses } from "./swing-ladder-deal";
import { swingSlideSubmission } from "./swing-slide-deal";
import { flipGameFor, WALL_MOVE } from "../src/lib/arcade/flip";
import { encodeFlipEvents } from "./flip-ladder-legacy-record";
import {
  SURF_MOSS,
  MODE_CLING,
  MODE_FLIGHT,
  ninjaBodyFor,
  moonDeal,
  moonGameFor,
  moonCheckpoint,
  NINJA_CHECKPOINT_INTERVAL,
} from "../src/lib/arcade/ricochetNinja";
import { encodeMoonRun, replayMoonRun } from "../src/lib/duel/ricochet";
import { skylineProofRun } from "./skyline-ladder-deal";
import { SKYLINE_V12_DEAL } from "../src/lib/duel/skylineDealV12.server";
import { SWING_LADDER_DEAL } from "../src/lib/duel/swingLadderDeal.server";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { PuzzleData } from "../src/lib/duel/types";

import { deepStrictEqual, equal } from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync, gunzipSync } from "node:zlib";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { dealAt } from "./level-tune";
import { playDealt } from "./d5-ladder-lib";
const file = "scripts/fixtures/action-f2d73cc27.json.gz";
const games = ["swing", "ricochet", "skyline", "flip"] as const;
const levels = ["easy", "normal", "hard", "expert"] as const;
function stable(value: unknown) {
  return JSON.parse(
    JSON.stringify(value, (k, v) =>
      ["diag", "clientLag", "replayMs"].includes(k) ? undefined : v,
    ),
  );
}
if (process.argv.includes("--record")) {
  const rows = [];
  for (const game of games)
    for (const level of levels) {
      const puzzle = dealAt(game, level, 0);
      for (const skill of ["average", "perfect"] as const) {
        const { raw, score } = await playDealt(game, puzzle, skill);
        console.log(game, level, skill, score);
        rows.push({ puzzle, raw, result: stable(gradeAnswer(puzzle, raw, 0)) });
      }
    }
  writeFileSync(file, gzipSync(JSON.stringify(rows)), { flag: "wx" });
}
const rows = JSON.parse(gunzipSync(readFileSync(file)).toString());
equal(rows.length, 32);
for (const { puzzle, raw, result } of rows)
  deepStrictEqual(stable(gradeAnswer(puzzle, raw, 0)), result);
console.log("32 legacy grades identical");
function proof(puzzle: PuzzleData, raw: string) {
  const g = gradeAnswer(puzzle, raw, 0);
  equal(g.score, 200, JSON.stringify([puzzle, g]));
  equal(Boolean((g.extra as { flagged?: boolean })?.flagged), false);
}
for (const level of levels) {
  const lv = level === "normal" ? null : level;
  const at = lv ? { level: lv } : {};
  for (let n = 0; n < 16; n++) {
    const seed = 12345 + n * 7919;
    const flip = { type: "flip", seed, flipRev: 15, ...at } as const;
    const course = flipGameFor(15, lv).init(seed).corridor!;
    const moves: ArcadeInputEvent[] = [];
    let wall = 0;
    function move(t: number, to: number) {
      const delta = (to - wall + 4) % 4;
      moves.push({ t, k: 0, a: delta === 2 ? 0 : delta === 1 ? 1 : -1, b: 0, c: 0, d: 0 });
      wall = to;
    }
    for (const [i, g] of course.gates.entries()) {
      // Leave a three-tick margin before the obstacle. On alternate gates
      // use a two-move route with three ticks at rest between moves.
      const last = g.at - 3 - WALL_MOVE + 1;
      if (i % 2 === 0) move(last - WALL_MOVE - 3, (wall + ((wall + 1) % 4 === g.open ? 2 : 1)) % 4);
      move(last, g.open);
    }
    proof(flip, encodeFlipEvents(flip, moves).raw);
    const mg = moonGameFor(7, lv);
    const events = moonDeal(seed, 7, lv).witness.map(({ t, a }) => ({
      t,
      k: 1,
      a,
      b: 0,
      c: 0,
      d: 0,
    }));
    const byTick = new Map(events.map((e) => [e.t, e]));
    let s = mg.init(seed);
    const checkpoints = [];
    while (!mg.isOver(s)) {
      s = mg.step(s, byTick.get(s.tick + 1) ?? null);
      if (s.tick % NINJA_CHECKPOINT_INTERVAL === 0) checkpoints.push(moonCheckpoint(s));
    }
    proof(
      { type: "ricochet", seed, ricoRev: 7, ...at },
      encodeMoonRun({ seed, claimedScore: mg.score(s), events, endTick: s.tick, checkpoints }),
    );
  }
  console.log(level, "16 Moon Climb and Roofbound oracle pairs");
  for (const seed of SKYLINE_V12_DEAL[level]) {
    const r = skylineProofRun({ type: "skyline", skylineRev: 14, seed, ...at });
    equal(r.score, 200);
    equal(r.flagged, false);
    equal(r.limits, true);
  }
  console.log(level, SKYLINE_V12_DEAL[level].length, "High Rise deals");
}
for (const level of levels) {
  const good = [];
  for (const { seed, events } of readLadderWitnesses(level).witnesses) {
    const raw = swingSlideSubmission(
      seed,
      events.map(([t, k, a]) => ({ t: t!, k: k!, a: a!, b: 0, c: 0, d: 0 })),
      20,
      level === "normal" ? null : level,
    );
    const result = gradeAnswer(
      { type: "swing", swingRev: 20, seed, ...(level === "normal" ? {} : { level }) },
      raw,
      0,
    );
    if (result.score === 200) {
      equal(Boolean((result.extra as { flagged?: boolean })?.flagged), false);
      good.push(seed);
    }
  }
  deepStrictEqual(good, SWING_LADDER_DEAL[level]);
  console.log(level, good.length, "Grappler deals");
}

// Direct edge cases and a recorded press/release replay on each level.
for (const level of ["easy", "normal", "hard", "expert"] as const) {
  const g = skylineGameFor(14, level);
  const start = g.init(12345);
  const s = {
    ...start,
    kinds: [SKYLINE_KIND_GOLD, ...start.kinds!.slice(1)],
    x: start.blocks[0]!.x,
  };
  const perfect = g.step(s, true);
  const trimmed = g.step({ ...s, x: s.x + 10 * 256 }, true);
  equal(trimmed.golds, 1);
  equal(trimmed.perfectGold, 0);
  equal(perfect.golds, 1);
  equal(perfect.perfectGold, 1);
  equal(g.step({ ...s, x: s.x + s.w }, true).golds, 0);
  equal(skylineStdParts(trimmed)?.find((p) => p.key === "gold")?.points, level === "easy" ? 3 : 5);
  equal(skylineStdParts(perfect)?.find((p) => p.key === "gold")?.points, level === "easy" ? 6 : 10);
  const m = moonGameFor(7, level);
  const init = m.init(12345);
  const vine = init.tower.patches.find((p) => p.kind === SURF_MOSS)!;
  const body = ninjaBodyFor(7);
  const cling = {
    ...init,
    wall: vine.wall,
    x: body.clingX[vine.wall]!,
    y: (vine.lo + 8) * 256,
    mode: MODE_CLING,
    safe: 100,
    ledge: -1,
  };
  const slide = m.step(cling, null);
  equal(slide.y, cling.y - 256);
  const press = (t: number, b: number) => ({ t, k: 1, a: 1, b, c: 0, d: 0 });
  let held = m.step(slide, press(2, 1));
  equal(held.y, slide.y + 512);
  for (let i = 0; i < 12; i++) held = m.step(held, null);
  const release = m.step(held, press(15, -1));
  equal(release.mode, MODE_CLING);
  equal(release.y, held.y - 256);
  const leap = m.step(m.step(release, press(16, 1)), press(17, -1));
  equal(leap.mode, MODE_FLIGHT);
  const events = [press(1, 1), press(42, -1), press(52, 1), press(54, -1)];
  const checkpoints = [];
  let run = init;
  while (!m.isOver(run)) {
    run = m.step(run, events.find((e) => e.t === run.tick + 1) ?? null);
    if (run.tick % NINJA_CHECKPOINT_INTERVAL === 0) checkpoints.push(moonCheckpoint(run));
  }
  const replay = replayMoonRun(
    12345,
    encodeMoonRun({
      seed: 12345,
      claimedScore: m.score(run),
      events,
      endTick: run.tick,
      checkpoints,
    }),
    7,
    level,
  );
  equal(replay.flagged, false);
  equal(replay.score, m.score(run));
  equal(swingDarkFrom(swingGameFor(20, level).init(12345)), SWING_NO_DARK);
}
console.log("Vine input, gold, and lighting checks passed at every level");
