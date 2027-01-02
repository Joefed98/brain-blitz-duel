/**
 * rally17-check (no browser, about 20 s): Rally rallyRev 17, setups and finishes (docs/gameplay/games/rally.md,
 * docs/arcade-standard/rally.md "rallyRev 17").
 *
 *  1. The deal: rooms deal rallyRev 17 on its proved list; the pins deal the older stamps.
 *  2. Every dealt seed at every level: the witness scores 200 through the server's grade, inside human input limits.
 *  3. The rules, on built states: angles, spin, setups, both finishes, banks, a missed finish, two gold balls, a lost
 *     gold ball, a lost blue ball, the endings.
 *  4. The drawing: every piece at the sim's own place, and no state changed by it.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { rallyGameFor, rallyPaddleWOf, RALLY_PADDLE_LIFT, RALLY_TARGET_W, RALLY_V10_H, RALLY_V10_W, RALLY_V16_BALL_R, RALLY_WALL, type RallyBall, type RallyState } from "../src/lib/arcade/rally";
import { rallyAttackLit, rallyAttackParts, RALLY_ATTACK_STD, RALLY_KIND_DIFFICULT, RALLY_KIND_MISSED, RALLY_KIND_SETUP, RALLY_KIND_STANDARD, RALLY_LANES, RALLY_REV_ATTACK } from "../src/lib/arcade/rallyAttack";
import { RALLY_ATTACK_LEVELS, RALLY_ATTACK_TUNING as T } from "../src/lib/arcade/rallyAttackTuning";
import { drawRallyCourt, rallyFinishPanels } from "../src/lib/arcade/rallyCourt.renderer";
import { setDealPin, withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { decodeRallyRun } from "../src/lib/duel/rally";
import { RALLY_ATTACK_DEALS } from "../src/lib/duel/rallyAttackDeals.server";
import type { RallyPuzzleData } from "../src/lib/duel/types";
import { dealAt } from "./level-tune";
import { MOVE, REACT, finishRun, serverAttack } from "./rally-attack-player";
import { dealSource, LEVELS, RALLY17_DEAL, readWins, SPARE_S } from "./rally17-deal";
import { createCanvas } from "./retro-render-lib";

// Rooms deal rallyRev 18 since 2 Jan 2027 (arcade-difficulty-check rally): this check proves rallyRev 17 under its pin.
setDealPin("arcadePreDifficulty", true);
const FP = 256;
const wins = readWins();
assert.equal(RALLY_ATTACK_STD.parts.reduce((a, p) => a + p.max, 0), 200);

/* 1. The deal. */
assert.equal(readFileSync(RALLY17_DEAL, "utf8"), dealSource(wins), "the deal is what its witnesses build");
for (const level of LEVELS) {
  const puzzle = dealAt("rally", level, 11) as RallyPuzzleData;
  assert.equal(puzzle.rallyRev, RALLY_REV_ATTACK);
  assert(RALLY_ATTACK_DEALS[level].includes(puzzle.seed) && new Set(RALLY_ATTACK_DEALS[level]).size === 60);
  for (const [pin, rev] of [["rallyPreAttack", 16], ["rallyPreRedesign", 15], ["rallyPreOvercharge", 14]] as [DealPin, number][])
    assert.equal((withDealOptions({ pins: [pin] }, () => dealAt("rally", level, 11)) as RallyPuzzleData).rallyRev, rev);
}
console.log("PASS deal: rallyRev 17 on its proved list, older stamps under their pins");

