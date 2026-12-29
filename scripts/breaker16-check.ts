/**
 * Breaker brkRev 16 (22 Dec 2026, the gameplay record; docs/arcade-standard/breaker.md "brkRev 16"):
 *
 *  1. the deal: every seed of every level's list (breakerDealV16.server.ts) scores exactly 200 through the server replay by
 *     play inside a player's limits (0.25 s to react, 0.15 s between taps, the paddle at 600 px a second); rooms dealt their
 *     level's list on brkRev 16 until brkRev 17 (the pin breakerPreLaunch deals it; four processes side by side);
 *  2. the walls: each level's bricks by their hits, its open lanes, its four powers and its sliding rows;
 *  3. the charge: made only by a settled paddle, reset by moving, through three standard bricks or double on the first
 *     tougher one, each ball its own;
 *  4. the powers: stored oldest first, a tap launches before it spends, the ball cap passes multiballs over, the Laser's
 *     four bricks, the keys, nothing spent when nothing can act;
 *  5. the last ball: a life and the queue go, the clock runs, the launch by itself after 3 s, zero lives end the run;
 *  6. never flat: no ball flies flatter than the paddle's 60 degrees, however long it plays;
 *  7. the score and the replay: 180 / 10 / 10, damage only inside the 90 s, the server's own score, a changed checkpoint
 *     caught, the levels' table is frozen (the registry shows brkRev 17's, breaker-launch-check).
 *
 *   bun scripts/breaker16-check.ts
 */
import { spawn } from "node:child_process";
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, inputAt, recordInput, rngStep, rngValue, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  BRK16_AUTO_TICKS, BRK16_DOUBLE, BRK16_LASER, BRK16_POWERS, BRK16_SETTLE_TICKS, BRK16_TRIPLE, BRK_BALL_R_FP, BRK_BRICK_W, BRK_CHECKPOINT_INTERVAL, BRK_REV_CHARGE, BRK_ROW_PITCH, BRK_RUN_TICKS,
  BRK_V9_COLS, BRK_WALL_Y, breakerGameFor, brk16Bricks, brk16Next, brk16Parts, brk16Removed, brkCheckpoint, brkPaddleY, brkWallXOf, type BrkBall, type BrkState,
} from "../src/lib/arcade/breaker";
import { BREAKER16_LEVELS, type BREAKER17_LEVELS } from "../src/lib/arcade/retroLevels";
import { generateBreaker } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { encodeBreakerRun, replayBreakerRun } from "../src/lib/duel/breaker";
import { BREAKER16_DEALS } from "../src/lib/duel/breakerDealV16.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { breaker16Oracle, ORACLE16_GAP, ORACLE16_REACT, ORACLE16_SLIDE } from "./breaker16-oracle";

const DEAL_SIZE = 120;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/* 1. The deal, one process a level. */
interface Proof {
  seed: number;
  score: number;
  flagged: boolean;
  end: number;
  human: boolean;
}
const one = process.argv.find((a) => a.startsWith("--prove="))?.slice(8) as Level | undefined;
if (one) {
  const out: Proof[] = BREAKER16_DEALS[one].map((seed) => {
    const { events, result: r } = breaker16Oracle(seed, one);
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
    return { seed, score: r.score, flagged: r.flagged, end: r.state.endedTick, human };
  });
  console.log(JSON.stringify(out));
  process.exit(0);
}
const proofs = await Promise.all(
  LEVELS.map(
    (level) =>
      new Promise<Proof[]>((done, fail) => {
        const p = spawn("bun", [import.meta.path, `--prove=${level}`], { stdio: ["ignore", "pipe", "inherit"] });
        let out = "";
        p.stdout.on("data", (b: Buffer) => (out += b.toString()));
        p.on("close", (code) => (code === 0 ? done(JSON.parse(out)) : fail(new Error(`${level}: exit ${code}`))));
      }),
  ),
);
LEVELS.forEach((level, i) => {
  const list = BREAKER16_DEALS[level];
  ok(list.length === DEAL_SIZE && new Set(list).size === list.length, `${level}: ${DEAL_SIZE} distinct deal seeds (${list.length})`);
  for (const p of proofs[i]!) ok(p.score === 200 && !p.flagged && p.human, `${level} deal seed ${p.seed}: the oracle's run scores ${p.score} through the server replay, inside the limits`);
  console.log(`  ${level}: ${list.length} deal seeds, every one 200 through the server replay, the slowest at ${(Math.max(...proofs[i]!.map((p) => p.end)) / 60).toFixed(1)} s`);
  for (let k = 0; k < 4; k++) {
    const d = withDealOptions({ pins: ["breakerPreLaunch"] }, () => generateBreaker(level));
    ok(d.brkRev === 16 && list.includes(d.seed), `${level}: the pin breakerPreLaunch deals one of the level's proved seeds on brkRev 16`);
  }
});
ok(withDealOptions({ pins: ["breakerPreCharge"] }, () => generateBreaker("normal")).brkRev === 15, "the pin breakerPreCharge deals brkRev 15 as before");

