/**
 * Cue Ball poolRev 9 (23 Dec 2026, Joe's one cue action: aim, pull back, push through, from behind the white or above;
 * docs/gameplay/games/pool.md, docs/arcade-standard/pool.md). Proves:
 *
 *  1. the table is poolRev 8's: every bank layout at every level, both sets, plays its proved shots tick for tick the same
 *     on both stamps, and wild shots do too;
 *  2. every dealt layout reaches exactly 200 through the server's replay at a hand's pace (WAIT ticks to aim, pull and push
 *     after the balls stop), inside the 90 s;
 *  3. the aim: 0.03° a px on a slow drag, 0.30° on a fast one, right turns right, no drift, up and down never aim behind;
 *     from above the cue turns with the finger, as finely when slow;
 *  4. the cue: the pull's length is the power however fast the push; it strikes the moment the tip is home; let go, a slow
 *     return or a second finger never shoots; a push let go on the move carries through; the same px in both views;
 *  5. the camera: behind the white to start, up on the strike and back behind after, always; the button and the pinch;
 *     from above only where the 3D view is not up;
 *  6. the picture from behind: the white low in the middle, its place on the screen goes back to its place on the table,
 *     and from above the whole table is on the screen;
 *  7. the balls turn as they roll, without slipping once the spin has gone, and the state is never written to;
 *  8. rooms deal poolRev 10 (since 2 Jan 2027: poolRev 9 on its own points) from poolRev 8's bank with its words; under `poolPreCue`, poolRev 8 with its own.
 *
 *   bun scripts/pool-v9-check.ts
 */
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { recordInput } from "../src/lib/arcade/engine";
import {
  poolBallRUnits, poolCheckpoint, poolGameFor, poolRevOf, poolSetFor, poolStdParts, POOL_AIM, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_CUE,
  POOL_REV, POOL_REV_AGREED, POOL_REV_CUE, POOL_ROLL, type PoolState,
} from "../src/lib/arcade/pool";
import { POOL9_TRIAL as T, PoolAimDrag, PoolCamera, PoolCueHand } from "../src/lib/arcade/poolCue";
import { PoolTurns } from "../src/lib/arcade/poolTurn";
import { SPORTS_CHECKPOINT_INTERVAL } from "../src/lib/arcade/sportsKit";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { encodePoolRun, replayPoolRun } from "../src/lib/duel/pool";
import { POOL_BANK_V8 } from "../src/lib/duel/poolBankV8.server";
import { POOL9_VIEW, pool3dCueCamera } from "../src/lib/three/games/pool3dLayout";
import { pool3dBallR, pool3dPoint } from "../src/lib/three/games/pool3dLayout";
import { project } from "../src/lib/three/projection";
import { lvOf, playV8, POOL_V8_LEVELS, POOL_WITNESS_V8, type PoolLevelName } from "./pool-bank-v8";

const failures: string[] = [];
let passes = 0;
const ok = (cond: boolean, label: string): void => void (cond ? passes++ : failures.push(label));
const near = (a: number, b: number, by: number) => Math.abs(a - b) <= by;
const DEG = 180 / Math.PI;

/** Looking, aiming, pulling and pushing: 2.5 s a shot after the balls stop. */
const WAIT = 150;
type Shot = { a: number; b: number; c: number; d: number };
const witness = JSON.parse(readFileSync(POOL_WITNESS_V8, "utf8")) as Record<string, number[][]>;
const shotsOf = (level: PoolLevelName, seed: number): Shot[] => (witness[`${level}:${seed}`] ?? []).map(([a, b, c, d]) => ({ a: a!, b: b!, c: c!, d: d! }));

/** The state without its stamp: poolRev 9 must match poolRev 8 in everything else. */
const bare = (s: PoolState) => JSON.stringify({ ...s, rev: 0 });