/* 2. Every seed's witness. */
assert(REACT * 1000 >= 250 * 60 && MOVE * 1000 >= 150 * 60, "the planner keeps the human limits");
for (const level of LEVELS) {
  const base = dealAt("rally", level, 0) as RallyPuzzleData;
  let slowest = 0;
  const kinds = { difficult: 0, standard: 0 };
  for (const { seed, raw } of wins[level]) {
    const g = gradeAnswer({ ...base, seed }, raw, 0);
    const x = g.extra!;
    assert(g.score === 200 && g.isCorrect && x["flagged"] === false, `${level} ${seed}: ${g.score}`);
    assert.equal(x["lives"], RALLY_ATTACK_LEVELS[level].lives, "no life lost");
    const reveal = x["reveal"] as { lines: string[]; outcome: string };
    assert(reveal.outcome === "finish" && reveal.lines.at(-1) === "Total → 200 of 200", `${level} ${seed}: results ${JSON.stringify(reveal)}`);
    kinds.difficult += Number(x["difficults"]);
    kinds.standard += Number(x["standards"]);
    // Slides of at least MOVE ticks, each begun REACT ticks or more after the last contact.
    const events = decodeRallyRun(raw).events;
    const byTick = new Map(events.map((e) => [e.t, e]));
    const game = rallyGameFor(RALLY_REV_ATTACK, level);
    let s = game.init(seed), contact = 0, from = -9, last = -9, moved = 0;
    while (!game.isOver(s)) {
      const e = byTick.get(s.tick + 1);
      const n = game.step(s, e ?? null);
      if (e) {
        if (e.t !== last + 1) {
          if (last > 0) assert(moved >= MOVE || s.tick >= last, "a slide lasts 150 ms");
          from = e.t;
          moved = 0;
          assert(from - contact >= REACT || contact === 0, `${level} ${seed}: a slide begins ${from - contact} ticks after a contact`);
        }
        moved++;
        last = e.t;
      }
      if (n.hits + n.goldHits > s.hits + s.goldHits) contact = n.tick;
      s = n;
    }
    slowest = Math.max(slowest, Number(x["endedSeconds"]));
  }
  assert(slowest <= 60 - SPARE_S + 0.05);
  console.log(`PASS ${level}: ${wins[level].length} of ${wins[level].length} dealt seeds score 200 through the server, slowest in ${slowest} s (${kinds.difficult} difficult and ${kinds.standard} standard finishes)`);
}

