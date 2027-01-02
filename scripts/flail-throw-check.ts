/**
 * flail-throw-check (Flail, flailRev 3, the thrown ball; Retro, 1 Jan 2027; docs/arcade-standard/flail.md "flailRev 3"):
 *
 *  1. the older rules are untouched: twelve flailRev 1 rounds and twelve flailRev 2 rounds, recorded before flailRev 3, still give the
 *     same score, parts, tick and state through the server replay;
 *  2. space-check-lib.ts: whole numbers only, pure and deterministic; one deal for everyone; every dealt seed at 200 through the
 *     server replay on its stored proof; the server path; the generator; the standard entry;
 *  3. the rules on built states: the swing, letting go, the power of a throw, armour and the boss, the way home, flying bare, big
 *     cuts, few throws, mines and chargers;
 *  4. what is dealt: flailRev 3, or flailRev 2 and 1 behind their pins; the plain copy the Games page reads agrees with the sim;
 *  5. the four computer players over 120 deals a level: circling is never the way to a good score, a careless thrower is punished more
 *     the harder the level, and on Normal the beginner, the good player and the master land where Joe asked (1 Jan 2027).
 *
 *   bun scripts/flail-throw-check.ts
 */
import { readFileSync } from "node:fs";

import { ARMOUR, BOSS, CHARGER, DRONE, FLAIL_BALL_R, FLAIL_R, FLAIL_REV_DEALT, FLAIL_RUN_TICKS, flailChecksum, HURT_CHARGER, HURT_MINE, HURT_TOUCH, MINE, type FlailKind, type FlailState } from "../src/lib/arcade/flail";
import { flailAnyCheckpoint, flailAnyParts, flailAnyGameFor } from "../src/lib/arcade/flailGame";
import {
  BALL_CHAIN, BALL_HOME, BALL_OUT, FLAIL_CHAIN_KILL, FLAIL_CUT, FLAIL_HOLD, FLAIL_PAR_FULL, FLAIL_REV_THROW, FLAIL_THROW_BALL_MAX, FLAIL_THROW_CHAIN, FLAIL_THROW_CHARGE, FLAIL_THROW_INV, FLAIL_THROW_LEVELS, FLAIL_THROW_MIN, flailAim, flailCos, flailLookHome, flailSin,
  flailThrowChecksum, flailThrowGameFor, flailThrowInit, flailThrowPlan, flailThrowStep, type FlailThrowEnemy, type FlailThrowState,
} from "../src/lib/arcade/flailThrow";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { encodeFlailRun, flailDealOf, flailRunSummary, replayFlailRun } from "../src/lib/duel/flail";
import { generateFlail } from "../src/lib/duel/flail.server";
import { FLAIL_DEALS } from "../src/lib/duel/flailDeal.server";
import { FLAIL_THROW_DEALS } from "../src/lib/duel/flailDealV3.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { FLAIL_THROW_NORMAL_PLAIN, FLAIL_THROW_PLAIN } from "../src/lib/levels/spaceLevels.data";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { entry } from "./arcade-standard/flail";
import { flailThroughServer } from "./flail-deal";
import { FLAIL_WITNESS_V3, flailThrowProof, flailThrowThroughServer, unpackThumb } from "./flail-throw-deal";
import { THROW_PLAYERS, type ThrowPlayer } from "./flail-throw-bots";
import { throwRow, type ThrowRow } from "./flail-throw-skill";
import { unpackLog } from "./proved-deal-lib";
import { common, finish, ok } from "./space-check-lib";

const FP = 256;
const touch = (t: number, a: number, b: number, c = 1) => ({ t, k: 7, a, b, c, d: 0 });

/* 5 runs beside the rest, a process a level. */
const rows = Promise.all(
  LEVELS.map(async (level) => {
    const p = Bun.spawn(["bun", "scripts/flail-throw-skill.ts", "120", level, "--json"], { stdout: "pipe", stderr: "inherit" });
    return (await new Response(p.stdout).text()).trim().split("\n").map((l) => JSON.parse(l) as ThrowRow);
  }),
);

