/**
 * burst19-check (no browser, about 10 s): Fission burstRev 19, splits and fusions at their signed sizes, with the aiming marks (docs/gameplay/games/burst.md,
 * docs/arcade-standard/burst.md "burstRev 19").
 *
 *  1. The deal: rooms deal burstRev 19 on its proved list; the pins deal the older stamps.
 *  2. Every dealt seed at every level: the witness scores 200 through the server's grade, inside human input limits.
 *  3. The rules, on built states: splits by the struck part, mirrors, fusions, shields, the boss, lost lives, the endings.
 *  4. The drawing: every atom inside its own circle, and no state changed by it.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { burstAtomId, burstAtomsOf, burstCeilingOf, burstEdge, burstGameFor, BURST_INPUT_FIRE, BURST_INPUT_MOVE, BURST_TALL_H, BURST_WORLD_W, type BurstBall, type BurstState } from "../src/lib/arcade/burst";
import { burstFusionParts, BURST_STEPS_STD, fusionAim, FUSION_ASK_TICKS, fusionSplitPaths, BURST_REV_STEPS, FUSION_BOSS_RINGS, FUSION_BOSS_WAVE, FUSION_FLOOR, FUSION_WAVES, fusionBounceV, fusionPar, fusionRadius, fusionWavePoints } from "../src/lib/arcade/burstFusion";
import { BOUNCE_HEAVY, BOUNCE_LIGHT, FUSION_BODY_19, FUSION19_LEVELS, FUSION19_POINTS, FUSION_TUNING as T } from "../src/lib/arcade/burstFusionTuning";
import { burstArtGameFor } from "../src/lib/arcade/burst.renderer";
import { decodeBurstRun } from "../src/lib/duel/burst";
import { BURST_FUSION19_DEALS } from "../src/lib/duel/burstFusion19Deals.server";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { BurstPuzzleData } from "../src/lib/duel/types";
import { finishRun, MOVE, REACT, serverFusion } from "./burst-fusion-player";
import { BURST19_DEAL, dealSource, LEVELS, readWins, SPARE_S } from "./burst19-deal";
import { dealAt } from "./level-tune";
import { createCanvas } from "./retro-render-lib";

const FP = 256;
const WAVES = FUSION19_POINTS.waves;
const wins = readWins();
assert.equal(BURST_STEPS_STD.parts.reduce((a, p) => a + p.max, 0), 200);
assert.equal(WAVES.reduce((a: number, b) => a + b, 0), 130);
assert.equal(FUSION_FLOOR, BURST_TALL_H);

/* 1. The deal. */
assert.equal(readFileSync(BURST19_DEAL, "utf8"), dealSource(wins), "the deal is what its witnesses build");
for (const level of LEVELS) {
  const puzzle = dealAt("burst", level, 11) as BurstPuzzleData;
  assert.equal(puzzle.burstRev, BURST_REV_STEPS);
  assert(BURST_FUSION19_DEALS[level].includes(puzzle.seed) && new Set(BURST_FUSION19_DEALS[level]).size === 60);
  for (const [pin, rev] of [["arcadePreDifficulty", 18], ["burstPreFusion", 17], ["burstPreDirectional", 16], ["burstPreRedesign", 15], ["burstPreOvercharge", 14]] as [DealPin, number][])
    assert.equal((withDealOptions({ pins: [pin] }, () => dealAt("burst", level, 11)) as BurstPuzzleData).burstRev, rev);
}
console.log("PASS deal: burstRev 19 on its proved list, older stamps under their pins");