/* 2. The walls. */
for (const level of LEVELS) {
  const lv = BREAKER16_LEVELS[level];
  const g = breakerGameFor(BRK_REV_CHARGE, level);
  for (const seed of BREAKER16_DEALS[level]) {
    const s = g.init(seed);
    const at = `${level} seed ${seed}`;
    const n = (hp: number) => s.maxHp.filter((v) => v === hp).length;
    const open = lv.lanes * Math.floor(lv.rows / 2);
    ok(s.bricks.length === 9 * lv.rows && n(2) === lv.reinforced && n(3) === lv.heavy && n(4) === lv.gold && n(0) === open, `${at}: the level's rows, reinforced, heavy, gold and open cells`);
    ok(s.maxHp.every((hp, i) => (hp === 4) === (s.gild![i] === 1)), `${at}: the gold bricks are the ones that take four hits`);
    const powers = s.gold.flatMap((v) => (v ? [v - 1] : [])).sort();
    ok(JSON.stringify(powers) === JSON.stringify([...BRK16_POWERS].sort()) && s.gold.every((v, i) => !v || s.maxHp[i] === 1), `${at}: two Doubles, a Triple and a Laser, each in a standard brick`);
    ok(s.slide!.length === lv.slideRows && new Set(s.slide).size === lv.slideRows && s.slideAt!.every((t) => t === 0) && s.lives === lv.lives, `${at}: the level's sliding rows and lives`);
    ok(JSON.stringify(g.init(seed)) === JSON.stringify(s), `${at}: the same wall every time`);
  }
}
{
  const l = LEVELS.map((k) => BREAKER16_LEVELS[k]);
  const rising = (f: (v: (typeof l)[number]) => number) => l.every((v, i) => i === 0 || f(v) > f(l[i - 1]!));
  ok(l.map((v) => v.rows).join() === "7,9,11,13" && l.map((v) => v.lives).join() === "5,4,3,2" && l.map((v) => v.slideRows).join() === "0,1,2,3", "rows 7 / 9 / 11 / 13, lives 5 / 4 / 3 / 2, sliding rows 0 / 1 / 2 / 3");
  ok(rising((v) => v.speedPct) && rising((v) => -v.paddle) && rising((v) => v.reinforced + v.heavy), "each level a quicker ball, a narrower paddle and more tough bricks");
}