/* 1. Older rounds. */
interface Kept { who: string; level: Level; seed: number; log: number[]; score: number; parts: number[]; shields: number; bigs: number; tick: number; checksum: number }
for (const [file, rev] of [["flail-rev1", 1], ["flail-rev2", 2]] as const) {
  const kept = (JSON.parse(readFileSync(new URL(`fixtures/${file}.json`, import.meta.url), "utf8")) as { runs: Kept[] }).runs;
  ok(kept.length === 12, `flailRev ${rev}: twelve kept rounds`);
  for (const k of kept) {
    const r = flailThroughServer(k.seed, k.level, unpackLog(k.log, 7), rev).result;
    const s = r.state as FlailState;
    ok(!r.flagged && r.score === k.score && r.parts.map((p) => p.points).join() === k.parts.join() && r.shields === k.shields && r.bigs === k.bigs && s.tick === k.tick && flailChecksum(s) === k.checksum, `flailRev ${rev}: ${k.level} ${k.who} still scores ${k.score} (got ${r.score})`);
  }
}
ok(flailAnyGameFor("normal").init(5).rev === 1 && flailAnyGameFor("normal", 2).init(5).rev === 2 && flailAnyGameFor("normal", 3).init(5).rev === 3, "a round is played by its own stamp's rules; one read without a stamp is flailRev 1");

/* 2. */
await common({
  type: "flail", field: "flailRev", rev: FLAIL_REV_THROW, unpack: unpackThumb, source: "src/lib/arcade/flailThrow.ts", gameFor: flailThrowGameFor, checksum: flailThrowChecksum,
  through: flailThrowThroughServer as never, replay: (seed, raw, level) => replayFlailRun(seed, raw, level, undefined, FLAIL_REV_THROW) as never, encode: encodeFlailRun as never,
  deals: FLAIL_THROW_DEALS, witness: FLAIL_WITNESS_V3, generate: generateFlail, dealOf: flailDealOf, entry,
  wander: (t) => touch(t, (t * 37) % 390, (t * 53) % 730, t % 120 < 80 ? 1 : 0),
});

/* 3. The rules. The ship is parked at (195, 560), its thumb down, and only these ships are about. */
const normal = FLAIL_THROW_LEVELS.normal;
const foe = (kind: FlailKind, x: number, y: number, over: Partial<FlailThrowEnemy> = {}): FlailThrowEnemy => ({ id: 100 + Math.round(x) + Math.round(y) * 1000, kind, x: x * FP, y: y * FP, vx: 0, vy: 0, hp: kind === BOSS ? 4 : 1, hit: 0, clock: 0, fx: 0, fy: FP, down: 0, pair: 0, form: 0, ox: 0, oy: 0, ...over });
const far = foe(DRONE, -4000, -4000);
const scene = (enemies: FlailThrowEnemy[], ball: { x: number; y: number; vx?: number; vy?: number }, over: Partial<FlailThrowState> = {}, level: Level = "normal"): FlailThrowState => {
  const [vx, vy] = [ball.vx ?? 0, ball.vy ?? 0];
  return { ...flailThrowInit(1, level), acted: 1, down: 1, tick: 500, wave: 0, waveTick: 100, come: 99, lone: 99, tx: 195, ty: 560, sx: 195 * FP, sy: 560 * FP, bx: ball.x * FP, by: ball.y * FP, bvx: vx, bvy: vy, speed: Math.round(Math.hypot(vx, vy)), enemies: [...enemies, far], ...over };
};
const steps = (s: FlailThrowState, n: number): FlailThrowState => {
  for (let i = 0; i < n && !s.ended; i++) s = flailThrowStep(s, null);
  return s;
};
const said = (s: FlailThrowState, k: string) => s.events.filter((e) => e.k === k).length;
const lift = (s: FlailThrowState) => flailThrowStep(s, touch(s.tick + 1, s.tx, s.ty, 0));
const down = (s: FlailThrowState, x = s.tx, y = s.ty) => flailThrowStep(s, touch(s.tick + 1, x, y, 1));
const FULL = normal.full + 100;
/** A column of `n` ships up the screen from (x, y), and the ball under it going up at `v`. */
const column = (n: number, x = 290, y = 430, kind: FlailKind = DRONE) => Array.from({ length: n }, (_, i) => foe(kind, x, y - i * 44, { id: 200 + i }));
const under = (v: number) => ({ x: 290, y: 480, vy: -v });