/* 2. Every seed's witness. */
assert(REACT * 1000 >= 250 * 60 && MOVE * 1000 >= 150 * 60, "the planner keeps the human limits");
for (const level of LEVELS) {
  const base = dealAt("burst", level, 0) as BurstPuzzleData;
  const game = burstGameFor(BURST_REV_STEPS, level);
  let slowest = 0, fusions = 0, shields = 0;
  for (const { seed, raw } of wins[level]) {
    const g = gradeAnswer({ ...base, seed }, raw, 0);
    const x = g.extra!;
    assert(g.score === 200 && g.isCorrect && x["flagged"] === false, `${level} ${seed}: ${g.score}`);
    assert.equal(x["lives"], FUSION19_LEVELS[level].lives, "no life lost");
    const reveal = x["reveal"] as { lines: string[]; outcome: string };
    assert(reveal.outcome === "finish" && reveal.lines.at(-1) === "Total → 200" && reveal.lines.includes("Clear speed 30 · accuracy 10 · lives 30 +70"), `${level} ${seed}: results ${JSON.stringify(reveal)}`);
    fusions += Number(x["fusions"]);
    shields += Number(x["shields"]);
    slowest = Math.max(slowest, Number(x["endedSeconds"]));
    // Every press and beam starts 250 ms or more after the latest split, fusion or entrance; a hold lasts 150 ms or more.
    const byTick = new Map(decodeBurstRun(raw).events.map((e) => [e.t, e]));
    let s = game.init(seed), event = 0, held = 0;
    while (!game.isOver(s)) {
      const e = byTick.get(s.tick + 1);
      const n = game.step(s, e ?? null);
      if (e && (e.k === BURST_INPUT_FIRE || n.heldDir !== 0)) assert(e.t - event >= REACT, `${level} ${seed}: an input ${e.t - event} ticks after an event`);
      if (n.heldDir !== s.heldDir) {
        if (s.heldDir) assert(n.tick - held >= MOVE, `${level} ${seed}: a hold of ${n.tick - held} ticks`);
        held = n.tick;
      }
      if (n.hits !== s.hits || n.wave !== s.wave) event = n.tick;
      s = n;
    }
  }
  assert(slowest <= 90 - SPARE_S + 0.05 && fusions > 60 && shields > 60);
  console.log(`PASS ${level}: ${wins[level].length} of ${wins[level].length} dealt seeds score 200 through the server, slowest in ${slowest.toFixed(1)} s (${fusions} fusions, ${shields} shields)`);
}

