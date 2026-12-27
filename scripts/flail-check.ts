/**
 * flail-check (Flail, flailRev 1, Retro, Dec 2026; docs/arcade-standard/flail.md):
 *
 *  1. space-check-lib.ts: integer-only, pure and deterministic; one deal for everyone; every dealt seed at 200 through the server
 *     replay on its stored proof; the server path; the generator; the standard entry;
 *  2. the rules on built states: the ball's reach and speed, what each ship needs, the swing count, mines, twins, guards,
 *     chargers, your own ball, shields and the next wave;
 *  3. the levels: each adds something to learn, and the plain copy the Games page reads agrees with the sim.
 *
 *   bun scripts/flail-check.ts
 */
import { ARMOUR, BOSS, CHARGE, CHARGER, DRONE, FLAIL_BALL_MAX, FLAIL_BALL_R, FLAIL_BOUNDS, FLAIL_CHAIN, FLAIL_KILL, FLAIL_LEVELS, FLAIL_R, FLAIL_SHIP_MAX, FLAIL_SHIP_R, FLAIL_SWING_TICKS, FLAIL_TWIN_TICKS, FLAIL_WAVE_TICKS, flailChecksum, flailClampTarget, flailGameFor, flailHot, flailInit, flailPlan, flailStep, GUARD, HURT_BALL, HURT_CHARGER, HURT_TOUCH, MINE, TWIN, type FlailEnemy, type FlailKind, type FlailState } from "../src/lib/arcade/flail";
import { encodeFlailRun, flailDealOf, replayFlailRun } from "../src/lib/duel/flail";
import { generateFlail } from "../src/lib/duel/flail.server";
import { FLAIL_DEALS } from "../src/lib/duel/flailDeal.server";
import { FLAIL_LEVELS_PLAIN, FLAIL_NORMAL_PLAIN } from "../src/lib/levels/spaceLevels.data";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { entry } from "./arcade-standard/flail";
import { FLAIL_WITNESS, flailThroughServer } from "./flail-deal";
import { common, drag, finish, ok } from "./space-check-lib";

await common({
  type: "flail", field: "flailRev", source: "src/lib/arcade/flail.ts", gameFor: flailGameFor, checksum: flailChecksum, through: flailThroughServer, replay: replayFlailRun, encode: encodeFlailRun as never,
  deals: FLAIL_DEALS, witness: FLAIL_WITNESS, generate: generateFlail, dealOf: flailDealOf, entry,
  wander: (t) => drag(t, (t * 37) % 390, (t * 53) % 730),
});