{
  const worst = Math.max(...Array.from({ length: 4096 }, (_, i) => Math.abs(flailSin(i * 16) / 16384 - Math.sin((i / 4096) * 2 * Math.PI))));
  ok(worst < 0.0007 && flailCos(0) === 16384 && flailSin(32768) === 0 && flailSin(-16384) === -16384, `the whole-number sines are right to ${worst.toFixed(5)}`);
}
{
  // The swing: wound up by circling, never past its chain or its top speed.
  let s: FlailThrowState = { ...flailThrowInit(2, "easy") };
  let [reach, fast, ready] = [0, 0, 0];
  for (let t = 1; t < 400; t++) {
    s = flailThrowStep({ ...s, enemies: [], forms: [], wave: 0, come: 99, lone: 99, waveTick: 1, inv: 9 }, touch(s.tick + 1, Math.round(195 + Math.cos(t * 0.135) * 42), Math.round(420 + Math.sin(t * 0.135) * 42)));
    s = { ...s, ended: 0, wave: 0 };
    reach = Math.max(reach, Math.hypot(s.bx - s.sx, s.by - s.sy) / FP);
    fast = Math.max(fast, s.speed);
    if (!ready && s.speed >= FLAIL_THROW_LEVELS.expert.full) ready = t;
  }
  ok(reach <= FLAIL_THROW_CHAIN + 1, `the swing: the ball never passes its chain (${reach.toFixed(1)} px of ${FLAIL_THROW_CHAIN})`);
  ok(fast <= FLAIL_THROW_BALL_MAX && ready > 0 && ready <= 150, `the swing: steady circles reach Expert's full speed, in ${(ready / 60).toFixed(1)} s, never past the top`);
}
{
  // The arrow keys circle too: 8 px a tick, a turn on eight sides.
  let s = flailThrowInit(2, "expert");
  let [x, y, fast] = [195, 420, 0];
  const ways = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;
  for (let t = 0; t < 500; t++) {
    const [dx, dy] = ways[Math.floor(t / 6) % 8]!;
    const k = dx && dy ? 8 * 0.71 : 8;
    x = Math.round(x + dx * k);
    y = Math.round(y + dy * k);
    s = { ...flailThrowStep({ ...s, enemies: [], forms: [], wave: 0, come: 99, lone: 99, waveTick: 1 }, touch(s.tick + 1, x, y)), ended: 0, wave: 0 };
    fast = Math.max(fast, s.speed);
  }
  ok(fast >= FLAIL_THROW_LEVELS.expert.full, `the keys: circling with the arrows reaches full speed (${(fast / FP).toFixed(1)} px a tick)`);
}
{
  // Letting go.
  const go = lift(scene(column(4), under(FULL)));
  ok(go.mode === BALL_OUT && go.throws === 1 && go.goes === 1 && go.hot === 1 && said(go, "throw") === 1, "let go: the ball leaves, and it counts as a throw");
  ok(go.tx === go.sx >> 8 && go.ty === go.sy >> 8, "let go: the ship stops where it is");
  const slow = lift(scene(column(4), under(FLAIL_THROW_MIN - 20)));
  ok(slow.mode === BALL_CHAIN && slow.throws === 0 && said(slow, "slow") === 1, "let go too slowly: it stays on the chain, and that is no throw");
  const dist = (v: number) => {
    let q = lift(scene([], { x: 195, y: 650, vy: -v }));
    q = steps(q, 80);
    return 650 - q.by / FP;
  };
  const [near, twice] = [dist(1200), dist(2400)];
  ok(twice > near * 3.5 && twice < near * 4.5, `power: twice the swing goes four times as far (${near.toFixed(0)} and ${twice.toFixed(0)} px)`);
}
{
  const hot = steps(lift(scene(column(6), under(FULL))), 70);
  ok(hot.cut === 6 && hot.killed === 6 && hot.cuts === 1 && said(hot, "cut") === 1, `full speed: straight through a line of six (${hot.cut}), and that is one big cut`);
  const lazy = steps(lift(scene(column(6), under(1500))), 70);
  ok(lazy.cut === 1 && lazy.landed === 1, "a lazy throw: it stops at the first ship");
  const middling = steps(lift(scene(column(6), under(2700))), 70);
  ok(middling.cut > 1 && middling.cut < 6, `a fair throw: through a few (${middling.cut}) and no more`);
  const plates = column(3, 290, 430, ARMOUR);
  const through = steps(lift(scene(plates, under(FULL))), 90);
  ok(through.cut === 3, "armour: a full-speed throw goes through three in a row");
  const held = steps(lift(scene(plates, under(normal.full - 60))), 90);
  ok(held.cut === 0 && said(held, "clang") >= 1, "armour: anything slower bounces off");
  ok(steps(lift(scene([foe(DRONE, 290, 430)], under(FULL))), 6).events.some((e) => e.k === "kill" && e.cut === 1), "the count rides with each wreck");
}
{
  // The hit's hold: everything but the round's clock stands still.
  let s = lift(scene(column(1), under(FULL)));
  while (!s.cut) s = flailThrowStep(s, null);
  ok(s.stop === FLAIL_HOLD.ship, "a hit: the picture holds a beat");
  const held = flailThrowStep(s, null);
  ok(held.bx === s.bx && held.by === s.by && held.waveTick === s.waveTick && held.tick === s.tick + 1 && FLAIL_HOLD.armour > FLAIL_HOLD.ship && FLAIL_HOLD.boss > FLAIL_HOLD.armour, "a hit: the ball and the wave's clock hold, longer for armour and the boss");
}
{
  // The boss: one hit out, one hit home.
  const out = steps(lift(scene([foe(BOSS, 290, 360)], under(FULL))), 60);
  ok(out.enemies[0]!.hp === 3 && out.mode === BALL_OUT, "the boss: a full-speed throw takes one of its hits and goes on");
  const both = steps(down(out), 120);
  ok(both.enemies[0]!.hp === 2 && both.mode === BALL_CHAIN, "the boss: and another on the way home");
  ok(steps(lift(scene([foe(BOSS, 290, 360)], under(2400))), 60).enemies[0]!.hp === 4, "the boss: a slow one does nothing to it");
}
{
  // The way home.
  const out = steps(lift(scene([], { x: 195, y: 470, vy: -FULL })), 70);
  ok(out.landed === 1 && out.by < 200 * FP, "out there it hangs until it is called");
  const call = down(out);
  ok(call.mode === BALL_HOME && call.throws === 1 && said(call, "call") === 1, "a touch calls it home");
  let s = call;
  const gone: number[] = [];
  let bare = 0;
  while (s.mode === BALL_HOME) {
    const was = s;
    s = flailThrowStep(s, null);
    bare++;
    gone.push(Math.hypot(s.bx - was.bx, s.by - was.by) / FP);
  }
  const ten = (v: number[]) => v.reduce((a, b) => a + b, 0);
  ok(ten(gone.slice(-10)) > ten(gone.slice(0, 10)) * 3, `home: it starts slowly (${ten(gone.slice(0, 10)).toFixed(0)} px in its first ten ticks, ${ten(gone.slice(-10)).toFixed(0)} in its last)`);
  ok(bare >= 24 && bare <= 60, `home: about two thirds of a second of flying bare (${(bare / 60).toFixed(2)} s from the far end)`);
  ok(said(s, "catch") === 1 && s.speed > 2000, "home: the chain takes it straight into the next swing");
  // It follows the ship: flying across bends the way it comes.
  const bent = (x: number) => {
    let q = down(out, x, 560);
    for (let i = 0; i < 20; i++) q = flailThrowStep(q, null);
    return q.bx / FP;
  };
  ok(bent(340) - bent(50) > 12, `home: it bends to where you fly (${bent(50).toFixed(0)} against ${bent(340).toFixed(0)} px across)`);
  const line = Array.from({ length: 5 }, (_, i) => foe(DRONE, 195, 240 + i * 42, { id: 300 + i }));
  const cut = steps(down({ ...out, enemies: [...line, far] }), 90);
  ok(cut.killed >= 3 && cut.cut === cut.killed && cut.outCut === 0, `home: through everything in its path (${cut.killed})`);
  const two = { ...out, cut: 3, enemies: [...line, far] };
  ok(steps(down(two), 90).cuts === 1 && FLAIL_CUT === 5, "a big cut is five, out and home together");
  const look = flailLookHome(two, 195 * FP, 560 * FP);
  ok(look.hits.length === cut.killed, `the line drawn for the way home is the way it comes (${look.hits.length} of ${cut.killed})`);
}
{
  // Bare while it is away, and the same touches cost the same.
  const ram = { ...foe(DRONE, 195 + 14, 560) };
  const away = flailThrowStep(scene([ram], { x: 195, y: 100 }, { mode: BALL_OUT, down: 0, landed: 1, cut: 0 }), null);
  ok(away.shields === normal.shields - 1 && away.cause === HURT_TOUCH && away.inv === FLAIL_THROW_INV && away.killed === 0, "flying bare: a ship that reaches you costs a shield");
  ok(steps(away, 60).shields === normal.shields - 1, "and then there is a moment's cover");
  ok(flailThrowStep(scene([foe(DRONE, 195, 540)], { x: 195, y: 470 }, { shields: 1 }), null).ended === 2, "the last shield ends the run");
  ok(flailThrowStep(scene([], { x: 195, y: 560 - 12, vy: FULL }), null).shields === normal.shields, "your own ball never hurts you");
}
{
  // On the chain.
  const on = (v: number, kind: FlailKind = DRONE) => flailThrowStep(scene([foe(kind, 195 + 90 + FLAIL_R[kind] + FLAIL_BALL_R - 3, 560)], { x: 195 + 90, y: 560, vx: 0, vy: -v }, {}), null);
  const k = on(FLAIL_CHAIN_KILL + 60);
  ok(k.killed === 1 && k.chained === 1 && k.goes === 1 && k.throws === 0 && k.cut === 0, "on the chain: a swing breaks a ship, counts as a throw, and is no cut");
  ok(k.speed < FLAIL_CHAIN_KILL / 3, `on the chain: and it takes the speed out of the swing (${(k.speed / FP).toFixed(1)} px a tick left)`);
  ok(on(FLAIL_CHAIN_KILL - 200).killed === 0, "on the chain: a slow swing only knocks it");
}
{
  const by = foe(DRONE, 290, 360, { id: 401 });
  const off = foe(DRONE, 60, 100, { id: 402 });
  let s = lift(scene([foe(MINE, 290, 430), by, off], under(1500), {}, "hard"));
  s = steps(s, 30);
  ok(s.killed === 1 && !s.enemies.some((e) => e.id === 401) && s.enemies.some((e) => e.id === 402), "mine: hit, it takes what is near with it and is no ship itself");
  const self = flailThrowStep(scene([foe(MINE, 195, 560)], { x: 195, y: 470 }, {}, "hard"), null);
  ok(self.shields === FLAIL_THROW_LEVELS.hard.shields - 1 && self.cause === HURT_MINE, "mine: flown into, it costs a shield");
}
{
  let s = scene([foe(CHARGER, 300, 200, { clock: FLAIL_THROW_CHARGE.lock })], { x: 195, y: 650 }, {}, "expert");
  s = steps(s, 2);
  const line = [s.enemies[0]!.fx, s.enemies[0]!.fy].join();
  const moved = steps(down(s, 60, 650), FLAIL_THROW_CHARGE.go - FLAIL_THROW_CHARGE.lock);
  ok([moved.enemies[0]!.fx, moved.enemies[0]!.fy].join() === line, "charger: its line is fixed before it goes, so stepping aside works");
  ok(flailThrowStep(scene([foe(CHARGER, 200, 560)], { x: 195, y: 470 }, {}, "expert"), null).cause === HURT_CHARGER, "charger: a hit costs a shield");
}
{
  // The aim's help turns a throw a little, less on a harder level, and the line drawn is the line flown.
  ok(LEVELS.every((l, i) => !i || FLAIL_THROW_LEVELS[l].help < FLAIL_THROW_LEVELS[LEVELS[i - 1]!].help), "the aim's help shrinks with the level");
  const s = scene(column(5, 300, 420), { x: 290, y: 480, vy: -FULL });
  const aim = flailAim(s);
  const flown = steps(lift(s), 70);
  ok(aim.hits.length === flown.killed, `the throw line promises what the throw does (${aim.hits.length})`);
  const turned = Math.abs(Math.atan2(aim.vx, -aim.vy)) * (65536 / (2 * Math.PI));
  ok(turned <= normal.help + 8, "and never turns a throw further than the level says");
}
{
  // Waves, and each one's marks.
  const s = flailThrowInit(FLAIL_THROW_DEALS.normal[0]!, "normal");
  const on = (over: Partial<FlailThrowState>) => flailThrowStep({ ...s, acted: 1, wave: 1, come: 99, lone: 99, enemies: [], ...over }, null);
  const quick = on({ waveTick: 200, goes: 3 });
  ok(quick.wave === 2 && quick.pace[1]! > FLAIL_PAR_FULL && quick.neat[1]! > FLAIL_PAR_FULL && quick.goes === 0, "waves: a quick wave in few throws pays over its par, to make up for a slow one");
  const late = on({ waveTick: 700, goes: 9 });
  ok(late.pace[1] === 0 && late.neat[1] === 0, "waves: a slow one in many throws pays nothing");
  ok(on({ wave: 5, waveTick: 300 }).ended === 1, "waves: the last one cleared is the win");
  ok(on({ wave: 5, waveTick: 300, enemies: [foe(MINE, 60, 100)] }).ended === 1, "waves: whatever mines are left");
  ok(on({ wave: 5, waveTick: 4000, enemies: [foe(BOSS, 195, 100)] }).ended === 0, "waves: the boss must be wrecked");
  ok(flailThrowStep({ ...s, acted: 1, tick: FLAIL_RUN_TICKS - 1, enemies: [far] }, null).ended === 3, "time: over at 75 seconds");
}

