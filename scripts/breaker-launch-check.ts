/**
 * Breaker brkRev 17 (26 Dec 2026, the last launch; docs/arcade-standard/breaker.md "brkRev 17"):
 *
 *  1. the deal: seeds of every level's list (breakerDealV17.server.ts) score exactly 200 through the server replay by play
 *     inside a player's limits (0.25 s to react, 0.15 s between taps, the paddle and the aim at 600 px a second); rooms deal
 *     their level's list on brkRev 17, the pin breakerPreLaunch brkRev 16 as before. Four seeds a level here, all 480 with
 *     `--full` (scripts/breaker17-deal.ts proved every one before it was listed);
 *  2. the walls are brkRev 16's, brick for brick;
 *  3. the charge: the level's own stand, five standard bricks or the first tougher one outright, its hits counted;
 *  4. the last launch: three bricks or fewer and five seconds without a break; only a still catch holds; the paddle stands
 *     while the drag turns the aim; a tap or the end of the hold fires; one launch a wait, another for a launch that hits;
 *  5. the aim line is the flight the sim then plays, and drawing it changes nothing;
 *  6. the score: 100 / 60 / 20 / 20, the whole wall by plain returns 140 at most, no gain in waiting;
 *  7. the replay: the server's own score, a changed checkpoint caught, the hold in the checksum;
 *  8. brkRev 1 to 16 play as they did: a seeded player's run at every stamp and level ends in the state recorded before
 *     this one was written.
 *
 *   bun scripts/breaker-launch-check.ts [--full]
 */
import { createHash } from "node:crypto";
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, recordInput, rngStep, rngValue, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  BRK16_LASER, BRK17_AIM_PX, BRK17_HARD_HIT, BRK17_HOLD_TICKS, BRK17_LAST, BRK17_PIERCE, BRK17_SPEC, BRK17_WAIT_TICKS, BRK_BRICK_W, BRK_CHECKPOINT_INTERVAL, BRK_REV_CHARGE, BRK_REV_LAUNCH, BRK_ROW_PITCH, BRK_RUN_TICKS,
  BRK_V9_COLS, BRK_WALL_Y, breakerGameFor, brk16Removed, brk17Flight, brk17Held, brk17Parts, brk17Ready, brk17RodeFull, brkCheckpoint, brkPaddleY, brkWallXOf, type BrkBall, type BrkState,
} from "../src/lib/arcade/breaker";
import { BREAKER16_LEVELS, BREAKER17_LEVELS, BREAKER18_LEVELS } from "../src/lib/arcade/retroLevels";
import { generateBreaker } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { encodeBreakerRun, replayBreakerRun } from "../src/lib/duel/breaker";
import { BREAKER17_DEALS } from "../src/lib/duel/breakerDealV17.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { ORACLE16_GAP, ORACLE16_REACT, ORACLE16_SLIDE } from "./breaker16-oracle";
import { breaker17Oracle } from "./breaker17-oracle";
import { LEGACY_PLAYS, legacyPlay } from "./breaker-launch-legacy";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
const DEAL_SIZE = 120;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/* 1. The deal. */
for (const level of LEVELS) {
  const list = BREAKER17_DEALS[level];
  ok(list.length === DEAL_SIZE && new Set(list).size === list.length, `${level}: ${DEAL_SIZE} distinct deal seeds (${list.length})`);
  let slowest = 0;
  let launches = 0;
  const some = FULL ? list : [0, 37, 74, 119].map((i) => list[i]!);
  for (const seed of some) {
    const { events, result: r } = breaker17Oracle(seed, level);
    let human = events[0]!.t >= ORACLE16_REACT;
    let tap = -99;
    let x = 210;
    for (const e of events) {
      if (e.k === ARCADE_INPUT_BUTTON) {
        human &&= e.t - tap >= ORACLE16_GAP;
        tap = e.t;
      } else {
        human &&= Math.abs(e.a - x) <= ORACLE16_SLIDE;
        x = e.a;
      }
    }
    ok(r.score === 200 && !r.flagged && human, `${level} deal seed ${seed}: the oracle's run scores ${r.score} through the server replay, inside the limits`);
    slowest = Math.max(slowest, r.state.endedTick);
    launches += r.state.shots ?? 0;
  }
  console.log(`  ${level}: ${some.length} of ${list.length} deal seeds at 200 through the server replay, the slowest at ${(slowest / 60).toFixed(1)} s, ${launches} last launches used`);
  for (let k = 0; k < 4; k++) {
    const d = withDealOptions({ pins: ["arcadePreDifficulty"] }, () => generateBreaker(level)); // brkRev 18 is dealt since 2 Jan 2027 (breaker18-check)
    ok(d.brkRev === BRK_REV_LAUNCH && list.includes(d.seed), `${level}: rooms deal one of the level's proved seeds on brkRev 17`);
  }
}
ok(withDealOptions({ pins: ["breakerPreLaunch"] }, () => generateBreaker("normal")).brkRev === BRK_REV_CHARGE, "the pin breakerPreLaunch deals brkRev 16 as before");
ok(withDealOptions({ pins: ["breakerPreCharge"] }, () => generateBreaker("normal")).brkRev === 15, "the pin breakerPreCharge still deals brkRev 15");
for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(GAME_LEVELS["breaker"]!.levels[level]!.settings) === JSON.stringify(BREAKER18_LEVELS[level]), `${level}: the registry's settings are brkRev 18's`); // brkRev 17's until 2 Jan 2027