/* 3. The charge. */
const game = breakerGameFor(BRK_REV_CHARGE);
const ev = (t: number, k: number, a: number): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });
const base = game.init(BREAKER16_DEALS.normal[0]!);
const padFp = brkPaddleY(base) * 256;
const ball = (o: Partial<BrkBall>): BrkBall => ({ x: 210 * 256, y: padFp - 40 * 256, vx: 0, vy: 1296, spam: 0, d: 0, c: 0, ...o });
/** A state in play: these bricks (index → hits, everything else open), these balls. */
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
{
  const stop = (s: BrkState) => s.balls[0]!.vy < 0;
  const land = (o: Partial<BrkState>, input: (s: BrkState) => ArcadeInputEvent | null = () => null) => {
    let s = scene({ 0: 1 }, [ball({ y: padFp - 200 * 256 })], o);
    while (!stop(s)) s = game.step(s, input(s));
    return s;
  };
  ok(land({ settle: BRK16_SETTLE_TICKS }).balls[0]!.c === 3 && land({ settle: BRK16_SETTLE_TICKS }).charged === 1, "a settled paddle sends the ball back with three passes");
  ok(land({ settle: 0 }, (s) => ev(s.tick + 1, ARCADE_INPUT_DRAG, 200 + (s.tick % 2) * 20)).balls[0]!.c === 0, "a paddle that keeps moving charges nothing");
  ok(land({ settle: BRK16_SETTLE_TICKS }, (s) => (s.balls[0]!.y > padFp - 60 * 256 && s.paddleX === 210 ? ev(s.tick + 1, ARCADE_INPUT_DRAG, 216) : null)).balls[0]!.c === 0, "moving just before the landing loses the charge");
  ok(land({ settle: BRK16_SETTLE_TICKS }, (s) => ev(s.tick + 1, ARCADE_INPUT_DRAG, 210 + (s.tick % 2))).balls[0]!.c === 3, "a resting finger's drift keeps it");
  ok(run(scene({ 0: 1 }, [ball({ y: padFp - 200 * 256, c: 2 })], { settle: 0 }), 60, (s) => ev(s.tick + 1, ARCADE_INPUT_DRAG, 200 + (s.tick % 2) * 20)).balls[0]!.c === 0, "an unsettled landing takes back an unspent charge");
}
{
  const up = (c: number) => ball({ x: colX(4), y: (BRK_WALL_Y + 9 * BRK_ROW_PITCH + 60) * 256, vy: -1296, c });
  const column = (hp: number[]) => Object.fromEntries(hp.map((v, i) => [cell(8 - i, 4), v]));
  const until = (s0: BrkState) => {
    let s = s0;
    while (s.balls[0]!.vy < 0) s = game.step(s, null);
    return s;
  };
  const five = until(scene(column([1, 1, 1, 1, 1]), [up(3)]));
  ok(brk16Removed(five).got === 4 && five.bricks[cell(4, 4)] === 1 && five.balls[0]!.c === 0, "a charged ball passes through three standard bricks and bounces off the fourth");
  const plain = until(scene(column([1, 1, 1]), [up(0)]));
  ok(brk16Removed(plain).got === 1, "a plain ball takes one brick and bounces");
  for (const hp of [2, 3, 4]) {
    const s = until(scene(column([1, hp, 1]), [up(3)]));
    ok(s.bricks[cell(8, 4)] === 0 && s.bricks[cell(7, 4)] === hp - 2 && s.bricks[cell(6, 4)] === 1 && s.balls[0]!.c === 0, `a charged ball through one brick does two to a ${hp}-hit brick and is spent`);
    ok(until(scene(column([hp]), [up(0)])).bricks[cell(8, 4)] === hp - 1, `a plain ball does one to a ${hp}-hit brick`);
  }
  // A brick hit once before keeps its kind: a cracked reinforced brick still stops the ball.
  const cracked = scene(column([2, 1]), [up(3)]);
  cracked.bricks[cell(8, 4)] = 1;
  ok(until(cracked).bricks[cell(7, 4)] === 1, "a cracked reinforced brick still stops a charged ball");
  const two = run(scene({ 0: 1 }, [ball({ x: 200 * 256, c: 2, vy: -600 }), ball({ x: 210 * 256 })], { settle: BRK16_SETTLE_TICKS }), 12);
  ok(two.balls[0]!.c === 2 && two.balls[1]!.c === 3, "each ball carries its own charge");
}

