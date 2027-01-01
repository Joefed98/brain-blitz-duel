/**
 * flail-check (Flail, flailRev 1, Retro, Dec 2026; docs/arcade-standard/flail.md):
 *
 *  1. space-check-lib.ts: integer-only, pure and deterministic; one deal for everyone; every dealt seed at 200 through the server
 *     replay on its stored proof; the server path; the generator; the standard entry;
 *  2. the rules on built states: the ball's reach and speed, what each ship needs, the swing count, mines, twins, guards,
 *     chargers, your own ball, shields and the next wave;
 *  3. the levels: each adds something to learn, and the plain copy the Games page reads agrees with the sim;
 *  4. lazy play (27 Dec 2026, Codex's review of the sketch): swinging a fixed circle, at any radius and rate, scores little on every
 *     level; a long unbroken run never pays less than the same ships with a pause in it; and a thumb's slow looks and shaky aim
 *     still reach 200 on Normal.
 *
 *   bun scripts/flail-check.ts
 */
import { ARMOUR, BOSS, CHARGE, CHARGER, DRONE, FLAIL_BALL_MAX, FLAIL_BALL_R, FLAIL_BOUNDS, FLAIL_CHAIN, FLAIL_KILL, FLAIL_LEVELS, FLAIL_R, FLAIL_SHIP_MAX, FLAIL_SHIP_R, FLAIL_SWING_TICKS, FLAIL_SWINGS, FLAIL_TWIN_TICKS, FLAIL_UNWIND, FLAIL_WARY, FLAIL_WAVE_TICKS, flailChecksum, flailClampTarget, flailCold, flailGameFor, flailHot, flailInit, flailPlan, flailStdParts, flailStep, GUARD, HURT_BALL, HURT_CHARGER, HURT_TOUCH, MINE, TWIN, type FlailEnemy, type FlailKind, type FlailState } from "../src/lib/arcade/flail";
import { isDealt, isPlayable, isRanked } from "../src/lib/duel/catalogue";
import { encodeFlailRun, flailDealOf, replayFlailRun } from "../src/lib/duel/flail";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generateFlail } from "../src/lib/duel/flail.server";
import { FLAIL_DEALS } from "../src/lib/duel/flailDeal.server";
import { FLAIL_LEVELS_PLAIN, FLAIL_NORMAL_PLAIN } from "../src/lib/levels/spaceLevels.data";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { entry } from "./arcade-standard/flail";
import { SKILLS } from "./flail-bots";
import { FLAIL_WITNESS, flailThroughServer } from "./flail-deal";
import { playFlail } from "./flail-skill";
import { common, drag, finish, ok } from "./space-check-lib";