/* 2. The walls. */
for (const level of LEVELS) {
  for (const seed of BREAKER17_DEALS[level].slice(0, 30)) {
    const { fin, rode, dry, hold, shots, lv16, ...now } = breakerGameFor(BRK_REV_LAUNCH, level).init(seed);
    const { lv16: before, ...was } = breakerGameFor(BRK_REV_CHARGE, level).init(seed);
    const { settle, ridePct, ...same } = lv16!;
    ok(fin === 1 && !rode && !dry && !hold && !shots && JSON.stringify(now) === JSON.stringify(was) && JSON.stringify(same) === JSON.stringify(before), `${level} seed ${seed}: brkRev 16's own wall, paddle, ball and lives`);
    ok(settle! >= 22 && ridePct! >= 40, `${level}: a stand and a share of its own`);
  }
  ok(JSON.stringify(Object.keys(BREAKER16_LEVELS[level])) === JSON.stringify(Object.keys(BREAKER17_LEVELS[level]).slice(0, -2)), `${level}: brkRev 16's table is as it was`);
}

/* The bench: a state in play with these bricks (cell → hits) and these balls. */
const game = breakerGameFor(BRK_REV_LAUNCH);
const STAND = BREAKER17_LEVELS.normal.settle;
const ev = (t: number, k: number, a: number): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });
const base = game.init(BREAKER17_DEALS.normal[0]!);
const padFp = brkPaddleY(base) * 256;
const ball = (o: Partial<BrkBall>): BrkBall => ({ x: 210 * 256, y: padFp - 40 * 256, vx: 0, vy: 1296, spam: 0, d: 0, c: 0, l: 0, ...o });
function scene(hits: Record<number, number>, balls: BrkBall[], o: Partial<BrkState> = {}): BrkState {
  const maxHp = new Array<number>(81).fill(0);
  for (const [i, hp] of Object.entries(hits)) maxHp[Number(i)] = hp;
  return { ...base, acted: 1, slide: [], slideAt: [], gold: new Array(81).fill(0), gild: maxHp.map((v) => (v === 4 ? 1 : 0)), maxHp, bricks: maxHp.slice(), balls, pause: 0, ...o };
}
function run(s0: BrkState, ticks: number, input: (s: BrkState) => ArcadeInputEvent | null = () => null): BrkState {
  let s = s0;
  for (let i = 0; i < ticks && !game.isOver(s); i++) s = game.step(s, input(s));
  return s;
}
const cell = (row: number, col: number) => row * BRK_V9_COLS + col;
const colX = (col: number) => (brkWallXOf(base) + col * BRK_BRICK_W + BRK_BRICK_W / 2) * 256;
const tap = (a = 0) => (s: BrkState) => ev(s.tick + 1, ARCADE_INPUT_BUTTON, a);
const drag = (x: number) => (s: BrkState) => ev(s.tick + 1, ARCADE_INPUT_DRAG, x);
const wobble = (s: BrkState) => ev(s.tick + 1, ARCADE_INPUT_DRAG, 200 + (s.tick % 2) * 20);