/* 4. The powers. */
{
  const tap = (a = 0) => (s: BrkState) => ev(s.tick + 1, ARCADE_INPUT_BUTTON, a);
  const s1 = game.step(base, tap()(base));
  ok(s1.pause === 0 && s1.balls[0]!.vy < 0 && s1.balls[0]!.vx === 0, "a tap launches the waiting ball straight up");
  const waiting = { ...base, queue: [BRK16_LASER] };
  const s2 = game.step(waiting, tap()(waiting));
  ok(s2.pause === 0 && s2.queue!.length === 1, "with a ball waiting a tap launches it and spends nothing");
  ok(game.step(waiting, tap(3)(waiting)).pause > 0, "a power's key does not launch");
  const flying = (n: number, queue: number[]) => scene({ [cell(0, 0)]: 1 }, Array.from({ length: n }, (_, i) => ball({ x: (120 + 60 * i) * 256, y: 400 * 256, vx: 500 })), { queue });
  const use = (s: BrkState, a = 0) => game.step(s, tap(a)(s));
  ok(use(flying(1, [BRK16_DOUBLE, BRK16_LASER])).balls.length === 2 && use(flying(1, [BRK16_DOUBLE, BRK16_LASER])).queue!.join() === String(BRK16_LASER), "a tap uses the oldest: a Double Ball adds one ball");
  ok(use(flying(2, [BRK16_DOUBLE])).balls.length === 3 && use(flying(1, [BRK16_TRIPLE])).balls.length === 3 && use(flying(2, [BRK16_TRIPLE])).balls.length === 3, "a Double makes three of two, a Triple three of one or two");
  const capped = flying(3, [BRK16_DOUBLE, BRK16_TRIPLE, BRK16_LASER, BRK16_DOUBLE]);
  ok(brk16Next(capped) === 2 && use(capped).queue!.join() === [BRK16_DOUBLE, BRK16_TRIPLE, BRK16_DOUBLE].join() && use(capped).beam > 0, "at three balls the multiballs keep their place and the Laser is used");
  const none = flying(3, [BRK16_DOUBLE, BRK16_TRIPLE]);
  ok(use(none).queue!.length === 2 && use(none).balls.length === 3 && brk16Next(none) === -1, "with nothing able to act a tap spends nothing");
  ok(use(flying(1, [BRK16_DOUBLE, BRK16_LASER]), 3).queue!.join() === String(BRK16_DOUBLE) && use(flying(1, [BRK16_LASER, BRK16_TRIPLE]), 2).balls.length === 3 && use(flying(1, [BRK16_LASER]), 1).queue!.length === 1, "the keys use a Double, a Triple or the Laser by kind");
  ok(use(flying(1, [BRK16_DOUBLE])).balls.every((b) => (b.c ?? 0) === 0) && new Set(use(flying(1, [BRK16_TRIPLE])).balls.map((b) => `${b.vx},${b.vy}`)).size === 3, "the new balls are uncharged and part ways");
  const col = [8, 7, 6, 5, 4, 3].map((r) => cell(r, 4));
  const beam = scene(Object.fromEntries(col.map((i, k) => [i, k === 0 ? 4 : k === 1 ? 2 : 1])), [ball({ x: 40 * 256, y: 500 * 256 })], { queue: [BRK16_LASER], aimX: colX(4) / 256, paddleX: colX(4) / 256 });
  ok(use(beam).bricks[col[0]!] === 3 && use(beam).bricks[col[1]!] === 1 && use(beam).bricks[col[2]!] === 0 && use(beam).bricks[col[3]!] === 0 && use(beam).bricks[col[4]!] === 1, "the Laser takes one hit off the first four bricks above the paddle, gold included");
  // Caught, stored in the order they fell.
  const fall = scene({ 0: 1 }, [ball({ y: 300 * 256, vy: -900 })], { capsules: [{ x: 210 * 256, y: padFp - 30 * 256, kind: BRK16_LASER }, { x: 215 * 256, y: padFp - 60 * 256, kind: BRK16_DOUBLE }], queue: [BRK16_TRIPLE] });
  ok(run(fall, 40).queue!.join() === [BRK16_TRIPLE, BRK16_LASER, BRK16_DOUBLE].join() && run(fall, 40).powerUps === 2, "caught powers are stored oldest first and used by none but a tap");
}