/* 3. The rules. */
for (const level of LEVELS) {
  const game = burstGameFor(BURST_REV_STEPS, level);
  const lv = FUSION19_LEVELS[level];
  const seed = wins[level][0]!.seed;
  const first = game.init(seed);
  const stepN = (s: BurstState, n: number, input: ArcadeInputEvent | null = null) => { for (let i = 0; i < n && !game.isOver(s); i++) s = game.step(s, i ? null : input); return s; };
  const until = (s: BurstState, when: (s: BurstState) => boolean, most = 900) => { for (let i = 0; i < most && !when(s) && !game.isOver(s); i++) s = game.step(s, null); assert(when(s), "never happened"); return s; };
  const fire = (s: BurstState) => stepN(s, 1, burstEdge(s, 0, true));
  /** Wave `wave` under way with these atoms only, the cannon at x and never touched. */
  const chamber = (wave: number, balls: Partial<BurstBall>[], x = 195, extra: Partial<BurstState> = {}): BurstState => ({
    ...first, tick: 1000, wave, cleared: wave - 1, waveAt: 900, x: x * FP, targetX: x * FP, invuln: 1e9, acted: 1,
    balls: balls.map((b, i) => ({ size: 1, bounce: 0, x: 195 * FP, y: 300 * FP, vx: 0, vy: 0, id: burstAtomId(wave, i), unstable: 0, ...b })),
    fu: { ...first.fu!, unstable: first.fu!.unstable.map(() => []) }, ...extra,
  });

  // The waves are the tuning's, dealt once; each wave's unstable fragments are of its own atoms, never both twins.
  first.fu!.spawns.forEach((w, i) => assert.deepEqual(w.map((s) => [s.size, s.bounce]), i === 4 ? [[0, 0]] : lv.waves[i]!.map((s) => [s.size, s.bounce])));
  assert.deepEqual(game.init(seed), first);
  for (const { seed: other } of wins[level])
    game.init(other).fu!.unstable.forEach((ids, w) => {
      assert(ids.length <= lv.unstable && ids.every((id) => (id & 0xf) > 1 && !ids.includes(id ^ 1)), `wave ${w + 1}: ${ids}`);
    });
  assert.deepEqual(first.fu!.worth.at(-1), FUSION_BOSS_RINGS + 1 + lv.bossInto.reduce((a, s) => a + burstAtomsOf(s.size), 0));

  // Where the beam strikes sets the halves: left of centre sends both right, right of it both left, the middle parts them.
  const strike = (offset: number, ball: Partial<BurstBall> = {}) => {
    const r = fusionRadius(first, { size: 1 });
    const hit = until(fire(chamber(1, [ball], 195 + Math.round(r * offset))), (s) => s.hits === 1);
    return hit.balls;
  };
  const dirs = (balls: BurstBall[]) => balls.map((b) => Math.sign(b.vx));
  assert.deepEqual(dirs(strike(0)), [-1, 1]);
  assert.deepEqual(dirs(strike(-0.7)), [1, 1]);
  assert.deepEqual(dirs(strike(0.7)), [-1, -1]);
  const pair = strike(-0.7);
  assert(pair[0]!.vx > pair[1]!.vx && pair[0]!.vy > pair[1]!.vy, "one half fast and low, the other slow and high");
  assert.deepEqual(strike(0.7).map((b) => -b.vx), pair.map((b) => b.vx), "left and right are mirrors");
  assert(strike(0, { bounce: BOUNCE_LIGHT }).every((b) => b.bounce === BOUNCE_LIGHT && b.size === 2), "halves keep the bounce, one size down");
  assert.equal(strike(0, { size: 3 }).length, 0, "the smallest vanish");

  // Bounces: light rises higher, heavy stays lower; walls and the ceiling are mirrors, never chance.
  for (const size of [0, 1, 2, 3]) assert(fusionBounceV(BOUNCE_LIGHT, size) > fusionBounceV(0, size) && fusionBounceV(0, size) > fusionBounceV(BOUNCE_HEAVY, size));
  const r1 = fusionRadius(first, { size: 1 });
  const wall = stepN(chamber(1, [{ x: (r1 + 1) * FP, vx: -500 }]), 1).balls[0]!;
  assert(wall.vx === 500 && wall.x === r1 * FP);
  const roof = stepN(chamber(1, [{ y: (burstCeilingOf(first) + r1 + 1) * FP, vx: 500, vy: -1000 }]), 1).balls[0]!;
  assert(roof.vy === 1000 - 32 && roof.vx === 500);

  // Fusions: an unstable atom with one of its size, not a twin; both go with all they held; plain atoms pass through.
  const meet = (a: Partial<BurstBall>, b: Partial<BurstBall>, extra: Partial<BurstState> = {}) => stepN(chamber(2, [{ x: 100 * FP, ...a }, { x: (100 + r1) * FP, ...b }, { x: 330 * FP, y: 200 * FP }], 195, extra), 1);
  const fused = meet({ unstable: 1 }, {});
  assert(fused.balls.length === 1 && fused.fu!.done[1] === 2 * burstAtomsOf(1) && fused.fu!.fusions === 1 && fused.hits === 2 * burstAtomsOf(1));
  assert.equal(meet({}, {}).balls.length, 3, "plain atoms pass through each other");
  assert.equal(meet({ unstable: 1 }, { size: 2 }).balls.length, 3, "another size does not fuse");
  assert.equal(meet({ unstable: 1, id: burstAtomId(2, 0, 2) }, { id: burstAtomId(2, 0, 3) }).balls.length, 3, "twins do not fuse");
  assert.equal(fused.fu!.landed[1]! + fused.fu!.missed[1]!, 0, "a fusion takes no beam");
  // No area reaction: two pairs side by side fuse as pairs, and nothing else goes.
  const chain = stepN(chamber(2, [{ x: 100 * FP, unstable: 1 }, { x: 110 * FP }, { x: 250 * FP, unstable: 1 }, { x: 260 * FP }, { x: 120 * FP }]), 1);
  assert(chain.fu!.fusions === 2 && chain.balls.length === 1);

  // Shields: the first fusion of a wave, one held; it carries over and breaks on a touch, which costs no life.
  assert(fused.shield === 1 && fused.fu!.shields === 1 && chain.fu!.shields === 1);
  const kept = meet({ unstable: 1 }, {}, { shield: 1 });
  assert(kept.shield === 1 && kept.fu!.shields === 0);
  assert.equal(meet({ unstable: 1 }, {}, { fu: { ...chamber(2, []).fu!, shieldWave: 2 } }).shield, 0, "one shield a wave");
  const onCannon = { x: 195 * FP, y: (BURST_TALL_H - 40) * FP };
  const broke = stepN(chamber(3, [onCannon], 195, { shield: 1, invuln: 0 }), 1);
  assert(broke.shield === 0 && broke.lives === lv.lives && broke.invuln === T.protectTicks);
  const next = stepN(chamber(1, [{ size: 3, y: 100 * FP }], 195, { shield: 1 }), 1);
  assert.equal(until(fire(next), (s) => s.wave === 2).shield, 1, "a shield lasts into the next wave");

  // The dome: with a shield up, the curve that is drawn is what an atom meets, all round the cannon.
  for (const [dx, dy] of [[0, 1], [0.6, 0.8], [-0.8, 0.6]] as const) {
    const ring = (gap: number) => stepN(chamber(3, [{ x: Math.round((195 + dx * (FUSION_BODY_19.dome + r1 + gap)) * FP), y: Math.round((BURST_TALL_H - dy * (FUSION_BODY_19.dome + r1 + gap)) * FP) }], 195, { shield: 1, invuln: 0 }), 1).shield;
    assert(ring(-2) === 0 && ring(3) === 1, `the dome at ${dx}, ${dy}`);
  }

  // The aiming marks say what the beam would do: the atom under it, the side, and the halves' own flight.
  for (const off of [-0.7, 0, 0.7]) {
    const still = chamber(1, [{ y: 200 * FP, vx: 300 }, { x: 60 * FP, y: 100 * FP }], 195 + Math.round(r1 * off));
    const before = JSON.stringify(still);
    const aim = fusionAim(still)!;
    assert(aim.ball === still.balls[0] && aim.side === Math.sign(off), `aim ${off}: ${aim.side}`);
    const paths = fusionSplitPaths(still, aim.ball, aim.side, 60, 6);
    assert(paths.length === 2 && paths.every((p) => p.size === 2 && p.at.length === 10), "two dotted paths");
    assert.deepEqual(paths.map((p) => Math.sign(p.at[9]![0] - p.at[0]![0])), dirs(strike(off)), "the dots go where the halves go");
    assert.equal(JSON.stringify(still), before, "aiming changes nothing");
  }
  assert.equal(fusionAim(chamber(1, [{ x: 60 * FP }], 300)), null, "nothing over the cannon, nothing marked");

  // A touch without one: a life, a second of protection, the atoms and the clock carry on, the points stay.
  const start = chamber(3, [onCannon], 195, { invuln: 0 });
  const touched = stepN(start, 1);
  assert(touched.lives === lv.lives - 1 && touched.invuln === T.protectTicks && touched.balls.length === 1 && touched.tick === 1001 && game.score(touched) === game.score(start));
  assert.equal(stepN(touched, T.protectTicks - 1).lives, lv.lives - 1);
  const last = stepN(chamber(3, [onCannon], 195, { invuln: 0, lives: 1 }), 1);
  assert(game.isOver(last) && last.ended === 2);

  // One beam at a time; a miss climbs to the ceiling and costs accuracy only.
  const up = fire(chamber(1, [{ x: 60 * FP }], 300));
  assert.equal(stepN(up, 1, { t: up.tick + 1, k: BURST_INPUT_FIRE, a: 0, b: (up.fireBit ?? 0) ^ 1, c: 0, d: 0 }).shots.length, 1);
  const missed = until(up, (s) => s.shots.length === 0);
  assert(missed.fu!.missed[0] === 1 && missed.lives === lv.lives && missed.miss!.y === burstCeilingOf(missed) * FP);

  // A shot asked for in the beam's last moments goes the tick after it ends, from where it was asked; an earlier one is lost, and so are two.
  const ends = missed.tick - up.tick;
  const askAt = (before: number, dir: -1 | 0 = 0) => {
    let s = stepN(up, ends - before - 1);
    s = stepN(s, 1, burstEdge(s, 0, true));
    const x = s.x;
    if (dir) s = stepN(s, 1, burstEdge(s, dir, false));
    s = stepN(s, missed.tick + 1 - s.tick);
    return { s, x };
  };
  for (let before = 0; before <= 14; before++) assert.equal(askAt(before).s.shots.length, before < FUSION_ASK_TICKS ? 1 : 0, `asked ${before} ticks before the beam ends`);
  const walked = askAt(8, -1);
  assert(walked.s.shots[0]!.x === walked.x && walked.s.x < walked.x, "it goes up where it was asked for");
  assert.equal(stepN(askAt(4).s, ends + 20).fu!.missed[0], 2, "one shot kept is one shot fired");
  let hammered = stepN(up, ends - 20);
  for (const gap of [14, 4]) hammered = stepN(stepN(hammered, 1, burstEdge(hammered, 0, true)), gap);
  assert(hammered.tick === missed.tick && stepN(hammered, 1).shots.length === 0, "asked for twice in one climb, nothing is kept");

  // The boss: two rings, then a third hit that splits it by where it lands, into the level's two atoms.
  const boss = until({ ...chamber(5, []), wave: 4, cleared: 4, nextWaveAt: 1001 }, (s) => s.wave === FUSION_BOSS_WAVE);
  assert(boss.balls.length === 1 && boss.balls[0]!.ring === FUSION_BOSS_RINGS && fusionRadius(boss, boss.balls[0]!) === fusionRadius(boss, { size: 0 }) + FUSION_BOSS_RINGS * T.ringPx);
  let b: BurstState = { ...boss, balls: [{ ...boss.balls[0]!, x: 220 * FP, y: 300 * FP, vx: 0 }] };
  for (let i = 1; i <= 3; i++) b = until(fire(b), (s) => s.fu!.done[4] === i);
  assert.deepEqual(b.balls.map((k) => [k.size, k.bounce]), lv.bossInto.map((k) => [k.size, k.bounce]));
  assert(b.balls.every((k) => k.vx > 0), "a hit on its left sends both right");

  // Points: a share of the wave, speed and accuracy only once it is cleared; clearing the fifth ends the run at once.
  const fu = first.fu!;
  for (let w = 0; w < FUSION_WAVES; w++) {
    const at = (done: number, took: number, landed: number, miss: number) => fusionWavePoints({ ...fu, done: fu.done.map((_, i) => (i === w ? done : 0)), took: fu.took.map((_, i) => (i === w ? took : 0)), landed: fu.landed.map((_, i) => (i === w ? landed : 0)), missed: fu.missed.map((_, i) => (i === w ? miss : 0)) }, w);
    const worth = fu.worth[w]!, par = fusionPar(fu, w);
    assert.deepEqual(at(worth, par, 9, 0), { core: WAVES[w]!, speed: FUSION19_POINTS.speed, accuracy: FUSION19_POINTS.accuracy });
    assert.deepEqual(at(worth - 1, 0, 9, 0), { core: Math.trunc((WAVES[w]! * (worth - 1)) / worth), speed: 0, accuracy: 0 });
    assert.equal(at(worth, Math.trunc((par * lv.parZeroPct) / 100), 9, 0).speed, 0);
    let was = 11;
    for (let t = par; t < par * 4; t += 20) { const p = at(worth, t, 1, 0).speed; assert(p <= was); was = p; }
    assert.equal(at(worth, par, lv.accZero, 100 - lv.accZero).accuracy, 0);
  }
  const end = until(fire(chamber(5, [{ size: 3, y: 100 * FP }])), (s) => game.isOver(s));
  assert(end.done === 1 && end.ended === 1 && end.tick < 90 * 60);
  // Lives kept: all of them pay the part in full, each one lost takes an equal share, and only a full clear pays any.
  for (let left = 0; left <= lv.lives; left++) {
    const of = (s: BurstState) => burstFusionParts({ ...s, lives: left })!.find((p) => p.key === "lives")!.points;
    assert.equal(of(end), Math.trunc((FUSION19_POINTS.lives * left) / lv.lives));
    assert.equal(of({ ...end, done: 0 }), 0);
  }
  const late = stepN({ ...chamber(4, [{ y: 100 * FP }]), tick: 90 * 60 - 1 }, 1);
  assert(game.isOver(late) && late.done === 0);
  const idle = serverFusion(seed, level, finishRun(seed, level, [], BURST_REV_STEPS).raw, BURST_REV_STEPS);
  assert(idle.score === 0 && !idle.flagged);
  const jump = finishRun(seed, level, [{ t: 100, k: BURST_INPUT_MOVE, a: 60, b: 0, c: 1, d: 0 }], BURST_REV_STEPS);
  assert(serverFusion(seed, level, jump.raw, BURST_REV_STEPS).flagged, "a jump the controls cannot make is refused");
  console.log(`PASS ${level} rules: splits, mirrors, fusions, shields, the boss, lost lives, points, endings`);
}