/* 3. The charge. */
{
  const land = (settle: number, level: Level = "normal", o: Partial<BrkState> = {}) => {
    const g = breakerGameFor(BRK_REV_LAUNCH, level);
    let s = { ...scene({ 0: 1 }, [ball({ y: padFp - 20 * 256 })]), lv16: BREAKER17_LEVELS[level], ...o, settle } as BrkState;
    let n = 0;
    while (s.balls[0]!.vy > 0) {
      s = g.step(s, null);
      n++;
    }
    return { c: s.balls[0]!.c, n };
  };
  for (const level of LEVELS) {
    const need = BREAKER17_LEVELS[level].settle;
    const { n } = land(0, level);
    ok(land(need - n, level).c === BRK17_PIERCE && land(need - n - 1, level).c === 0, `${level}: ${need} ticks of standing charge the return, ${need - 1} do not`);
  }
  const up = (c: number) => ball({ x: colX(4), y: (BRK_WALL_Y + 9 * BRK_ROW_PITCH + 60) * 256, vy: -1296, c });
  const column = (hp: number[]) => Object.fromEntries(hp.map((v, i) => [cell(8 - i, 4), v]));
  const until = (s0: BrkState) => {
    let s = s0;
    while (s.balls[0]!.vy < 0) s = game.step(s, null);
    return s;
  };
  const seven = until(scene(column([1, 1, 1, 1, 1, 1, 1]), [up(BRK17_PIERCE)]));
  ok(brk16Removed(seven).got === 6 && seven.rode === 5 && seven.balls[0]!.c === 0, "a charged ball passes through five standard bricks and bounces off the sixth, five charged hits");
  for (const hp of [2, 3, 4]) {
    const s = until(scene(column([1, hp, 1]), [up(BRK17_PIERCE)]));
    ok(s.bricks[cell(7, 4)] === 0 && s.bricks[cell(6, 4)] === 1 && s.balls[0]!.c === 0 && s.rode === 1 + hp && hp <= BRK17_HARD_HIT, `a charged ball breaks a ${hp}-hit brick outright and is spent, ${hp} charged hits`);
    const plain = until(scene(column([hp]), [up(0)]));
    ok(plain.bricks[cell(8, 4)] === hp - 1 && plain.rode === 0, `a plain ball takes one hit off a ${hp}-hit brick, none of them charged`);
  }
  const beam = game.step(scene({ [cell(8, 4)]: 1 }, [ball({ x: 40 * 256, y: 500 * 256 })], { queue: [BRK16_LASER], aimX: colX(4) / 256, paddleX: colX(4) / 256 }), tap()(base));
  ok(beam.bricks[cell(8, 4)] === 0 && beam.rode === 0, "the Laser's hits are not charged ones");
}