/** The same shots on poolRev 9 and poolRev 8, compared every tick; the encoded poolRev 9 run. */
function both(seed: number, shots: readonly Shot[], level: PoolLevelName, set: number | undefined, wait: number) {
  const nine = poolGameFor(9, set, lvOf(level));
  const eight = poolGameFor(8, set, lvOf(level));
  let s = nine.init(seed);
  let o = eight.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  let next = 0, still = 0, same = bare(s) === bare(o);
  while (!nine.isOver(s)) {
    still = s.phase === POOL_AIM ? still + 1 : 0;
    let input: ArcadeInputEvent | null = null;
    if (s.phase === POOL_AIM && next < shots.length && still > wait) {
      recordInput(events, { t: s.tick + 1, k: 1, ...shots[next++]! }, nine.inputRanges);
      input = events[events.length - 1]!;
      still = 0;
    }
    s = nine.step(s, input);
    o = eight.step(o, input);
    if (same && (s.tick % 7 === 0 || input || nine.isOver(s)) && bare(s) !== bare(o)) same = false;
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(poolCheckpoint(s));
  }
  same &&= nine.score(s) === eight.score(o) && JSON.stringify(poolStdParts(s)) === JSON.stringify(poolStdParts(o));
  return { state: s, same, score: nine.score(s), raw: encodePoolRun({ seed, claimedScore: nine.score(s), events, endTick: s.tick, checkpoints }) };
}

/* 1 and 2. The same table; every layout at 200. */
const said: string[] = [];
{
  let slow = 0;
  for (const level of POOL_V8_LEVELS) {
    let full = 0, same = 0, total = 0;
    for (const seed of POOL_BANK_V8[level]) {
      total++;
      const dealt = poolSetFor(seed, 9);
      const run = both(seed, shotsOf(level, seed), level, dealt, WAIT);
      const other = both(seed, shotsOf(level, seed), level, 1 - dealt, WAIT);
      if (run.same && other.same) same++;
      const res = replayPoolRun(seed, run.raw, 9, lvOf(level) ?? undefined);
      if (res.score === 200 && !res.flagged && res.state.rev === 9 && res.fouls === 0 && other.score === 200 && (poolStdParts(res.state) ?? []).every((p) => p.points === p.max)) full++;
      else console.log(`    ${level} layout ${seed}: ${res.score}`);
      slow = Math.max(slow, res.state.tick, other.state.tick);
    }
    ok(total === 60 && full === total, `${level}: every dealt layout scores exactly 200 through the server replay (${full} of ${total})`);
    ok(same === total, `${level}: every layout plays tick for tick as on poolRev 8 (${same} of ${total})`);
    said.push(`${level} ${full} of ${total}`);
  }
  ok(slow < 5400, `the slowest proof ends in ${(slow / 60).toFixed(1)} s of 90`);
  said.push(`slowest ${(slow / 60).toFixed(1)} s of 90 at ${WAIT / 60} s a shot`);
  // Wild shots: any direction, power and tip.
  let x = 77;
  const rnd = (n: number) => (x = (x * 1103515245 + 12345) % 2147483648) % n;
  let wild = 0;
  for (let i = 0; i < 24; i++) {
    const level = POOL_V8_LEVELS[i % 4]!;
    const shots = Array.from({ length: 12 }, () => {
      const a = (rnd(62832) / 10000) - Math.PI;
      return { a: Math.round(Math.cos(a) * 4096), b: Math.round(Math.sin(a) * 4096), c: 40 + rnd(960), d: [0, 5075, 7550][rnd(3)]! };
    });
    if (both(POOL_BANK_V8[level][rnd(60)]!, shots, level, i % 2, 20).same) wild++;
  }
  ok(wild === 24, `wild shots play the same on both stamps (${wild} of 24)`);
  ok(playV8(POOL_BANK_V8.normal[0]!, shotsOf("normal", POOL_BANK_V8.normal[0]!), "normal").score === 200, "poolRev 8 still scores its own witness 200");
}