/* 2. The rules. */
const ship = (kind: FlailKind, x: number, y: number, over: Partial<FlailEnemy> = {}): FlailEnemy => ({ id: 100 + Math.round(x) + Math.round(y) * 1000, kind, x: x * 256, y: y * 256, vx: 0, vy: 0, hp: kind === BOSS ? 5 : 1, hit: 0, clock: 0, fx: 0, fy: 256, down: 0, pair: 0, ...over });
/** The ship parked at (195, 470), the ball at (bx, by) moving, only these ships about, no more to come. */
const scene = (enemies: FlailEnemy[], ball: { x: number; y: number; vx?: number; vy?: number }, level: Level = "normal", over: Partial<FlailState> = {}): FlailState => {
  const s = flailInit(1, level);
  const parked = ship(DRONE, -4000, -4000);
  return { ...s, acted: 1, tick: 500, wave: 0, waveTick: 100, come: 99, bx: ball.x * 256, by: ball.y * 256, bvx: ball.vx ?? 0, bvy: ball.vy ?? 0, enemies: [...enemies, parked], ...over };
};
const steps = (s: FlailState, n: number): FlailState => {
  for (let i = 0; i < n && !s.ended; i++) s = flailStep(s, null);
  return s;
};
const hot = FLAIL_LEVELS.normal.hot + 300;
{
  let s = flailInit(2, "easy");
  let far = 0;
  let fast = 0;
  let quick = 0;
  for (let t = 1; t < 1500 && !s.ended; t++) {
    const was = s;
    s = flailStep(s, t % 11 === 0 ? drag(t, (t * 71) % 390, (t * 97) % 730) : null);
    far = Math.max(far, Math.hypot(s.bx - s.sx, s.by - s.sy));
    fast = Math.max(fast, s.speed);
    quick = Math.max(quick, Math.hypot(s.sx - was.sx, s.sy - was.sy));
  }
  const slack = 256 * 6;
  ok(far <= FLAIL_CHAIN * 256 + slack, `ball: never past its chain (${(far / 256).toFixed(1)} px of ${FLAIL_CHAIN})`);
  ok(fast <= FLAIL_BALL_MAX && fast > FLAIL_KILL, "ball: whipped up, never past its top speed");
  ok(quick <= FLAIL_SHIP_MAX + 4, "ship: never past its top speed");
  const held = flailClampTarget(-500, 9999);
  ok(held.x === FLAIL_BOUNDS.x0 && held.y === FLAIL_BOUNDS.y1, "ship: held inside the arena");
}
const near = { x: 195 + 60, y: 470 };
const at = (kind: FlailKind, over: Partial<FlailEnemy> = {}) => ship(kind, near.x + FLAIL_R[kind] + FLAIL_BALL_R - 2, near.y, over);
const hit = (kind: FlailKind, v: number, over: Partial<FlailEnemy> = {}, level: Level = "normal") => flailStep(scene([at(kind, over)], { ...near, vx: v }, level), null);
ok(hit(DRONE, FLAIL_KILL + 100).killed === 1, "drone: wrecked by a swinging ball");
ok(hit(DRONE, FLAIL_KILL - 200).killed === 0, "drone: a drifting ball only knocks it");
ok(hit(ARMOUR, FLAIL_LEVELS.normal.hot - 100).killed === 0 && hit(ARMOUR, hot).killed === 1, "armour: only a burning ball breaks it");
ok(hit(GUARD, hot, { fx: -256, fy: 0 }, "hard").killed === 0 && hit(GUARD, hot, { fx: 256, fy: 0 }, "hard").killed === 1, "guard: its plate turns the ball, its back does not");
ok(hit(GUARD, FLAIL_KILL + 200, { fx: 256, fy: 0 }, "hard").killed === 1, "guard: from behind any swing will do, burning or not");
{
  const b = hit(BOSS, hot);
  ok(b.killed === 0 && b.enemies[0]!.hp === 4, "boss: one burning hit takes one of its hits");
  ok(steps(b, 3).enemies[0]!.hp === 4, "boss: one swing cannot count twice");
  ok(hit(BOSS, hot, { hp: 1 }).killed === 1, "boss: the last hit wrecks it");
  ok(hit(BOSS, hot, { fx: -256, fy: 0 }, "hard").enemies[0]!.hp === 5, "boss: from Hard its plate turns the ball");
  ok(hit(BOSS, hot, { fx: -256, fy: 0 }).enemies[0]!.hp === 4, "boss: on Normal it carries no plate");
}
{
  const row = (n: number) => Array.from({ length: n }, (_, i) => ship(DRONE, near.x + 26, near.y - 20 + i * 12, { id: 200 + i }));
  const four = steps(scene(row(4), { ...near, vx: hot }), 6);
  ok(four.killed === 4 && four.bigs === 1 && four.bestSwing === 4, `big swing: four in one swing is one (${four.killed} wrecked, ${four.bigs})`);
  const three = steps(scene(row(3), { ...near, vx: hot }), 6);
  ok(three.killed === 3 && three.bigs === 0, "big swing: three is not");
  const eight = steps(scene(row(5), { ...near, vx: hot }, "normal", { combo: 3, comboLeft: 30 }), 6);
  ok(eight.killed === 5 && eight.bigs === 1 && eight.bestSwing === 8, "big swing: eight in one swing still counts once");
  const late = steps(scene([], { x: 195, y: 520 }, "normal", { combo: 3, comboLeft: FLAIL_SWING_TICKS }), FLAIL_SWING_TICKS + 1);
  ok(late.combo === 0, "big swing: the count lapses when the swing is over");
}
{
  const by = ship(DRONE, near.x + 80, near.y, { id: 301 });
  const off = ship(DRONE, near.x + 260, near.y, { id: 302 });
  const m = flailStep(scene([at(MINE), by, off], { ...near, vx: hot }), null);
  ok(m.killed === 1 && m.enemies.some((e) => e.id === 302), "mine: takes what is near with it, not what is far, and is no ship itself");
  const self = flailStep(scene([ship(MINE, 195 + 20, 470)], { x: 195, y: 550 }), null);
  ok(self.shields === 3 && !self.enemies.some((e) => e.kind === MINE), "mine: flown into, it costs a shield");
}
{
  const twin = (x: number, y: number, id: number, over: Partial<FlailEnemy> = {}) => ship(TWIN, x, y, { id, pair: 7, ...over });
  const one = flailStep(scene([twin(near.x + 29, near.y, 401), twin(60, 100, 402)], { ...near, vx: hot }, "expert"), null);
  ok(one.killed === 0 && one.enemies.find((e) => e.id === 401)!.down === FLAIL_TWIN_TICKS - 1 || one.enemies.find((e) => e.id === 401)!.down === FLAIL_TWIN_TICKS, "twins: one hit alone goes down, not out");
  ok(steps({ ...one, bx: 195 * 256, by: 540 * 256, bvx: 0, bvy: 0 }, FLAIL_TWIN_TICKS + 1).enemies.find((e) => e.id === 401)!.down === 0, "twins: it gets up again");
  const both = flailStep(scene([twin(near.x + 29, near.y, 401), twin(60, 100, 402, { down: 20 })], { ...near, vx: hot }, "expert"), null);
  ok(both.killed === 2, "twins: the second while the first is down finishes both");
}
{
  const c = ship(CHARGER, 300, 200, { clock: CHARGE.lock });
  let s = scene([c], { x: 195, y: 550 }, "hard");
  s = steps(s, 3);
  const line = [s.enemies[0]!.fx, s.enemies[0]!.fy].join();
  const moved = steps({ ...s, tx: 60, ty: 650 }, CHARGE.go - CHARGE.lock - 1);
  ok([moved.enemies[0]!.fx, moved.enemies[0]!.fy].join() === line, "charger: its line is fixed before it goes, so stepping aside works");
  const touched = flailStep(scene([ship(CHARGER, 200, 470)], { x: 195, y: 550 }, "hard"), null);
  ok(touched.shields === FLAIL_LEVELS.hard.shields - 1 && touched.cause === HURT_CHARGER, "charger: a hit costs a shield");
}
{
  const back = (level: Level, v: number) => flailStep(scene([], { x: 195 + 34, y: 470, vx: -v }, level), null);
  ok(back("normal", hot).shields === FLAIL_LEVELS.normal.shields - 1 && back("normal", hot).cause === HURT_BALL, "your own ball: burning, it costs a shield from Normal");
  ok(back("easy", hot).shields === FLAIL_LEVELS.easy.shields, "your own ball: harmless on Easy");
  ok(back("normal", FLAIL_LEVELS.normal.hot - 300).shields === FLAIL_LEVELS.normal.shields, "your own ball: harmless until it burns");
  ok(flailHot({ ...scene([], near), speed: FLAIL_LEVELS.normal.hot }) && !flailHot({ ...scene([], near), speed: FLAIL_LEVELS.normal.hot - 1 }), "the ball burns from the level's own speed");
}
{
  const touch = flailStep(scene([ship(DRONE, 195 + FLAIL_SHIP_R + 10, 470)], { x: 195, y: 550 }), null);
  ok(touch.shields === 3 && touch.cause === HURT_TOUCH, "a touch costs one shield");
  ok(steps(touch, 10).shields === 3, "and a moment's cover after it");
  const last = flailStep(scene([ship(DRONE, 195 + FLAIL_SHIP_R + 10, 470)], { x: 195, y: 550 }, "normal", { shields: 1 }), null);
  ok(last.ended === 2 && last.shields === 0, "the last shield ends the run");
  const apart = flailStep(scene([ship(DRONE, 195 + FLAIL_SHIP_R + FLAIL_R[DRONE] + 3, 470)], { x: 195, y: 550 }), null);
  ok(apart.shields === 4, "nothing lost while it is still apart");
}
{
  const s = flailInit(FLAIL_DEALS.normal[0]!, "normal");
  const clear = flailStep({ ...s, wave: 0, come: s.plan.waves[0]!.length, waveTick: 50, enemies: [] }, null);
  ok(clear.wave === 1, "waves: the next comes as soon as this one is wrecked");
  const slow = flailStep({ ...s, wave: 0, come: s.plan.waves[0]!.length, waveTick: FLAIL_WAVE_TICKS + 1, enemies: [ship(DRONE, 40, 40)] }, null);
  ok(slow.wave === 1 && slow.enemies.length >= 1, "waves: and after nine seconds even if it is not");
  const boss = flailStep({ ...s, wave: 5, come: s.plan.waves[5]!.length, waveTick: 4000, enemies: [ship(BOSS, 195, 100)] }, null);
  ok(boss.ended === 0, "waves: the boss's wave ends only when it is wrecked");
  ok(flailStep({ ...s, wave: 5, come: s.plan.waves[5]!.length, waveTick: 400, enemies: [ship(MINE, 60, 100)] }, null).ended === 1, "waves: the last one wrecked is the win, whatever mines are left");
  ok(flailStep({ ...scene([], near), tick: 75 * 60 - 1 }, null).ended === 3, "time: over at 75 seconds");
}

