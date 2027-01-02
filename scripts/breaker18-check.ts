/**
 * Breaker brkRev 18 (2 Jan 2027, the difficulty pass; docs/arcade-standard/breaker.md "brkRev 18"):
 *
 *  1. the deal: seeds of every level's list (breakerDealV18.server.ts) score exactly 200 through the server replay by play
 *     inside a player's limits (0.25 s to react, 0.15 s between taps, the paddle and the aim at 600 px a second); rooms deal
 *     their level's list on brkRev 18, the pin arcadePreDifficulty brkRev 17 as before. Three seeds a level here, all with
 *     `--full` (scripts/breaker18-deal.ts proved every one before it was listed);
 *  2. the levels step up: nothing gets easier from Easy to Expert;
 *  3. the last launch: each level's own count of bricks and its own wait, and not a tick or a brick sooner;
 *  4. the score: 90 / 60 / 25 / 25, the whole wall by plain returns 140 at most, no gain in waiting;
 *  5. the replay: a round on brkRev 18 is not one on brkRev 17;
 *  6. brkRev 17 plays as it did: its three bricks, its five seconds and its parts.
 *
 *   bun scripts/breaker18-check.ts [--full]
 */
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  BRK17_HOLD_TICKS, BRK18_SPEC, BRK_REV_DRILL, BRK_REV_LAUNCH, BRK_RUN_TICKS, BRK_V9_COLS, breakerGameFor, brk17Ready, brk17RodeFull, brk18Parts, brkLastOf, brkPaddleY, brkWaitOf, type BrkBall, type BrkState,
} from "../src/lib/arcade/breaker";
import { BREAKER17_LEVELS, BREAKER18_LEVELS } from "../src/lib/arcade/retroLevels";
import { generateBreaker } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { replayBreakerRun } from "../src/lib/duel/breaker";
import { BREAKER17_DEALS } from "../src/lib/duel/breakerDealV17.server";
import { BREAKER18_DEALS } from "../src/lib/duel/breakerDealV18.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { ORACLE16_GAP, ORACLE16_REACT, ORACLE16_SLIDE } from "./breaker16-oracle";
import { BRK18_DEAL_SIZE } from "./breaker18-deal";
import { breaker18Oracle } from "./breaker18-oracle";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/* 1. The deal. */
for (const level of LEVELS) {
  const list = BREAKER18_DEALS[level];
  ok(list.length === BRK18_DEAL_SIZE && new Set(list).size === list.length, `${level}: ${BRK18_DEAL_SIZE} distinct deal seeds (${list.length})`);
  let slowest = 0;
  const some = FULL ? list : [0, 29, 59].map((i) => list[i]!);
  for (const seed of some) {
    const { events, raw, result: r } = breaker18Oracle(seed, level);
    let human = events[0]!.t >= ORACLE16_REACT;
    let tap = -99;
    let x = 210;
    let at = 0;
    for (const e of events) {
      if (e.k === ARCADE_INPUT_BUTTON) {
        human &&= e.t - tap >= ORACLE16_GAP;
        tap = e.t;
      } else {
        // After a tap the finger goes from the aim back to the paddle: the same 600 px a second, over the ticks it had.
        human &&= Math.abs(e.a - x) <= ORACLE16_SLIDE * (tap > at ? e.t - at : 1);
        x = e.a;
        at = e.t;
      }
    }
    ok(r.score === 200 && !r.flagged && human, `${level} deal seed ${seed}: the oracle's run scores ${r.score} through the server replay, inside the limits`);
    ok(replayBreakerRun(seed, raw, BRK_REV_LAUNCH, level).flagged, `${level} deal seed ${seed}: the same log is not brkRev 17's run`);
    slowest = Math.max(slowest, r.state.endedTick);
  }
  console.log(`  ${level}: ${some.length} of ${list.length} deal seeds at 200 through the server replay, the slowest at ${(slowest / 60).toFixed(1)} s`);
  for (let k = 0; k < 4; k++) {
    const d = generateBreaker(level);
    ok(d.brkRev === BRK_REV_DRILL && list.includes(d.seed), `${level}: rooms deal one of the level's proved seeds on brkRev 18`);
    const was = withDealOptions({ pins: ["arcadePreDifficulty"] }, () => generateBreaker(level));
    ok(was.brkRev === BRK_REV_LAUNCH && BREAKER17_DEALS[level].includes(was.seed), `${level}: the pin arcadePreDifficulty deals brkRev 17 from its own list`);
  }
}
for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(GAME_LEVELS["breaker"]!.levels[level]!.settings) === JSON.stringify(BREAKER18_LEVELS[level]), `${level}: the registry's settings are the sim's`);

/* 2. The levels. */
{
  const t = LEVELS.map((l) => BREAKER18_LEVELS[l]);
  const up = (f: (lv: (typeof t)[number]) => number, name: string) => ok(t.every((lv, i) => i === 0 || f(lv) >= f(t[i - 1]!)), `${name} never eases as the level rises (${t.map(f).join(", ")})`);
  up((lv) => lv.rows, "the wall's rows");
  up((lv) => lv.reinforced + lv.heavy, "the tougher bricks");
  up((lv) => lv.speedPct, "the ball's pace");
  up((lv) => -lv.paddle, "the paddle's width, narrower,");
  up((lv) => -lv.lives, "the lives, fewer,");
  up((lv) => lv.slideRows, "the sliding rows");
  const hits = LEVELS.map((l) => brk17RodeFull(breakerGameFor(BRK_REV_DRILL, l).init(BREAKER18_DEALS[l][0]!)));
  ok(hits.every((v, i) => i < 2 || v > hits[i - 1]!), `from Normal up each level asks for more charged hits (${hits.join(", ")})`);
}