/* 4. The last launch. */
const three = { [cell(4, 1)]: 1, [cell(4, 4)]: 2, [cell(4, 7)]: 1 };
const falling = ball({ y: padFp - 200 * 256 });
const ready = { settle: STAND, dry: BRK17_WAIT_TICKS };
/** Played on until a ball is held or the ball is back up. */
const caught = (s0: BrkState, input: (s: BrkState) => ArcadeInputEvent | null = () => null) => {
  let s = s0;
  while (!s.hold && s.balls[0]!.vy > 0) s = game.step(s, input(s));
  return s;
};
{
  ok(BRK17_LAST === 3 && BRK17_WAIT_TICKS === 300 && BRK17_HOLD_TICKS === 150, "three bricks, five seconds, a hold of two and a half");
  const held = caught(scene(three, [falling], ready));
  ok(held.hold === BRK17_HOLD_TICKS && brk17Held(held.balls[0]!) && held.charged === 0 && held.shots === 0, "a still catch after the wait keeps the ball on the paddle");
  ok(!caught(scene(three, [falling], { ...ready, dry: BRK17_WAIT_TICKS - 60 })).hold, "not before five seconds are up");
  ok(!caught(scene({ ...three, 0: 1 }, [falling], ready)).hold, "not with four bricks left");
  ok(!caught(scene(three, [falling], { ...ready, settle: 0 }), wobble).hold, "a paddle on the move holds nothing");
  ok(brk17Ready(scene(three, [falling], ready)) && !brk17Ready(held) && !brk17Ready(scene(three, [falling], { dry: 299 })), "the paddle shows it is ready only while it is");

  // The wait counts from the last break, and only with three or fewer left.
  const count = (hits: Record<number, number>) => run(scene(hits, [ball({ y: 300 * 256, vy: 1296 })]), 20).dry;
  ok(count(three) === 20 && count({ ...three, 0: 1 }) === 0, "the wait counts with three bricks left, not with four");
  let s = scene(three, [ball({ x: colX(1), y: (BRK_WALL_Y + 5 * BRK_ROW_PITCH + 10) * 256, vy: -1296 })], { dry: 200 });
  while (s.bricks[cell(4, 1)]! > 0) s = game.step(s, null);
  ok(s.dry === 0, "a brick broken starts it again");

  // The aim.
  const turned = game.step(held, drag(held.paddleX + 60)(held));
  ok(turned.paddleX === held.paddleX && turned.aimX === held.paddleX + 60 && turned.balls[0]!.x === held.balls[0]!.x && turned.hold === BRK17_HOLD_TICKS - 1, "with a ball held the paddle stands and the drag turns the aim");
  const angle = (d: number) => {
    const t = game.step(held, drag(held.paddleX + d)(held));
    const f = game.step(t, tap()(t)).balls[0]!;
    return (Math.atan2(f.vx, -f.vy) * 180) / Math.PI;
  };
  const fan = [-200, -BRK17_AIM_PX, -60, 0, 60, BRK17_AIM_PX, 200].map((d) => angle(d));
  ok(Math.abs(fan[3]!) < 0.5 && Math.abs(fan[5]! - 60) < 1 && Math.abs(fan[1]! + 60) < 1 && Math.abs(fan[6]! - 60) < 1 && fan[4]! > 20 && fan[4]! < 40 && Math.abs(fan[2]! + fan[4]!) < 0.5, `the aim runs evenly to 60 degrees either side (${fan.map((v) => v.toFixed(0)).join(", ")})`);

  // The launch.
  const queued = { ...held, queue: [BRK16_LASER] };
  const shot = game.step(queued, tap()(queued));
  ok(!shot.hold && shot.balls[0]!.vy < 0 && shot.balls[0]!.c === BRK17_PIERCE && shot.shots === 1 && shot.charged === 1 && shot.dry === 0 && shot.queue!.length === 1 && shot.beam === 0, "letting go fires it charged and spends no power");
  ok(game.step(queued, tap(3)(queued)).hold === BRK17_HOLD_TICKS - 1 && game.step(queued, tap(3)(queued)).queue!.length === 1, "a power's key waits for the launch");
  const auto = run(held, BRK17_HOLD_TICKS - 1);
  ok(auto.hold === 1 && auto.shots === 0 && run(auto, 1).shots === 1 && run(auto, 1).balls[0]!.vy < 0, "it fires itself after two and a half seconds");
  ok(shot.paddleX === held.paddleX && game.step(shot, null).paddleX === held.paddleX, "the paddle stays where it stands after the launch");

  // One launch a wait: a miss waits again, a launch that hits a brick earns the next.
  const back = (from: BrkState, dx: number) => {
    let t = game.step(from, drag(from.paddleX + dx)(from));
    t = game.step(t, tap()(t));
    const hp = brk16Removed(t).got;
    while (t.balls[0]!.vy < 0) t = game.step(t, null);
    return { t, hit: brk16Removed(t).got > hp };
  };
  const miss = back(caught(scene({ [cell(4, 1)]: 1 }, [falling], ready)), 0);
  ok(!miss.hit && miss.t.dry! > 0 && miss.t.dry! < BRK17_WAIT_TICKS && !brk17Ready(miss.t), "a miss starts the wait again");
  const good = back(caught(scene({ [cell(4, 4)]: 1, [cell(4, 1)]: 1 }, [falling], ready)), 0);
  ok(good.hit && brk17Ready(good.t), "a launch that hits a brick earns the next still catch another");
  const rest = caught({ ...good.t, balls: [falling], settle: STAND });
  ok(rest.hold === BRK17_HOLD_TICKS && caught({ ...miss.t, balls: [falling], settle: STAND }).hold === 0, "and that catch holds; the one after a miss does not");
  const touch = scene({ [cell(4, 1)]: 1 }, [ball({ x: 210 * 256, y: padFp - 20 * 256, l: 1 })], { settle: STAND });
  ok(caught(touch).balls[0]!.l === 0, "the paddle ends a launch's flight");

  // The other balls play on, and only one is ever held.
  const pair = caught(scene(three, [falling, ball({ x: 180 * 256, y: padFp - 230 * 256 })], ready));
  const later = run(pair, 30);
  ok(brk17Held(later.balls[0]!) && later.balls.filter(brk17Held).length === 1 && later.balls[1]!.y !== pair.balls[1]!.y && later.hold === BRK17_HOLD_TICKS - 30, "the other balls play on and only one is held");
  const end = run({ ...held, tick: BRK_RUN_TICKS - 10 }, 60);
  ok(game.isOver(end) && end.endedTick === BRK_RUN_TICKS && end.shots === 0, "the buzzer ends a round with a ball held");
}