/* 4. What is dealt. */
ok(FLAIL_REV_DEALT === FLAIL_REV_THROW && LIVE_BANDS.flail.rev === 3 && LIVE_BANDS.flail.std!.rev === 3, "flailRev 3 is the stamp dealt and the live score's");
{
  const was = setDealPin("flailPreThrow", true);
  const two = generateFlail(77, "hard");
  setDealPin("flailPreThrow", was);
  const wasFirst = setDealPin("newGamesPrePolish", true);
  const one = generateFlail(77, "hard");
  setDealPin("newGamesPrePolish", wasFirst);
  ok(two.flailRev === 2 && FLAIL_DEALS.hard.includes(two.seed) && one.flailRev === 1 && generateFlail(77, "hard").flailRev === 3, "behind their pins flailRev 2 and 1 are dealt as they were");
  ok([1, 2, 3].every((rev) => flailDealOf({ type: "flail", seed: 1, flailRev: rev })) && !flailDealOf({ type: "flail", seed: 1, flailRev: 4 }), "every stamp there is can be read, an unknown one is not");
  const log = flailThrowProof(FLAIL_THROW_DEALS.normal[3]!);
  const { raw, result } = flailThrowThroughServer(FLAIL_THROW_DEALS.normal[3]!, "normal", log);
  const sum = flailRunSummary(FLAIL_THROW_DEALS.normal[3]!, raw, null, 3);
  ok(sum !== null && sum.killed === result.state.killed && (result.state as FlailThrowState).throws > 0 && flailAnyParts(result.state)!.reduce((t, p) => t + p.points, 0) === 200 && flailAnyCheckpoint(result.state).tick === result.state.tick, "the reveal's picture is drawn from the same replay");
}
for (const level of LEVELS) {
  const lv = FLAIL_THROW_LEVELS[level];
  const want = { creep: lv.creep, full: lv.full, help: lv.help, turn: lv.turn, shields: lv.shields, bossHp: lv.bossHp, armour: lv.armour.reduce((a, b) => a + b, 0), mines: lv.mines, chargers: lv.chargers };
  ok(JSON.stringify(level === "normal" ? FLAIL_THROW_NORMAL_PLAIN : FLAIL_THROW_PLAIN[level]) === JSON.stringify(want), `levels ${level}: the plain copy agrees (${JSON.stringify(want)})`);
  const waves = flailThrowPlan(7, level).waves;
  const spots = waves.flatMap((w) => w.forms.flatMap((f) => f.spots));
  const count = (k: FlailKind) => spots.filter((p) => p.kind === k).length;
  ok(waves.length === 6 && count(BOSS) === 1 && count(ARMOUR) === want.armour && count(MINE) > 0 === (lv.mines === 1) && waves.some((w) => w.loners.length > 0) === (lv.chargers === 1), `levels ${level}: six waves, the boss last, ${want.armour} armoured, and only what the level says`);
  ok(flailThrowPlan(7, level).total === spots.filter((p) => p.kind !== MINE).length + waves.reduce((n, w) => n + w.loners.length, 0), `levels ${level}: every ship but the mines counts`);
}