/* 4. The drawing. */
for (const level of LEVELS) {
  const game = burstArtGameFor(BURST_REV_STEPS, level);
  const w = wins[level][0]!;
  const byTick = new Map(decodeBurstRun(w.raw).events.map((e) => [e.t, e]));
  const ctx = createCanvas(390, 650).getContext("2d") as unknown as CanvasRenderingContext2D;
  // Every circle and ellipse the marks draw stays inside its atom's own width.
  let s = game.init(w.seed), draws = 0;
  const wide = new Set<string>();
  const ellipse = ctx.ellipse.bind(ctx);
  ctx.ellipse = (x: number, y: number, rx: number, ry: number, ...rest: [number, number, number]) => {
    const near = s.balls.filter((b) => Math.abs(b.x / FP - x) < 0.01);
    if (near.length && !near.some((b) => rx + 1.5 <= fusionRadius(s, b) + 2)) wide.add(`${rx}`);
    ellipse(x, y, rx, ry, ...rest);
  };
  while (!game.isOver(s)) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null);
    if (s.tick % 20 && !game.isOver(s)) continue;
    const before = JSON.stringify(s);
    game.draw!(ctx, s, { width: 390, height: 650 });
    assert.equal(JSON.stringify(s), before);
    draws++;
  }
  assert(draws > 60 && wide.size === 0, [...wide].join());
}
assert.equal(BURST_WORLD_W, 390);
console.log("PASS drawing: marks inside their atoms, no state changed");
console.log("burst19-check passed");