/* 5. The last ball. */
{
  const lost = scene({ 0: 1 }, [ball({ x: 60 * 256, y: padFp + 40 * 256, vy: 1500 })], { queue: [BRK16_LASER, BRK16_DOUBLE], tick: 1000 });
  let s = lost;
  while (s.losses === 0) s = game.step(s, null);
  ok(s.lives === 3 && s.queue!.length === 0 && s.pause === BRK16_AUTO_TICKS && s.balls.length === 1, "the last ball lost: one life, every stored power, a ball waiting on the paddle");
  const moved = game.step(s, ev(s.tick + 1, ARCADE_INPUT_DRAG, 300));
  ok(moved.balls[0]!.x === 300 * 256 && moved.tick === s.tick + 1, "the paddle moves at once and the clock runs on");
  ok(run(s, BRK16_AUTO_TICKS - 1).balls[0]!.vy === 0 && run(s, BRK16_AUTO_TICKS).balls[0]!.vy < 0, "it launches by itself after 3 s");
  const pair = scene({ 0: 1 }, [ball({ x: 60 * 256, y: padFp + 40 * 256, vy: 1500 }), ball({ y: 400 * 256, vy: -900 })], { queue: [BRK16_LASER] });
  ok(run(pair, 20).losses === 0 && run(pair, 20).queue!.length === 1 && run(pair, 20).balls.length === 1, "losing one of two balls costs nothing");
  const last = run({ ...lost, lives: 1 }, 40);
  ok(game.isOver(last) && last.out === 1 && !last.cleared, "zero lives end the run");
}

/* 6. Never flat, and every ball stays in the court. */
for (const level of LEVELS) {
  const g = breakerGameFor(BRK_REV_CHARGE, level);
  let flat = 0;
  let inside = true;
  for (let n = 0; n < 6; n++) {
    let s = g.init(BREAKER16_DEALS[level][n]!);
    let rng = n + 1;
    while (!g.isOver(s)) {
      const b = s.balls.filter((k) => k.vy > 0).sort((p, q) => q.y - p.y)[0];
      rng = rngStep(rng);
      const near = b && b.y > padFp - 160 * 256;
      s = g.step(s, s.pause > 0 && s.pause < 160 ? ev(s.tick + 1, ARCADE_INPUT_BUTTON, 0) : near ? ev(s.tick + 1, ARCADE_INPUT_DRAG, Math.max(0, Math.min(420, Math.trunc(b.x / 256) + ((rngValue(rng) >>> 8) % 60) - 30))) : (rngValue(rng) >>> 8) % 40 === 0 ? ev(s.tick + 1, ARCADE_INPUT_BUTTON, 0) : null);
      for (const k of s.balls) {
        if (s.pause === 0 && k.vy !== 0 && Math.abs(k.vx) * 1000 > Math.abs(k.vy) * 1760) flat++;
        if (k.x < 0 || k.x > 420 * 256 || k.y - BRK_BALL_R_FP < 0) inside = false;
      }
      if (s.balls.length > 3) inside = false;
    }
  }
  ok(flat === 0, `${level}: no ball ever flies flatter than 60 degrees from straight up (${flat} ticks)`);
  ok(inside, `${level}: every ball stays in the court, never more than three`);
}