/* 3. The aim. */
{
  const run = (pxPerS: number, ms: number, dir = 1) => {
    const drag = new PoolAimDrag(0);
    let turned = 0;
    const step = 8;
    for (let t = step; t <= ms; t += step) turned += drag.behind((dir * pxPerS * step) / 1000, t);
    return (turned * DEG) / ((dir * pxPerS * ms) / 1000);
  };
  ok(near(run(30, 800), 0.03, 1e-6), "a slow drag turns the shot 0.03° a pixel");
  ok(near(run(600, 800), 0.3, 1e-6), "a fast drag turns it 0.30° a pixel");
  const mid = run(220, 800);
  ok(mid > 0.1 && mid < 0.24, `between them it blends (${mid.toFixed(3)}° a pixel at 220 px/s)`);
  ok(run(100, 800, -1) > 0 && new PoolAimDrag(0).behind(5, 16) > 0, "right turns the shot right, left left");
  ok(new PoolAimDrag(0).behind(0, 16) === 0, "a still finger turns nothing: no drift");
  const slow = new PoolAimDrag(0);
  let turn = 0;
  for (let i = 1; i <= 50; i++) turn += slow.above(0.3 / 150, 150, i * 16);
  ok(near((turn * DEG) / 15, 0.03, 0.004), `from above a slow drag is as fine (${((turn * DEG) / 15).toFixed(3)}° a pixel)`);
  const fast = new PoolAimDrag(0);
  turn = 0;
  for (let i = 1; i <= 20; i++) turn += fast.above(0.12, 90, i * 16);
  ok(turn > 2.0 && turn <= 2.4 + 1e-9, `from above a quick drag turns the cue with the finger (${turn.toFixed(2)} of 2.40 rad)`);
}

/* 4. The cue. */
{
  /** Pull `far` px over 300 ms, hold, push home over `ms`; the power struck, or null. */
  const stroke = (far: number, ms: number, room = Infinity, hold = 100) => {
    const h = new PoolCueHand(40, 0, room);
    for (let i = 1; i <= 20; i++) h.move(40 + (far * i) / 20, i * 15);
    let t = 300 + hold;
    h.tick(t);
    const n = Math.max(2, Math.round(ms / 8));
    for (let i = 1; i <= n; i++) {
      const p = h.move(40 + far * (1 - i / n), (t += ms / n));
      if (p !== null) return p;
    }
    return null;
  };
  const same = [40, 80, 160, 260].map((ms) => stroke(54, ms));
  ok(same.every((p) => p !== null && near(p, 0.6, 1e-9)), `a 54 px pull is 60 % however fast the push (${same.join(", ")})`);
  ok(near(stroke(90, 80) ?? 0, 1, 1e-9) && near(stroke(140, 80) ?? 0, 1, 1e-9), "90 px is full power, and further back is still full");
  ok(near(stroke(60, 80, 60) ?? 0, 1, 1e-9) && near(stroke(48, 80, 10) ?? 0, 1, 1e-9), "nearer the screen's edge full power takes less pull, never under 48 px");
  ok(stroke(2, 40) === null, "a twitch is no shot");
  const early = new PoolCueHand(0, 0);
  for (let i = 1; i <= 10; i++) early.move(i * 5, i * 16);
  ok(early.move(3, 176) === null && early.move(0, 184) !== null, "it strikes the moment the tip is home, not before");
  ok(early.done && early.move(0, 200) === null && early.tick(210) === null, "one push, one shot");
  // Eased forward and held: the new, softer power.
  const eased = new PoolCueHand(0, 0);
  for (let i = 1; i <= 10; i++) eased.move(i * 8, i * 16);
  for (let i = 1; i <= 10; i++) eased.move(80 - i * 3.5, 160 + i * 16);
  eased.tick(330 + T.restMs + 20);
  ok(near(eased.pull.power, 45 / 90, 1e-9), `eased forward and held, the power follows (${eased.pull.power})`);
  const drop = new PoolCueHand(0, 0);
  for (let i = 1; i <= 10; i++) drop.move(i * 8, i * 16);
  drop.release(400);
  ok(drop.done && !drop.carrying && drop.tick(420) === null && drop.pull.back === 0, "let go without pushing: the cue goes down, no shot");
  const second = new PoolCueHand(0, 0);
  for (let i = 1; i <= 10; i++) second.move(i * 8, i * 16);
  second.cancel();
  ok(second.move(0, 200) === null && second.tick(210) === null, "a second finger puts it down: no shot, ever");
  // The same push after holding the cue still for half a second.
  const held = new PoolCueHand(0, 0);
  for (let i = 1; i <= 10; i++) held.move(i * 7.2, i * 16);
  for (let t = 176; t < 660; t += 16) held.tick(t);
  for (let i = 1; i <= 3; i++) held.move(72 - i * 14, 660 + i * 16);
  held.release(712);
  ok(held.carrying, "and just the same after the cue was held still");
  const flick = new PoolCueHand(0, 0);
  for (let i = 1; i <= 10; i++) flick.move(i * 7.2, i * 16);
  for (let i = 1; i <= 4; i++) flick.move(72 - i * 12, 160 + i * 10);
  flick.release(204);
  let hit: number | null = null, ticks = 0;
  while (hit === null && ticks < 30) hit = flick.tick(204 + 16 * ++ticks);
  ok(hit !== null && near(hit, 0.8, 1e-9) && ticks <= 4, `a push let go on the move carries through at its own power (${hit}, ${ticks} ticks)`);
}