/* 5. The computer players (not people). */
/** No level's circler may average more than this of 200. */
const CIRCLES_MOST = 60;
const table = (await rows).flat();
const of = (level: Level, who: ThrowPlayer) => table.find((r) => r.level === level && r.who === who)!;
for (const level of LEVELS) {
  const r = (Object.keys(THROW_PLAYERS) as ThrowPlayer[]).map((who) => of(level, who));
  console.log(`  ${level}: ${r.map((q) => `${q.who} ${q.mid} (${q.low} to ${q.high})`).join(", ")}`);
  ok(r[0]!.mid <= CIRCLES_MOST && r[0]!.high <= CIRCLES_MOST, `circles ${level}: never lifting the thumb scores ${r[0]!.mid} of 200, at most ${CIRCLES_MOST}`);
  ok(r[1]!.mid < r[2]!.mid && r[2]!.mid < r[3]!.mid, `skill ${level}: careless ${r[1]!.mid} < good ${r[2]!.mid} < sharp ${r[3]!.mid}`);
}
ok(of("easy", "careless").mid >= of("normal", "careless").mid && of("normal", "careless").cleared > of("hard", "careless").cleared && of("hard", "careless").cleared > of("expert", "careless").cleared, `careless: punished more the harder the level (clears ${LEVELS.map((l) => `${of(l, "careless").cleared}%`).join(", ")})`);
ok(of("normal", "careless").mid >= 60 && of("normal", "careless").mid <= 100 && of("normal", "good").mid >= 130 && of("normal", "good").mid <= 165 && of("normal", "sharp").mid >= 185, "Normal: a beginner 60 to 100, a good player 130 to 165, a master 185 and up");
finish("flail-throw-check");