/* 5. The aim line. */
{
  let same = 0;
  let bounced = 0;
  const aims = [-120, -90, -55, -20, 0, 35, 70, 110];
  for (const d of aims) {
    let s = caught(scene(three, [falling], ready));
    s = game.step(s, drag(s.paddleX + d)(s));
    const before = JSON.stringify(s);
    const line = brk17Flight(s);
    let t = game.step(s, tap()(s));
    let match = JSON.stringify(s) === before && line.length > 20 && line[0]!.x === s.balls[0]!.x / 256;
    let turns = 0;
    for (let i = 1; i < line.length; i++) {
      const b = t.balls[0]!;
      match &&= b.x / 256 === line[i]!.x && b.y / 256 === line[i]!.y;
      const n = game.step(t, null);
      if (Math.sign(n.balls[0]!.vx) !== Math.sign(b.vx) || Math.sign(n.balls[0]!.vy) !== Math.sign(b.vy)) turns++;
      t = n;
    }
    if (match) same++;
    if (turns >= 1) bounced++;
  }
  ok(same === aims.length, `the line drawn is the flight the sim plays, and drawing it changes nothing (${same} of ${aims.length})`);
  ok(bounced === aims.length, `it shows the first bounce at every angle (${bounced} of ${aims.length})`);
  ok(brk17Flight(base).length === 0, "no line without a held ball");
}

/* 6. The score. */
{
  const parts = (s: BrkState) => brk17Parts(s).map((p) => p.points).join();
  ok(BRK17_SPEC.parts.reduce((a, p) => a + p.max, 0) === 200 && BRK17_SPEC.parts.map((p) => p.max).join() === "100,60,20,20", "the parts are 100, 60, 20 and 20: 200");
  const wall = (rode: number) => ({ ...base, bricks: base.maxHp.map(() => 0), cleared: true, endedTick: 60 * 60, acted: 1 as const, rode });
  const full = brk17RodeFull(base);
  ok(parts(wall(full)) === "100,60,20,20" && game.score(wall(full)) === 200 && game.score(wall(full + 20)) === 200, "the wall gone by 75 s with half its hits charged is 200");
  ok(parts(wall(0)) === "100,0,20,20" && game.score(wall(0)) === 140, "the same wall by plain returns is 140");
  ok(brk17Parts({ ...wall(0), endedTick: BRK_RUN_TICKS })[3]!.points === 0 && brk17Parts({ ...wall(0), endedTick: 80 * 60 })[3]!.points < 20, "waiting costs speed points");
  ok(game.score(run(base, BRK_RUN_TICKS)) === 0, "an untouched run scores 0");
  // A player who never stands still under the ball, on real walls: never past 140, no charged hits but the launches' own.
  for (const level of LEVELS) {
    const g = breakerGameFor(BRK_REV_LAUNCH, level);
    for (const seed of BREAKER17_DEALS[level].slice(0, FULL ? 12 : 3)) {
      let s = g.init(seed);
      while (!g.isOver(s)) {
        const b = s.balls.filter((k) => k.vy > 0).sort((p, q) => q.y - p.y)[0];
        // Under the ball, never within reach of a side wall (where a drag further out would stand still).
        const x = Math.max(62, Math.min(358, b ? Math.trunc(b.x / 256) : 210)) + (s.tick % 16 < 8 ? 9 : -9);
        s = g.step(s, s.pause > 0 && s.pause < 160 ? ev(s.tick + 1, ARCADE_INPUT_BUTTON, 0) : ev(s.tick + 1, ARCADE_INPUT_DRAG, x));
      }
      ok(s.rode === 0 && g.score(s) <= 140, `${level} seed ${seed}: a paddle never still scores ${g.score(s)}, 140 at most`);
    }
  }
}