/* 5. The camera. */
{
  const c = new PoolCamera();
  ok(c.k(0) === 1 && c.above(), "without the 3D view the table is always seen from above");
  c.toggle(0);
  ok(c.k(1000) === 1, "and the button does nothing there");
  c.behindOk = true;
  ok(c.k(0) === 0 && !c.above(), "with it a run starts behind the white");
  c.follow(true, 1000);
  ok(c.k(1000) === 0 && c.k(1000 + T.liftMs) === 1 && c.k(1000 + T.liftMs / 2) === 0.5, "the strike lifts it to the whole table in 0.35 s");
  c.toggle(1100);
  c.pinch(2, 1200);
  ok(c.k(1000 + T.liftMs) === 1, "nothing brings it down while the balls roll");
  c.follow(false, 5000);
  ok(c.k(5000) === 1 && c.k(5000 + T.returnMs) === 0 && !c.above(), "the balls at rest, it is back behind the white in 0.45 s");
  c.toggle(6000);
  ok(c.above() && c.k(6000 + T.riseMs) === 1, "the button rises");
  c.follow(true, 7000);
  c.follow(false, 9000);
  ok(c.k(9000 + T.returnMs) === 0, "a shot from above comes back behind the white too");
  c.pinch(0.8, 10000);
  ok(c.k(10000) > 0.3 && c.k(10000) < 0.6, "a pinch moves it with the fingers");
  c.pinch(0.5, 10100);
  c.pinchEnd(10200);
  ok(c.k(10200) === 1 && c.above(), "pinched in, it is above");
  c.pinch(2, 11000);
  c.pinchEnd(11100);
  ok(c.k(12000) === 0, "spread, it is back down");
  let jump = 0, last = c.k(20000);
  c.follow(true, 20000);
  for (let t = 20000; t < 21000; t += 16) {
    if (t === 20144) c.follow(false, t);
    const k = c.k(t);
    jump = Math.max(jump, Math.abs(k - last));
    last = k;
  }
  ok(jump < 0.13, `it never jumps, even turned round on the way up (${jump.toFixed(3)} a frame)`);
}

/* 6. The picture. */
for (const f of [{ w: 374, h: 710, name: "390×844" }, { w: 284, h: 533, name: "375×667" }]) {
  const r = pool3dBallR(9);
  let worst = 0, off = 0;
  for (const [x, y] of [[POOL_CL + 12, POOL_CB - 12], [POOL_CR - 12, POOL_CT + 12], [195, 420], [120, 250]] as const)
    for (let yaw = -3; yaw < 3.2; yaw += 0.7) {
      const cam = pool3dCueCamera(f, { x, y }, yaw, 0, r);
      const p = project(cam, pool3dPoint(x, y, r));
      off = Math.max(off, Math.abs(p.x - f.w / 2), Math.abs(p.y - POOL9_VIEW.whiteAt * f.h));
      // A ball straight along the shot stays on the middle line.
      const q = project(cam, pool3dPoint(x + Math.cos(yaw) * 60, y + Math.sin(yaw) * 60, r));
      worst = Math.max(worst, Math.abs(q.x - f.w / 2));
    }
  ok(off < 2 && worst < 2, `${f.name}: behind the white it sits in the middle, two thirds down, and the shot runs straight up (${off.toFixed(2)}, ${worst.toFixed(2)} px)`);
  const cam = pool3dCueCamera(f, { x: 195, y: 420 }, 0.4, 1, r);
  const corners = [[POOL_CL, POOL_CT], [POOL_CR, POOL_CT], [POOL_CL, POOL_CB], [POOL_CR, POOL_CB]].map(([x, y]) => project(cam, pool3dPoint(x!, y!, 0)));
  ok(corners.every((p) => p.x > 4 && p.x < f.w - 4 && p.y > 4 && p.y < f.h - 4), `${f.name}: from above the whole cloth is on the screen`);
  ok(corners[0]!.x < corners[1]!.x && corners[0]!.y < corners[2]!.y && near(corners[0]!.y, corners[1]!.y, 1) && near(corners[0]!.x, corners[2]!.x, 1), `${f.name}: and the right way up, square on`);
}