/* 3. The last launch. */
const cell = (row: number, col: number) => row * BRK_V9_COLS + col;
function scene(rev: number, level: Level, left: number, o: Partial<BrkState>): BrkState {
  const base = breakerGameFor(rev, level).init(1);
  const n = base.maxHp.length;
  const maxHp = new Array<number>(n).fill(0);
  for (let i = 0; i < left; i++) maxHp[cell(Math.trunc(i / BRK_V9_COLS), i % BRK_V9_COLS)] = 1;
  const ball: BrkBall = { x: 210 * 256, y: (brkPaddleY(base) - 200) * 256, vx: 0, vy: 1296, spam: 0, d: 0, c: 0, l: 0 };
  return { ...base, acted: 1, slide: [], slideAt: [], gold: new Array(n).fill(0), gild: new Array(n).fill(0), maxHp, bricks: maxHp.slice(), balls: [ball], pause: 0, settle: 60, ...o };
}
function holds(rev: number, level: Level, left: number, dry: number): boolean {
  const g = breakerGameFor(rev, level);
  let s = scene(rev, level, left, { dry });
  while (!s.hold && s.balls[0]!.vy > 0) s = g.step(s, null);
  return s.hold === BRK17_HOLD_TICKS;
}
for (const level of LEVELS) {
  const { last, wait } = BREAKER18_LEVELS[level];
  const s = scene(BRK_REV_DRILL, level, last, { dry: wait });
  ok(brkLastOf(s) === last && brkWaitOf(s) === wait && brk17Ready(s) && !brk17Ready({ ...s, dry: wait - 1 }), `${level}: ready after ${wait} ticks without a break, not ${wait - 1}`);
  ok(holds(BRK_REV_DRILL, level, last, wait), `${level}: with ${last} bricks left a still catch holds the ball`);
  ok(!holds(BRK_REV_DRILL, level, last + 1, 0), `${level}: with ${last + 1} left it does not`);
}

/* 4. The score. */
{
  const game = breakerGameFor(BRK_REV_DRILL);
  const base = game.init(BREAKER18_DEALS.normal[0]!);
  const parts = (s: BrkState) => brk18Parts(s).map((p) => p.points).join();
  ok(BRK18_SPEC.parts.map((p) => p.max).join() === "90,60,25,25" && BRK18_SPEC.parts.reduce((a, p) => a + p.max, 0) === 200, "the parts are 90, 60, 25 and 25: 200");
  const wall = (rode: number, endedTick = 70 * 60) => ({ ...base, bricks: base.maxHp.map(() => 0), cleared: true, endedTick, acted: 1 as const, rode });
  const full = brk17RodeFull(base);
  ok(parts(wall(full)) === "90,60,25,25" && game.score(wall(full)) === 200 && game.score(wall(full + 20)) === 200, "the wall gone by 75 s with the level's charged hits is 200");
  ok(parts(wall(0)) === "90,0,25,25" && game.score(wall(0)) === 140, "the same wall by plain returns is 140");
  ok(brk18Parts(wall(0, BRK_RUN_TICKS))[3]!.points === 0 && brk18Parts(wall(0, 75 * 60))[3]!.points === 25 && brk18Parts(wall(0, 80 * 60))[3]!.points < 25, "waiting past 75 s costs speed points");
  let s = base;
  while (!game.isOver(s)) s = game.step(s, null);
  ok(game.score(s) === 0, "an untouched run scores 0");
  for (const level of LEVELS) {
    const g = breakerGameFor(BRK_REV_DRILL, level);
    for (const seed of BREAKER18_DEALS[level].slice(0, FULL ? 12 : 3)) {
      let r = g.init(seed);
      while (!g.isOver(r)) {
        const b = r.balls.filter((k) => k.vy > 0).sort((p, q) => q.y - p.y)[0];
        const x = Math.max(62, Math.min(358, b ? Math.trunc(b.x / 256) : 210)) + (r.tick % 16 < 8 ? 9 : -9);
        const e = (k: number, a: number): ArcadeInputEvent => ({ t: r.tick + 1, k, a, b: 0, c: 0, d: 0 });
        r = g.step(r, r.pause > 0 && r.pause < 160 ? e(ARCADE_INPUT_BUTTON, 0) : e(ARCADE_INPUT_DRAG, x));
      }
      ok(r.rode === 0 && g.score(r) <= 145, `${level} seed ${seed}: a paddle never still scores ${g.score(r)}, 145 at most`);
    }
  }
}

/* 6. brkRev 17 as it was. */
for (const level of LEVELS) {
  const was = breakerGameFor(BRK_REV_LAUNCH, level).init(BREAKER17_DEALS[level][0]!);
  ok(was.fin === 1 && JSON.stringify(was.lv16) === JSON.stringify(BREAKER17_LEVELS[level]) && brkLastOf(was) === 3 && brkWaitOf(was) === 300, `${level}: brkRev 17 keeps its table, its three bricks and its five seconds`);
  ok(holds(BRK_REV_LAUNCH, level, 3, 300) && !holds(BRK_REV_LAUNCH, level, 4, 300) && !brk17Ready(scene(BRK_REV_LAUNCH, level, 3, { dry: 299 })), `${level}: and its last launch`);
}

if (failures.length) {
  for (const f of failures.slice(0, 30)) console.log(`FAIL ${f}`);
  console.log(`breaker18-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`breaker18-check: all ${checks} checks passed`);