/* 7. The replay. */
{
  // A round of a player who catches still and fires at what is left, from the bench's three bricks on is not a round the
  // server can replay, so a whole one is played: a seeded player on a dealt wall until a launch has been fired.
  let found: { seed: number; s: BrkState; events: ArcadeInputEvent[]; checkpoints: ReturnType<typeof brkCheckpoint>[] } | null = null;
  const g = breakerGameFor(BRK_REV_LAUNCH, "easy");
  for (let n = 0; n < 60 && !found; n++) {
    const seed = BREAKER17_DEALS.easy[n]!;
    let s = g.init(seed);
    let rng = n + 1;
    let goal = 210;
    const events: ArcadeInputEvent[] = [];
    const checkpoints: ReturnType<typeof brkCheckpoint>[] = [];
    while (!g.isOver(s)) {
      rng = rngStep(rng);
      const r = rngValue(rng) >>> 8;
      let e: ArcadeInputEvent | null = null;
      if (s.hold! > 0) e = s.hold! > 130 ? ev(s.tick + 1, ARCADE_INPUT_DRAG, Math.max(0, Math.min(420, s.paddleX + ((r % 240) - 120)))) : tap()(s);
      else if (s.pause > 0) e = s.pause < 160 ? tap()(s) : null;
      else {
        const b = s.balls.filter((k) => k.vy > 0).sort((p, q) => q.y - p.y)[0];
        if (b && b.y < padFp - 380 * 256 && b.y > padFp - 420 * 256) {
          // Where it comes down, a little off its middle.
          let x = b.x + Math.trunc(((padFp - b.y) / b.vy) * b.vx);
          const lo = 12 * 256;
          const hi = 408 * 256;
          while (x < lo || x > hi) x = x < lo ? 2 * lo - x : 2 * hi - x;
          goal = Math.max(0, Math.min(420, Math.trunc(x / 256) + (r % 71) - 35));
        }
        if (s.aimX !== goal) e = ev(s.tick + 1, ARCADE_INPUT_DRAG, goal);
        else if (s.queue!.length && r % 60 === 0) e = tap()(s);
      }
      if (e) recordInput(events, e, g.inputRanges);
      s = g.step(s, e);
      if (s.tick % BRK_CHECKPOINT_INTERVAL === 0) checkpoints.push(brkCheckpoint(s));
    }
    if (s.shots! > 0) found = { seed, s, events, checkpoints };
  }
  ok(!!found, "a seeded player on Easy reaches a last launch");
  if (found) {
    const { seed, s, events, checkpoints } = found;
    const raw = (o: object = {}) => encodeBreakerRun({ seed, claimedScore: g.score(s), events, endTick: s.tick, checkpoints, ...o });
    const good = replayBreakerRun(seed, raw(), BRK_REV_LAUNCH, "easy");
    ok(!good.flagged && good.score === g.score(s) && JSON.stringify(good.state) === JSON.stringify(s) && good.state.shots! > 0, `a phone's log with ${s.shots} launches replays to the same state and score (${good.score})`);
    const liar = replayBreakerRun(seed, raw({ claimedScore: 200 }), BRK_REV_LAUNCH, "easy");
    ok(g.score(s) === 200 || (liar.flagged && liar.score === good.score), "a claimed score is flagged and never used");
    const k = checkpoints.findIndex((c) => c.tick > 600);
    ok(replayBreakerRun(seed, raw({ checkpoints: checkpoints.map((c, i) => (i === k ? { ...c, checksum: c.checksum ^ 1 } : c)) }), BRK_REV_LAUNCH, "easy").desyncTick === checkpoints[k]!.tick, "a changed checkpoint is caught at its tick");
    ok(replayBreakerRun(seed, raw(), BRK_REV_CHARGE, "easy").flagged, "the same log is not brkRev 16's run");
    const sum = (o: Partial<BrkState>) => brkCheckpoint({ ...s, ...o }).checksum;
    ok(new Set([sum({}), sum({ rode: s.rode! + 1 }), sum({ dry: s.dry! + 1 }), sum({ hold: s.hold! + 1 }), sum({ shots: s.shots! + 1 }), sum({ aimX: s.aimX + 1 }), sum({ balls: s.balls.map((b) => ({ ...b, l: 1 - (b.l ?? 0) })) })]).size === (s.balls.length ? 7 : 6), "the checkpoint covers the charged hits, the wait, the hold, the launches and the aim");
  }
}

/* 8. The older stamps. */
for (const [key, want] of Object.entries(LEGACY_PLAYS)) {
  const [rev, level] = key.split(" ") as [string, Level];
  const got = legacyPlay(Number(rev), level, (text) => createHash("sha256").update(text).digest("hex").slice(0, 16));
  ok(got === want, `brkRev ${key}: a seeded player's run ends as it did before brkRev 17 (${got}, was ${want})`);
}

if (failures.length) {
  for (const f of failures.slice(0, 30)) console.log(`FAIL ${f}`);
  console.log(`breaker-launch-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`breaker-launch-check: all ${checks} checks passed`);