/* 3. The rules. */
const PADDLE = RALLY_V10_H - RALLY_PADDLE_LIFT;
for (const level of LEVELS) {
  const game = rallyGameFor(RALLY_REV_ATTACK, level);
  const lv = RALLY_ATTACK_LEVELS[level];
  const seed = wins[level][0]!.seed;
  const quiet = { bumper: { x: -900, y: 0 }, bumper2: { x: -900, y: 0 } };
  const first = { ...game.init(seed), ...quiet, relaunch: 1e9 } as RallyState;
  const stepN = (s: RallyState, n: number, input: ArcadeInputEvent | null = null) => { for (let i = 0; i < n && !game.isOver(s); i++) s = game.step(s, i ? null : input); return s; };
  const until = (s: RallyState, when: (s: RallyState) => boolean, most = 700) => { for (let i = 0; i < most && !when(s) && !game.isOver(s); i++) s = game.step(s, null); assert(when(s)); return s; };
  /** A gold ball on its way up, straight at x, just under the wall. */
  const up = (x: number, extra: Partial<RallyBall> = {}): RallyBall => ({ x: x * FP, y: 90 * FP, vx: 0, vy: -1100, spin: 0, spun: 0, ret: 1, lit: 0, fin: 0, id: 0, ...extra });
  const play = (s: RallyState, golds: RallyBall[]): RallyState => ({ ...s, golds, atk: { ...s.atk!, due: s.atk!.due.map(() => 0) } });
  const a0 = first.atk!;
  const [padL, padR] = first.spots as [number, number];
  const mid = (left: number, w: number) => left + w / 2;

  // The wall: four pieces, a lane each, inside the court, the same k-th wall for everyone.
  const lane = (x: number) => Math.floor((x - RALLY_WALL) / Math.trunc((RALLY_V10_W - 2 * RALLY_WALL) / RALLY_LANES));
  assert.equal(new Set([padL, padR, a0.standard, a0.difficult].map(lane)).size, 4);
  assert(a0.standard + lv.standardW <= RALLY_V10_W - RALLY_WALL && a0.difficult + lv.difficultW <= RALLY_V10_W - RALLY_WALL && lv.difficultW < lv.standardW);

  // The contact point alone sets the angle, evenly either side; a moving paddle adds spin; a wall is a mirror.
  const half = Math.trunc(rallyPaddleWOf(first) / 2);
  const meet = (offset: number, vx: number, drag?: number) => {
    const s = play(first, [{ ...up(210 + offset), y: (PADDLE - RALLY_V16_BALL_R - 2) * FP, vx, vy: 900, ret: 0 }]);
    return stepN(s, 1, drag === undefined ? null : { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: drag, b: 0, c: 0, d: 0 }).golds[0]!;
  };
  assert.equal(meet(0, 0).vx, 0);
  assert(meet(half, 0).vx === -meet(-half, 0).vx && Math.abs(meet(half, 0).vx * 256 / first.speed - (T.steer * T.growPct) / 100) < 2, "the edge turns the ball by the tuning's angle");
  assert(Math.abs(meet(Math.trunc(half / 2), 0).vx - meet(Math.trunc(half / 2), 40).vx) < 6, "how the ball came in changes nothing");
  assert(meet(0, 0, 230).spun === 1 && meet(0, 0).spun === 0, "a swipe spins");
  const side = stepN(play(first, [up(20, { vx: -700, y: 400 * FP, ret: 0 })]), 4).golds[0]!;
  assert(side.vx === 700 && side.vy === -1100, "a wall mirrors the ball exactly");

  // A setup: 10 points, the ball's next return is a finish; a ball not returned by the paddle sets up nothing.
  const set = until(play(first, [up(mid(padL, RALLY_TARGET_W))]), (s) => s.golds[0]!.ret === 0);
  assert(set.atk!.setups === 1 && set.golds[0]!.lit === 1 && rallyAttackLit(set) && set.placeKind === RALLY_KIND_SETUP);
  assert.equal(until(play(first, [up(mid(padL, RALLY_TARGET_W), { ret: 0, vy: -1100 })]), (s) => s.golds[0]!.vy > 0).atk!.setups, 0);
  const returned = until({ ...set, golds: [{ ...set.golds[0]!, x: 210 * FP }] }, (s) => s.goldHits === 1);
  assert(returned.golds[0]!.fin === 1 && returned.golds[0]!.lit === 1);

  // The two finishes, by the side wall too; an unlit ball on a finish panel scores nothing.
  const lit = { lit: 1, fin: 1 };
  const difficult = until(play(set, [up(mid(a0.difficult, lv.difficultW), lit)]), (s) => s.golds[0]!.ret === 0);
  assert(difficult.atk!.difficults === 1 && difficult.placeKind === RALLY_KIND_DIFFICULT && !rallyAttackLit(difficult));
  const standard = until(play(set, [up(mid(a0.standard, lv.standardW), lit)]), (s) => s.golds[0]!.ret === 0);
  assert(standard.atk!.standards === 1 && standard.placeKind === RALLY_KIND_STANDARD && standard.golds.length === 1, "gold plays on after a finish");
  assert.equal(difficult.atk!.standards + standard.atk!.difficults, 0);
  const dark = until(play(first, [up(mid(a0.standard, lv.standardW))]), (s) => s.golds[0]!.ret === 0);
  assert(dark.atk!.standards === 0 && dark.atk!.missed === 0);
  const target = mid(a0.standard, lv.standardW);
  const wallX = target < 210 ? RALLY_WALL + RALLY_V16_BALL_R : RALLY_V10_W - RALLY_WALL - RALLY_V16_BALL_R;
  const sign = target < 210 ? 1 : -1;
  // Up from the far side of the bounce: 200 px of court, a 45-degree-or-less bank.
  const rise = Math.max(Math.abs(target - wallX), 40);
  const bank = until(play(set, [up(wallX + sign * 60, { ...lit, y: (52 + RALLY_V16_BALL_R + rise + 60) * FP, vx: -sign * 700, vy: -700 })]), (s) => s.golds[0]!.ret === 0);
  assert(bank.atk!.standards === 1, `${level}: a banked finish counts`);

  // A missed finish: the chance goes, the setup stays; on a pink pad it is a new setup.
  const spot = Array.from({ length: 380 }, (_, i) => i + 20).find((x) => [[padL, RALLY_TARGET_W], [padR, RALLY_TARGET_W], [a0.standard, lv.standardW], [a0.difficult, lv.difficultW]].every(([l, w]) => x + RALLY_V16_BALL_R + 1 < l! || x - RALLY_V16_BALL_R - 1 > l! + w!));
  if (spot !== undefined) {
    const missed = until(play(set, [up(spot, lit)]), (s) => s.golds[0]!.ret === 0);
    assert(missed.atk!.missed === 1 && missed.atk!.setups === 1 && !missed.golds[0]!.lit && missed.placeKind === RALLY_KIND_MISSED && game.score(missed) === game.score(set));
    assert(missed.atk!.standard !== a0.standard || missed.atk!.difficult !== a0.difficult, "the wall is dealt again");
  }
  const again = until(play(set, [up(mid(padR, RALLY_TARGET_W), lit)]), (s) => s.golds[0]!.ret === 0);
  assert(again.atk!.setups === 2 && again.golds[0]!.lit === 1 && again.atk!.missed === 1);

  // Two gold balls: each its own chance, one pair of panels, and the wall never moves under one on its way.
  const two = until(play(set, [up(mid(a0.standard, lv.standardW), lit), up(mid(padR, RALLY_TARGET_W), { id: 1, y: 500 * FP })]), (s) => s.golds[0]!.ret === 0);
  assert(two.atk!.standards === 1 && two.atk!.standard === a0.standard && two.spots!.join() === first.spots!.join(), "the wall waits for the second ball");
  const both = until(two, (s) => s.golds[1]!.ret === 0);
  assert(both.atk!.setups === 2 && both.golds[1]!.lit === 1 && !both.golds[0]!.lit && both.atk!.standard === a0.standard);
  assert.equal(lv.goldAtS.length, level === "hard" || level === "expert" ? 2 : 1);

  // A lost gold ball: no life, its chance gone, another two seconds later at a seeded place.
  const drop = (s: RallyState, g: Partial<RallyBall>) => play(s, [{ ...up(30), y: (RALLY_V10_H + 5) * FP, vy: 1100, ret: 0, ...g }]);
  const gone = until(drop(set, { lit: 1 }), (s) => s.golds.length === 0);
  assert(gone.lives === lv.lives && gone.atk!.setups === 1 && gone.atk!.due[0] === gone.tick + T.goldBackTicks);
  assert.equal(stepN(gone, T.goldBackTicks - 1).golds.length, 0);
  assert.equal(stepN(gone, T.goldBackTicks).golds.length, 1);
  assert.equal(until(first, (s) => s.golds.length === 1).tick, 5 * 60, "the first gold ball after five seconds");

  // A lost blue ball: a life, every chance out, served again after a moment while gold plays on; the last one ends it.
  const blueLost = (lives: number) => until({ ...play(set, [up(210, { lit: 1, y: 600 * FP })]), lives, relaunch: 0, x: 20 * FP, y: (RALLY_V10_H + 5) * FP, vx: 0, vy: 1100 }, (s) => s.lives === lives - 1);
  const lost = blueLost(4);
  assert(!lost.dead && !rallyAttackLit(lost) && lost.golds.length === 1 && lost.relaunch === lost.tick + T.blueBackTicks && game.score(lost) === game.score(set));
  const served = stepN(lost, T.blueBackTicks);
  assert(served.vy < 0 && served.relaunch === 0 && served.golds[0]!.y !== lost.golds[0]!.y);
  assert(game.isOver(blueLost(1)) && blueLost(1).dead);

  // 200 ends the run at once; the parts cap; a run without input scores 0.
  const nearly = play({ ...set, hits: 15, goldHits: 10, acted: 1 } as RallyState, [up(mid(a0.difficult, lv.difficultW), lit)]);
  nearly.atk = { ...nearly.atk!, setups: 9, difficults: 3 };
  assert.equal(game.score(nearly), 180);
  const done = until(nearly, (s) => game.isOver(s));
  assert(game.score(done) === 200 && !done.dead && done.tick < 3600 && done.atk!.doneAt === done.tick);
  assert.deepEqual(rallyAttackParts({ ...done, hits: 99, goldHits: 99 })!.map((p) => p.points), [80, 50, 40, 30]);
  const idle = serverAttack(seed, level, finishRun(seed, level, []).raw);
  assert(idle.score === 0 && !idle.flagged);
  // A bumper never leaves a ball bouncing between itself and the wall for ever.
  const stuck = stepN({ ...play(first, [up(200, { ret: 0, vy: 1100, y: 100 * FP })]), tick: 46 * 60, bumper: { x: 200, y: 260 } }, 700);
  assert((stuck.bounces ?? 0) < 12, "no endless bumper bounce");
  console.log(`PASS ${level} rules: angles, setups, finishes, banks, two gold balls, lost balls, endings`);
}

/* 4. The drawing. */
for (const level of LEVELS) {
  const game = rallyGameFor(RALLY_REV_ATTACK, level);
  const w = wins[level][0]!;
  const byTick = new Map(decodeRallyRun(w.raw).events.map((e) => [e.t, e]));
  const ctx = createCanvas(390, 776).getContext("2d") as unknown as CanvasRenderingContext2D;
  let s = game.init(w.seed), draws = 0;
  while (!game.isOver(s)) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null);
    const [st, df] = rallyFinishPanels(s);
    assert(st!.left === s.atk!.standard && st!.w === s.atk!.lv.standardW && df!.left === s.atk!.difficult && df!.w === s.atk!.lv.difficultW, "the panels are drawn where they collide");
    if (s.tick % 15 && !game.isOver(s)) continue;
    const before = JSON.stringify(s);
    drawRallyCourt(ctx, s, { width: 390, height: 776 });
    assert.equal(JSON.stringify(s), before);
    draws++;
  }
  assert(draws > 100);
}
console.log("PASS drawing: panels at the sim's places, no state changed");
console.log("rally17-check passed");