/** What was dealt before the ball was thrown (flailRev 3, 1 Jan 2027: flail-throw-check holds what is dealt now). */
const swung: typeof generateFlail = (seed, level) => {
  const was = setDealPin("flailPreThrow", true);
  const p = generateFlail(seed, level);
  setDealPin("flailPreThrow", was);
  return p;
};
await common({
  type: "flail", field: "flailRev", source: "src/lib/arcade/flail.ts", gameFor: flailGameFor, checksum: flailChecksum, through: flailThroughServer, replay: replayFlailRun, encode: encodeFlailRun as never,
  deals: FLAIL_DEALS, witness: FLAIL_WITNESS, generate: swung, dealOf: flailDealOf, entry,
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
  ok(eight.killed === 5 && eight.bigs === 2 && eight.bestSwing === 8, "big swing: eight in one swing is two");
  const pack = (n: number) => Array.from({ length: n }, (_, i) => ship(DRONE, near.x + 26, near.y - 16 + i * 4, { id: 700 + i }));
  const run = (n: number) => steps(scene(pack(n), { ...near, vx: hot }), 6);
  ok(run(9).killed === 9 && run(9).bigs === 2, "big swing: nine in one swing is two, the ninth starts the next");
  // Any run of n ships, split anywhere by a pause, never beats the run left whole.
  const paid = (n: number) => Math.floor(n / 4);
  ok(run(7).bigs === paid(7) && Array.from({ length: 40 }, (_, n) => n).every((n) => Array.from({ length: n + 1 }, (_, a) => a).every((a) => paid(a) + paid(n - a) <= paid(n))), "big swing: a long run never pays less than the same ships with a pause in it");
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

/* The ball goes cold when it is swung round one way too long. */
{
  const lv = FLAIL_LEVELS.normal;
  const full = lv.turns * 65536;
  const cold = (over: Partial<FlailState> = {}): Partial<FlailState> => ({ wind: full + 100, spin: 60, ...over });
  const round = (s: FlailState) => ({ ...s });
  ok(!flailCold(round(scene([], near, "normal", { wind: full - 1 }))) && flailCold(scene([], near, "normal", { wind: full })) && flailCold(scene([], near, "normal", { wind: -full })), "cold: after the level's own turns, either way round");
  ok(LEVELS.every((l, i) => i === 0 || FLAIL_LEVELS[l].turns <= FLAIL_LEVELS[LEVELS[i - 1]!].turns) && FLAIL_LEVELS.easy.turns > FLAIL_LEVELS.normal.turns && FLAIL_LEVELS.normal.turns > FLAIL_LEVELS.hard.turns, "cold: sooner on a harder level");
  const spun = flailStep(scene([at(DRONE)], { ...near, vx: hot }, "normal", cold()), null);
  ok(spun.killed === 0 && spun.enemies[0]!.vx > 0, "cold: it shoves a ship and never breaks it");
  ok(!flailHot({ ...scene([], near, "normal", cold()), speed: hot }), "cold: it does not burn, whatever its speed");
  ok(flailStep(scene([], { x: 195 + 34, y: 470, vx: -hot }, "normal", cold()), null).shields === lv.shields, "cold: nor does it hurt you");
  // Flying the ball round by hand: one way until it is cold, then the other way until it is lit.
  const circle = (s: FlailState, way: number, until: (s: FlailState) => boolean, max: number): FlailState => {
    let a = Math.atan2(s.ty - 400, s.tx - 195);
    for (let i = 0; i < max && !s.ended && !until(s); i++) {
      a += 0.16 * way;
      const t = flailClampTarget(Math.round(195 + Math.cos(a) * 60), Math.round(400 + Math.sin(a) * 60));
      s = { ...flailStep(s, drag(s.tick + 1, t.x, t.y)), enemies: [] , wave: 0, come: 99, waveTick: 10 };
      s = { ...s, enemies: [ship(DRONE, -4000, -4000)] };
    }
    return s;
  };
  const gone = circle(scene([], { x: 195, y: 520 }), 1, flailCold, 900);
  ok(flailCold(gone) && gone.wind > 0, "cold: swinging round one way gets it there");
  const lit = circle(gone, -1, (s) => !flailCold(s), 400);
  ok(!flailCold(lit) && lit.events.some((e) => e.k === "relit"), "cold: swung back the other way it is lit again");
  const nudge = flailStep({ ...gone, back: FLAIL_UNWIND - 4000, knock: 30 }, null);
  ok(flailCold(nudge) && nudge.back <= FLAIL_UNWIND - 4000, "cold: a knock off something it hit is no swing back");
  ok(!flailCold(steps(scene([], { x: 195, y: 470 + 96 }, "normal", cold()), 240)), "cold: left to hang, it is lit again");
}
/* Ships hang back from a warm, fast ball. */
{
  const flock = Array.from({ length: 6 }, (_, i) => ship(DRONE, 120 + i * 30, 60, { id: 500 + i }));
  const after = (over: Partial<FlailState>, n = 6) => {
    let s = scene(flock.slice(0, n), { x: 195, y: 560 }, "normal", { mx: 195 * 256, my: 470 * 256, ...over });
    s = { ...s, come: s.plan.waves[0]!.length, enemies: s.enemies.filter((e) => e.x > 0) };
    for (let i = 0; i < 420 && !s.ended && s.shields === FLAIL_LEVELS.normal.shields; i++) s = { ...flailStep(s, null), spin: over.spin ?? 0, wind: over.wind ?? 0, speed: 0, bvx: 0, bvy: 0, bx: 195 * 256, by: 566 * 256 };
    return s.shields < FLAIL_LEVELS.normal.shields ? 0 : Math.min(999, ...s.enemies.map((e) => Math.hypot(e.x - s.sx, e.y - s.sy) / 256));
  };
  ok(after({ spin: 60 }) > FLAIL_WARY * 0.8, "hanging back: drones keep off a fast ball");
  ok(after({ spin: 0 }) === 0, "hanging back: they rush in when it is slow, onto you if you let them");
  ok(after({ spin: 60, wind: FLAIL_LEVELS.normal.turns * 65536 * 2 }) === 0, "hanging back: and when it is cold");
  ok(after({ spin: 60 }, 3) === 0, "hanging back: the last three come whatever you do");
}
/* The parts. */
{
  const s = { ...scene([], near), ended: 1 as const, tick: 40 * 60, killed: 40 };
  const parts = (over: Partial<FlailState>) => Object.fromEntries(flailStdParts({ ...s, ...over })!.map((p) => [p.key, p.points]));
  ok(FLAIL_SWINGS === 5 && parts({ bigs: 5 })["swings"] === 30 && parts({ bigs: 4 })["swings"] === 24 && parts({ bigs: 9 })["swings"] === 30, "score: five big swings are all 30");
  const max = FLAIL_LEVELS.normal.shields;
  ok(parts({ shields: max })["shields"] === 20 && parts({ shields: max - 1 })["shields"] === 20 && parts({ shields: max - 2 })["shields"]! < 20, "score: one shield may be lost at full marks, not two");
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
    const want = { speed: lv.speed, burn: lv.hot, turns: lv.turns, rush: lv.rush, shields: lv.shields, bossHp: lv.bossHp, ownBall: lv.selfHurt ? 1 : 0, bossPlate: lv.bossTurn ? 1 : 0, armour: sum(level, ARMOUR), guards: sum(level, GUARD), chargers: sum(level, CHARGER), twins: sum(level, TWIN), mines: sum(level, MINE) };
    ok(JSON.stringify(p) === JSON.stringify(want), `levels ${level}: the plain copy agrees (${JSON.stringify(want)})`);
    ok(flailPlan(7, level).total === lv.waves.flat().filter(([k]) => k !== MINE).reduce((n, [, c]) => n + c, 0), `levels ${level}: every ship but the mines counts`);
    ok(flailPlan(7, level).waves.flat().filter((w) => w.kind === MINE).every((w) => w.x >= 60 && w.x <= 330), `levels ${level}: mines float clear of the walls`);
  }
}

/* 4. Lazy play, and a real thumb. */
/** Most a fixed circle may average on a level, of 200 (the best of every radius and rate below; measured: LAZYNOTE). */
const LAZY_MOST = 60;
for (const level of LEVELS) {
  const game = flailGameFor(level);
  let best = { mean: 0, what: "" };
  for (const r of [25, 45, 65, 90, 120])
    for (const rate of [0.08, 0.12, 0.15, 0.18, 0.24]) {
      const got = FLAIL_DEALS[level].slice(0, 3).map((seed) => {
        let s = game.init(seed);
        for (let a = rate; !s.ended; a += rate) {
          const t = flailClampTarget(Math.round(195 + Math.cos(a) * r), Math.round(400 + Math.sin(a) * r));
          s = game.step(s, drag(s.tick + 1, t.x, t.y));
        }
        return game.score(s);
      });
      const mean = got.reduce((a, b) => a + b, 0) / got.length;
      if (mean > best.mean) best = { mean, what: `${r} px at ${rate} a tick` };
    }
  ok(best.mean <= LAZY_MOST, `lazy ${level}: the best fixed circle averages ${best.mean.toFixed(0)} of 200 (${best.what}), at most ${LAZY_MOST}`);
}
{
  const runs = Array.from({ length: 60 }, (_, i) => playFlail(1000 + i * 7919, "normal", SKILLS.great, i * 31 + 5));
  const top = runs.filter((s) => flailGameFor("normal").score(s) === 200).length;
  const cleared = runs.filter((s) => s.ended === 1).length;
  ok(top >= 3 && cleared >= 36, `a real thumb: slow looks and a shaky aim, no planning, it clears ${cleared} of 60 Normal runs and reaches 200 on ${top}`);
}
ok(isPlayable("flail") && !isDealt("flail") && !isRanked("flail"), "Flail is in Practice, and never dealt in rooms, the Daily, tournaments or Ranked");
finish("flail-check");