/* 7. The balls turn. */
{
  const seed = POOL_BANK_V8.normal[0]!;
  const game = poolGameFor(9, undefined, null);
  let s = game.init(seed);
  const turns = new PoolTurns();
  const len = (q: readonly number[]) => Math.hypot(...q);
  turns.note(s);
  const was = [...turns.of(POOL_CUE)];
  s = game.step(s, { t: 1, k: 1, ...shotsOf("normal", seed)[0]! });
  let unit = true, moved = 0, clean = true;
  while (s.phase === POOL_ROLL) {
    const before = JSON.stringify(s);
    turns.note(s);
    clean &&= before === JSON.stringify(s);
    unit &&= near(len(turns.of(POOL_CUE)), 1, 1e-6);
    s = game.step(s, null);
  }
  moved = Math.hypot(...turns.of(POOL_CUE).map((v, i) => v - was[i]!));
  ok(unit && moved > 0.05, `the white turns as it rolls (${moved.toFixed(2)})`);
  ok(clean, "drawing the turns never writes to the state");
  ok(poolBallRUnits(9) === poolBallRUnits(8), "the ball is poolRev 8's");
}

/* 8. The deal and the words. */
{
  const words = () => JSON.stringify(PUZZLE_INSTRUCTIONS.pool);
  const deals = (level: PoolLevelName) => Array.from({ length: 30 }, () => generatePuzzle("pool", level === "normal" ? {} : { level }) as { seed: number; poolRev?: number; level?: string });
  for (const level of POOL_V8_LEVELS) ok(deals(level).every((p) => p.poolRev === 10 && POOL_BANK_V8[level].includes(p.seed) && (p.level ?? "normal") === level), `${level}: rooms deal poolRev 10 from the level's bank`);
  ok(/push it through/.test(words()) && !/power bar/.test(words()) && !/let go to shoot/.test(words()), "the help says the one cue action");
  const was = setDealPin("poolPreCue", true);
  ok(deals("hard").every((p) => p.poolRev === 8) && /power bar/.test(words()), "under poolPreCue, poolRev 8 with its own words");
  setDealPin("poolPreCue", was);
  ok(POOL_REV === 10 && POOL_REV_CUE === 9 && POOL_REV_AGREED === 8 && poolRevOf(9) === 9 && poolRevOf(8) === 8, "poolRev 9 is a stamp of its own");
  const seed = POOL_BANK_V8.expert[3]!;
  const puzzle = { ...(generatePuzzle("pool", { level: "expert" }) as unknown as Record<string, unknown>), seed } as unknown as Parameters<typeof gradeAnswer>[0];
  ok(gradeAnswer(puzzle, both(seed, shotsOf("expert", seed), "expert", undefined, WAIT).raw, 0).score === 200, "the grader stores 200 for a proved run");
}

for (const f of failures) console.log(`  FAIL: ${f}`);
console.log(said.join("; "));
console.log(`${failures.length ? "FAIL" : "PASS"} pool-v9-check: ${passes} checks passed${failures.length ? `, ${failures.length} failed` : ""}`);
process.exit(failures.length ? 1 : 0);