/* 3. The levels. */
{
  const kinds = (level: Level) => new Set(FLAIL_LEVELS[level].waves.flat().map(([k]) => k));
  ok(!kinds("normal").has(CHARGER) && !kinds("normal").has(GUARD) && kinds("hard").has(CHARGER) && kinds("hard").has(GUARD) && !kinds("hard").has(TWIN) && kinds("expert").has(TWIN), "levels: Hard brings chargers and guards, Expert twins");
  ok(!FLAIL_LEVELS.easy.selfHurt && FLAIL_LEVELS.normal.selfHurt, "levels: from Normal your own ball bites");
  const sum = (level: Level, kind: FlailKind) => FLAIL_LEVELS[level].waves.flat().filter(([k]) => k === kind).reduce((n, [, c]) => n + c, 0);
  for (const level of LEVELS) {
    const lv = FLAIL_LEVELS[level];
    const p = level === "normal" ? FLAIL_NORMAL_PLAIN : FLAIL_LEVELS_PLAIN[level];
    const want = { speed: lv.speed, burn: lv.hot, shields: lv.shields, bossHp: lv.bossHp, ownBall: lv.selfHurt ? 1 : 0, bossPlate: lv.bossTurn ? 1 : 0, armour: sum(level, ARMOUR), guards: sum(level, GUARD), chargers: sum(level, CHARGER), twins: sum(level, TWIN), mines: sum(level, MINE) };
    ok(JSON.stringify(p) === JSON.stringify(want), `levels ${level}: the plain copy agrees (${JSON.stringify(want)})`);
    ok(flailPlan(7, level).total === lv.waves.flat().filter(([k]) => k !== MINE).reduce((n, [, c]) => n + c, 0), `levels ${level}: every ship but the mines counts`);
    ok(flailPlan(7, level).waves.flat().filter((w) => w.kind === MINE).every((w) => w.x >= 60 && w.x <= 330), `levels ${level}: mines float clear of the walls`);
  }
}
finish("flail-check");