/* 7. The score and the replay. */
{
  ok(game.score(run(base, BRK_RUN_TICKS)) === 0, "an untouched run scores 0");
  const parts = (s: BrkState) => brk16Parts(s).map((p) => p.points).join();
  const cleared = scene({ 0: 1 }, [ball({})], { cleared: true, endedTick: 60 * 60 });
  cleared.bricks[0] = 0;
  ok(parts(cleared) === "180,10,10" && game.score(cleared) === 200 && brk16Bricks(cleared).dealt === 1, "the wall gone by 75 s scores 180, 10 and 10");
  ok(brk16Parts({ ...cleared, endedTick: BRK_RUN_TICKS })[2]!.points === 0, "a clear at the buzzer earns no speed");
  const late = run(scene({ [cell(8, 4)]: 1 }, [ball({ x: colX(4), y: (BRK_WALL_Y + 9 * BRK_ROW_PITCH + 40) * 256, vy: -1296 })], { tick: BRK_RUN_TICKS - 2 }), 60);
  ok(late.endedTick === BRK_RUN_TICKS && brk16Removed(late).got === 0, "a brick not reached by the buzzer pays nothing");

  let s = game.init(BREAKER16_DEALS.normal[3]!);
  const seed = BREAKER16_DEALS.normal[3]!;
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof brkCheckpoint>[] = [];
  let rng = 77;
  while (!game.isOver(s)) {
    rng = rngStep(rng);
    const r = rngValue(rng) >>> 8;
    const b = s.balls.filter((k) => k.vy > 0).sort((p, q) => q.y - p.y)[0];
    if (r % 90 === 0) recordInput(events, ev(s.tick + 1, ARCADE_INPUT_BUTTON, (r >> 8) % 4), game.inputRanges);
    else if (b && b.y > padFp - 200 * 256 && r % 3 === 0) recordInput(events, ev(s.tick + 1, ARCADE_INPUT_DRAG, Math.trunc(b.x / 256)), game.inputRanges);
    s = game.step(s, inputAt(events, s.tick + 1));
    if (s.tick % BRK_CHECKPOINT_INTERVAL === 0) checkpoints.push(brkCheckpoint(s));
  }
  const raw = (o: object = {}) => encodeBreakerRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints, ...o });
  const good = replayBreakerRun(seed, raw(), 16, "normal");
  ok(!good.flagged && good.score === game.score(s) && JSON.stringify(good.state) === JSON.stringify(s) && good.score > 0, "a phone's log replays to the same state and score");
  const liar = replayBreakerRun(seed, raw({ claimedScore: 200 }), 16, "normal");
  ok(liar.flagged && liar.score === good.score, "a claimed score is flagged and never used");
  const k = checkpoints.findIndex((c) => c.tick > 600);
  ok(replayBreakerRun(seed, raw({ checkpoints: checkpoints.map((c, i) => (i === k ? { ...c, checksum: c.checksum ^ 1 } : c)) }), 16, "normal").desyncTick === checkpoints[k]!.tick, "a changed checkpoint is caught at its tick");
  // The stored powers and the charge are part of the checksum.
  const sum = (o: Partial<BrkState>) => brkCheckpoint({ ...s, ...o }).checksum;
  ok(new Set([sum({}), sum({ queue: [0, 2, 0, 1] }), sum({ settle: 7, settleX: 3 }), sum({ balls: s.balls.map((b) => ({ ...b, c: (b.c ?? 0) + 1 })) })]).size === 4, "the checkpoint covers the powers, the settle and the charge");
  for (const level of ["easy", "hard", "expert"] as const) {
    // brkRev 17's table (the registry's now) is this one with its own charge.
    const { settle, ridePct, ...walls } = GAME_LEVELS["breaker"]!.levels[level]!.settings as unknown as (typeof BREAKER17_LEVELS)[Level];
    ok(JSON.stringify(walls) === JSON.stringify(BREAKER16_LEVELS[level]) && !!settle && !!ridePct, `${level}: the registry's settings are the sim's, the charge aside`);
  }
}

if (failures.length) {
  for (const f of failures.slice(0, 30)) console.log(`FAIL ${f}`);
  console.log(`breaker16-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`breaker16-check: all ${checks} checks passed`);
