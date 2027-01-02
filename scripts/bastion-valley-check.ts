/**
 * bastion-valley-check: Iron Wall on bastionRev 8, River Valley (22 Dec 2026; docs/gameplay/games/bastion.md stage 1,
 * docs/arcade-standard/bastion.md "bastionRev 8"). The older bastion-* checks keep the older stamps.
 *
 *  1. Rooms deal rev 8 from its proved deal; the deal pin deals rev 7 as before; the levels' mirror (gameLevels.ts) agrees.
 *  2. The proved deal: dealt seeds reach exactly 200 through the server's grade, by a run held to a person's limits; a
 *     sample, every seed with --full.
 *  3. The attack: five waves, roads that bend, cross the bridge, part and climb; the levels' step up.
 *  4. Tracks, turret and hull; no armour point twice; the reload; the cannons; the breaches.
 *  5. The bridge: a stopped leader holds the column, then it finds another way; blocking it never ends a wave.
 *  6. The end, the order at one tick, and the score; 7. the replay (deterministic, tamper-proof, whole numbers).
 *  8. Every target area is drawn where it is hit, and is big enough for a phone; 9. the words.
 */
import { withDealOptions } from "../src/lib/duel/dealEra";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { BT2_FAST_TICKS, BT2_INPUT_FIRE, BT2_INPUT_RELOAD, BT2_INPUT_TAP, BT2_RELOAD_TICKS, BT2_RUN_TICKS } from "../src/lib/arcade/bastionTank";
import {
  bastionValleyGames, valleyArmour, valleyCharge, valleyCheckpoint, valleyParts, valleyPlan, valleyRects, valleyScore, valleyStruck, valleyTankCount, valleyTankRects,
  BASTION_REV_VALLEY, ROAD_BRIDGE, ROAD_CROSS, ROAD_HILL, ROAD_WEST, VALLEY, VALLEY_BRIDGE_AT, VALLEY_JUNCTION_AT, VALLEY_KINDS, VALLEY_LENGTH, VALLEY_LEVELS, VALLEY_LEVELS_V10, VALLEY_ROUTES,
  VALLEY_HEAVY, VALLEY_MEDIUM, VALLEY_SCOUT,
  type ValleyState, type ValleyTank,
} from "../src/lib/arcade/bastionValley";
import { setFieldArtForShots } from "../src/lib/arcade/bastionField.renderer";
import { bastionOutcome, paintBastionFinish } from "../src/lib/arcade/bastionFinish.renderer";
import { drawValley, paintValleyTank, valleySummaryRows } from "../src/lib/arcade/bastionValley.renderer";
import { generateBastion, pinBastionPreValley } from "../src/lib/duel/arcade.server";
import { BASTION_V8_DEAL } from "../src/lib/duel/bastionDealV8.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { ACTION_LEVELS, graded } from "./action-gameplay-lib";
import { PROOF_HANDS, valleyRun } from "./bastion-valley-oracle";
import { valleyGraded, valleyPuzzle } from "./bastion-valley-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}
const FP = 256;

/* 1. Rooms and levels. */
for (const level of ACTION_LEVELS) {
  const p = withDealOptions({ pins: ["actionPreFeel"] }, () => generateBastion(level));
  const deal = BASTION_V8_DEAL[level];
  ok(p.bastionRev === BASTION_REV_VALLEY && deal.includes(p.seed), `rooms: ${level} with actionPreFeel pinned, deals bastionRev 8 from its proved deal`);
  ok(deal.length >= 150 && new Set(deal).size === deal.length, `deal: ${level} keeps at least 150 distinct seeds (${deal.length})`);
  const m = gameLevelSettings<Record<string, number>>("bastion", level);
  // The display copy is the live stamp's (bastionRev 10 since 2 Jan 2027).
  const live = VALLEY_LEVELS_V10[level];
  const roads = new Set(live.waves.flat().flatMap((f) => f.roads)).size;
  const heavies = live.waves.flat().flatMap((f) => f.kinds).filter((k) => k === VALLEY_HEAVY).length;
  const sim = { roads, tanks: valleyTankCount(level, 10), lastWave: live.waves[4]!.flatMap((f) => f.kinds).length, armour: valleyArmour(level, 10), heavies, pace: live.pace, zoneW: live.zoneW, charge: live.charge };
  ok(level === "normal" ? !m : JSON.stringify(m) === JSON.stringify(sim), `levels: ${level}'s mirror in gameLevels.ts is the sim's (${JSON.stringify(sim)})`);
}
pinBastionPreValley(true);
ok(ACTION_LEVELS.every((l) => generateBastion(l).bastionRev === 7), "rooms: with bastionPreValley pinned, bastionRev 7 is dealt");
pinBastionPreValley(false);

/* 2. The proved deal. */
for (const level of ACTION_LEVELS) {
  const seeds = BASTION_V8_DEAL[level].filter((_, i) => FULL || i % 25 === 0);
  let at200 = 0;
  let human = 0;
  for (const seed of seeds) {
    const { events } = valleyRun(seed, level, PROOF_HANDS);
    const g = valleyGraded(seed, level, events);
    if (g.score === 200 && !g.flagged && g.state.health === VALLEY.health && g.state.kills === valleyTankCount(level)) at200++;
    const shots = events.filter((e) => e.k === BT2_INPUT_FIRE);
    if (shots.every((e, i) => i === 0 || e.t - shots[i - 1]!.t >= PROOF_HANDS.shot)) human++;
  }
  ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} seeds reach 200 through the server's grade`);
  ok(human === seeds.length, `deal: ${level}: never two shots within ${PROOF_HANDS.shot} ticks`);
}

/* 3. The attack. */
{
  const tanks = ACTION_LEVELS.map(valleyTankCount);
  const armour = ACTION_LEVELS.map(valleyArmour);
  const up = (a: readonly number[]) => a.every((v, i) => i === 0 || v > a[i - 1]!);
  ok(up(tanks) && up(armour) && up(ACTION_LEVELS.map((l) => VALLEY_LEVELS[l].pace)) && up(ACTION_LEVELS.map((l) => -VALLEY_LEVELS[l].zoneW)) && up(ACTION_LEVELS.map((l) => -VALLEY_LEVELS[l].charge)), `levels: more and faster tanks, a tighter reload and a shorter warning each level up (${tanks.join(", ")} tanks)`);
  for (const level of ACTION_LEVELS) {
    let same = true;
    let whole = true;
    for (const seed of BASTION_V8_DEAL[level]) {
      const plan = valleyPlan(seed, level);
      if (plan.length !== valleyTankCount(level) || plan.reduce((a, p) => a + VALLEY_KINDS.armour[p.kind]!, 0) !== valleyArmour(level)) same = false;
      if (new Set(plan.map((p) => p.wave)).size !== 5 || !plan.every((p, i) => i === 0 || p.spawn >= plan[i - 1]!.spawn) || !plan.every((p) => (p.first > 0) === (VALLEY_KINDS.shot[p.kind]! > 0))) whole = false;
    }
    ok(same, `attack: ${level}: every deal sends the level's whole force`);
    ok(whole, `attack: ${level}: five waves in order; every Medium and Heavy has a cannon and no Scout does`);
    const kinds = new Set(VALLEY_LEVELS[level].waves.flat().flatMap((f) => f.kinds));
    ok(kinds.size === 3, `attack: ${level}: Scouts, Mediums and Heavies all come`);
  }
  const turns = VALLEY_ROUTES.map((r) => r.slice(2).filter((n, i) => Math.sign(n[0] - r[i + 1]![0]) !== Math.sign(r[i + 1]![0] - r[i]![0])).length);
  ok(turns.every((n) => n >= 1) || VALLEY_ROUTES.every((r) => new Set(r.slice(1).map((n, i) => Math.round(((n[0] - r[i]![0]) / (r[i]![1] - n[1])) * 10))).size > 2), "map: every road bends");
  ok(VALLEY_ROUTES[ROAD_HILL]!.some((n) => n[2] > 0) && VALLEY_LENGTH[ROAD_WEST]! < VALLEY_LENGTH[ROAD_BRIDGE]! && VALLEY_LENGTH[ROAD_WEST]! < VALLEY_LENGTH[ROAD_HILL]!, "map: the hillside road climbs, and the west road is the short way in");
  ok(JSON.stringify(VALLEY_ROUTES[ROAD_BRIDGE]!.slice(0, 2)) === JSON.stringify(VALLEY_ROUTES[ROAD_HILL]!.slice(0, 2)) && VALLEY_BRIDGE_AT[0] > VALLEY_JUNCTION_AT, "map: the bridge and hillside roads part at the junction before the bridge");
  const far = valleyRects(VALLEY_MEDIUM, ROAD_WEST, 0);
  const side = Math.max(...Array.from({ length: 60 }, (_, i) => valleyRects(VALLEY_MEDIUM, ROAD_HILL, Math.floor((VALLEY_LENGTH[ROAD_HILL]! * FP * i) / 60)).side));
  const front = Math.min(...Array.from({ length: 60 }, (_, i) => valleyRects(VALLEY_MEDIUM, ROAD_BRIDGE, Math.floor((VALLEY_LENGTH[ROAD_BRIDGE]! * FP * i) / 60)).side));
  ok(side > 200 && front < 80 && far.size > 128, `map: tanks turn side-on through bends (${front} to ${side} of 256)`);
}

/* 4. The rules, on set pieces. */
const game = bastionValleyGames.normal;
const quiet: ValleyState = { ...game.init(1), tick: 200, nextSpawn: 999 };
const tank = (over: Partial<ValleyTank> = {}): ValleyTank => ({ i: 0, kind: VALLEY_MEDIUM, road: ROAD_WEST, d: 300 * FP, v: 318, hp: 3, tracks: 1, gun: 1, fireAt: 9_999, wait: 0, way: 0, off: 0, turned: 0, flash: 0, ...over });
const field = (...tanks: ValleyTank[]): ValleyState => ({ ...quiet, tanks, acted: 1 });
const step = (s: ValleyState, n: number, input: Partial<ArcadeInputEvent> | null = null) => {
  let q = s;
  for (let i = 0; i < n; i++) q = game.step(q, i === 0 && input ? ({ t: q.tick + 1, k: 0, a: 0, b: 0, c: 0, d: 0, ...input } as ArcadeInputEvent) : null);
  return q;
};
type Part = "tracks" | "hull" | "turret";
/** A shell landing now on a part. */
const hit = (s: ValleyState, i: number, part: Part): ValleyState => {
  const next = step(s, 1);
  const r = valleyTankRects((next.tanks.find((t) => t.i === i) ?? s.tanks.find((t) => t.i === i))!)[part];
  return game.step({ ...s, shells: [{ x: (r[0] + r[2]) >> 1, y: (r[1] + r[3]) >> 1, from: s.tick - 20, at: s.tick + 1 }] }, null);
};
{
  const s = field(tank());
  const tracks = hit(s, 0, "tracks");
  ok(tracks.tanks[0]!.tracks === 0 && tracks.tanks[0]!.hp === 3 && tracks.destroyedHp === 0 && tracks.cut === 1, "tracks: cut, with no armour taken");
  ok(step(tracks, 120).tanks[0]!.d === tracks.tanks[0]!.d, "tracks: the tank never moves again");
  const armed = step({ ...tracks, tanks: [{ ...tracks.tanks[0]!, fireAt: tracks.tick + 5 }] }, 6);
  ok(armed.health === VALLEY.health - VALLEY_KINDS.shot[VALLEY_MEDIUM]!, "tracks: its cannon still fires on the wall");
  const again = hit(tracks, 0, "tracks");
  ok(again.tanks[0]!.hp === 2 && again.destroyedHp === 1 && again.cut === 1, "tracks: a second hit goes to the hull, and is no second cut");
  const turret = hit(s, 0, "turret");
  ok(turret.tanks[0]!.gun === 0 && turret.destroyedHp === 0 && turret.silenced === 1 && step(turret, 60).tanks[0]!.d > turret.tanks[0]!.d, "turret: out for good with no armour taken, and the tank drives on");
  const muzzled = step({ ...turret, tanks: [{ ...turret.tanks[0]!, fireAt: turret.tick + 5 }] }, 30);
  ok(muzzled.health === VALLEY.health && valleyCharge(muzzled, muzzled.tanks[0]!) === 0, "turret: it never fires again");
  let hull = s;
  for (let n = 0; n < 3; n++) hull = hit(hull, 0, "hull");
  ok(hull.tanks.length === 0 && hull.kills === 1 && hull.destroyedHp === 3, "hull: three hits destroy a Medium for its three armour");
  ok(hit(field(tank({ kind: VALLEY_SCOUT, hp: 1, gun: 0 })), 0, "turret").kills === 1, "hull: a Scout has no cannon, so its turret counts as hull");
  // Two shells on the last point, on one tick: one point of armour.
  const r = valleyTankRects(step(field(tank({ hp: 1 })), 1).tanks[0]!).hull;
  const shell = { x: (r[0] + r[2]) >> 1, y: (r[1] + r[3]) >> 1, from: 180, at: 201 };
  const twice = game.step({ ...field(tank({ hp: 1 })), shells: [shell, { ...shell }] }, null);
  ok(twice.destroyedHp === 1 && twice.kills === 1, "armour: two shells on the last point score it once");
  // The nearer tank is in front.
  const pair = field(tank({ i: 1, d: 300 * FP }), tank({ i: 2, d: 330 * FP }));
  const near = valleyTankRects(pair.tanks[1]!).hull;
  ok(valleyStruck(pair, (near[0] + near[2]) >> 1, (near[1] + near[3]) >> 1)!.tank.i === 2, "a shell strikes the nearer of two overlapping tanks, so a Heavy shields what is behind it");
  ok(hit(s, 0, "hull").tanks[0]!.d === step(s, 1).tanks[0]!.d, "hull: a hit tank keeps moving");
}
{
  // The magazine and the reload.
  const open = field(tank({ d: 0, v: 0 }));
  let s = open;
  let fired = 0;
  for (let n = 0; n < 5; n++) {
    s = step(s, 1, { k: BT2_INPUT_FIRE, a: 200, b: 300 });
    fired += 1;
    if (n < 4) s = step(s, 20);
  }
  ok(fired === 5 && s.shots === 5 && s.mag === 0 && s.reloadAt === s.tick && s.reloadEnd === s.tick + BT2_RELOAD_TICKS && BT2_RELOAD_TICKS === 120, "gun: five shells, then it reloads by itself in 2 s");
  const zone = (s.zone + 40) * 0.12;
  const good = step(step(s, Math.ceil(zone) - 1), 1, { k: BT2_INPUT_TAP });
  ok(good.fast === 1 && good.reloadEnd === s.reloadAt + BT2_FAST_TICKS && BT2_FAST_TICKS === 60, "reload: a tap in the green makes it 1 s");
  const early = step(step(s, 1), 1, { k: BT2_INPUT_TAP });
  ok(early.fast === 0 && early.reloadTap === 2 && early.reloadEnd === s.reloadEnd, "reload: a missed tap is the normal reload, with no jam");
  ok(step(early, 10, { k: BT2_INPUT_TAP }).fast === 0, "reload: one tap a reload");
  ok(step(step(open, 1, { k: BT2_INPUT_FIRE, a: 200, b: 300 }), 1, { k: BT2_INPUT_RELOAD }).reloadAt > 0 && step(open, 1, { k: BT2_INPUT_RELOAD }).reloadAt < 0, "reload: early with a shell gone, never on a full magazine");
}
{
  // Cannons charge in sight before they fire.
  const s = field(tank({ kind: VALLEY_HEAVY, hp: 6, v: 0, fireAt: 200 + VALLEY_LEVELS.normal.charge }));
  let charges = 0;
  let q = s;
  while (q.health === VALLEY.health) {
    q = step(q, 1);
    if (q.health === VALLEY.health && valleyCharge(q, q.tanks[0]!) > 0) charges += 1;
  }
  ok(charges >= VALLEY_LEVELS.normal.charge - 3 && q.health === VALLEY.health - VALLEY_KINDS.shot[VALLEY_HEAVY]!, `cannon: ${charges} ticks of warning before a Heavy's shot`);
  ok(ACTION_LEVELS.every((l) => VALLEY_LEVELS[l].charge >= 120 && VALLEY_LEVELS[l].refire > VALLEY_LEVELS[l].charge), "cannon: at least 2 s of warning at every level");
  for (const kind of [VALLEY_SCOUT, VALLEY_MEDIUM, VALLEY_HEAVY]) {
    const end = step(field(tank({ kind, d: VALLEY_LENGTH[ROAD_WEST]! * FP - 10 })), 1);
    ok(end.health === VALLEY.health - VALLEY_KINDS.breach[kind]! && end.breached === 1 && end.tanks.length === 0 && end.destroyedHp === 0, `breach: tank type ${kind} costs the base ${VALLEY_KINDS.breach[kind]}, once`);
  }
}

/* 5. The bridge. */
{
  const at = ((VALLEY_BRIDGE_AT[0] + VALLEY_BRIDGE_AT[1]) >> 1) * FP;
  const lead = tank({ i: 1, kind: VALLEY_HEAVY, hp: 6, road: ROAD_BRIDGE, d: at, tracks: 0, gun: 0 });
  const column = [2, 3, 4].map((i, n) => tank({ i, kind: VALLEY_SCOUT, hp: 1, gun: 0, road: ROAD_BRIDGE, d: at - (100 + 90 * n) * FP, v: 480 }));
  let s: ValleyState = field(lead, ...column);
  s = step(s, 200);
  ok(s.tanks.length === 4 && s.tanks.every((t) => t.i === 1 || t.d < at) && s.diverted === 0, "bridge: a stopped leader holds the column up");
  s = step(s, 80);
  ok(s.diverted > 0, `bridge: after ${VALLEY.divert} ticks held up, the column turns for another way`);
  let hill = 0;
  for (let i = 0; i < 1_500 && s.ended === 0; i++) {
    s = step(s, 1);
    hill = Math.max(hill, s.tanks.filter((t) => t.road === ROAD_HILL).length);
  }
  ok(hill > 0 && s.breached === 3, `bridge: the held-up tanks go round by the hillside road and reach the wall (${s.breached} of 3)`);
  // A whole attack with every tank stopped the moment it is on the bridge, and nothing else done.
  let least = 1;
  for (const level of ["normal", "hard", "expert"] as const)
    for (const seed of BASTION_V8_DEAL[level].slice(0, 12)) {
      const g = bastionValleyGames[level];
      let q = g.init(seed);
      const seen = new Set<number>();
      const waves = new Set<number>();
      const plan = valleyPlan(seed, level);
      while (q.tick < BT2_RUN_TICKS - 1 && !g.isOver(q)) {
        q = g.step({ ...q, health: VALLEY.health }, null);
        for (const t of q.tanks) if (t.road === ROAD_BRIDGE && t.d >= VALLEY_BRIDGE_AT[0] * FP && t.d <= VALLEY_BRIDGE_AT[1] * FP && !waves.has(plan[t.i]!.wave)) {
          waves.add(plan[t.i]!.wave);
          t.tracks = 0;
        }
        q.through.forEach((i) => seen.add(plan[i]!.wave));
      }
      least = Math.min(least, q.through.length / plan.filter((p) => p.wave < 4).length);
    }
  ok(least >= 0.6, `bridge: stopping the first tank on it in every wave still leaves most of the attack getting through (at least ${Math.round(least * 100)} per cent of waves 1 to 4)`);
  void ROAD_CROSS;
}

/* 6. The end, the order at one tick, and the score. */
{
  const all = valleyArmour("normal");
  const at = (over: Partial<ValleyState>) => valleyScore({ ...quiet, acted: 1, ended: 1, ...over });
  ok(at({ destroyedHp: all }) === 200 && at({ destroyedHp: all, health: 50 }) === 175 && at({ destroyedHp: 0 }) === 50, "score: armour 150 and base health 50, each its own share");
  ok(at({ destroyedHp: all, health: 0, ended: 2 }) === 150 && at({ destroyedHp: 10, health: 0, ended: 2 }) === Math.floor((150 * 10) / all), "score: a fallen base keeps its armour points and no more");
  ok(valleyScore({ ...quiet, acted: 1, ended: 0, destroyedHp: 0 }) === 1 && valleyScore({ ...quiet, acted: 0, ended: 1 }) === 0, "score: health counts only once the waves are survived; an untouched run is 0");
  ok(valleyParts({ ...quiet, acted: 1, ended: 1, cut: 9, silenced: 9, fast: 20 }).length === 2, "score: disables and fast reloads score nothing");
  for (const level of ACTION_LEVELS) {
    let idle = bastionValleyGames[level].init(BASTION_V8_DEAL[level][0]!);
    while (!game.isOver(idle)) idle = bastionValleyGames[level].step(idle, null);
    ok(idle.ended === 2 && idle.health === 0 && game.score(idle) === 0, `end: ${level}: undefended, the base falls (${(idle.tick / 60).toFixed(0)} s)`);
  }
  // One tick: the shell lands before the breach and before the cannon.
  const brink = tank({ kind: VALLEY_SCOUT, hp: 1, gun: 0, d: VALLEY_LENGTH[ROAD_WEST]! * FP - 10 });
  const saved = hit({ ...field(brink), tick: 200 }, 0, "hull");
  ok(saved.breached === 0 && saved.kills === 1 && saved.health === VALLEY.health, "order: a shell landing as a tank reaches the wall destroys it first");
  const gunner = hit(field(tank({ fireAt: 201 })), 0, "turret");
  ok(gunner.health === VALLEY.health && gunner.silenced === 1, "order: a turret knocked out as it fires doesn't fire");
  const last = hit(field(tank({ hp: 1 })), 0, "hull");
  ok(last.ended === 3 && valleyScore({ ...last, destroyedHp: all }) === 200, "end: the last tank destroyed ends the run");
  // The buzzer: shells in the air land, the base is safe.
  const late: ValleyState = { ...field(tank({ hp: 1, v: 0 })), tick: BT2_RUN_TICKS - 1 };
  const r = valleyTankRects(late.tanks[0]!).hull;
  const buzzer = game.step({ ...late, shells: [{ x: (r[0] + r[2]) >> 1, y: (r[1] + r[3]) >> 1, from: late.tick - 2, at: late.tick + 20 }] }, null);
  ok(buzzer.ended === 1 && buzzer.kills === 1 && buzzer.shells.length === 0 && game.step(buzzer, null) === buzzer, "end: a shell in the air at 60 seconds still lands, and nothing after it counts");
}

/* 7. The replay. */
for (const level of ACTION_LEVELS) {
  const seed = BASTION_V8_DEAL[level][3]!;
  let x = 9;
  const rand = () => ((x = (x * 16_807) % 2_147_483_647) / 2_147_483_647);
  const { events } = valleyRun(seed, level, { shot: 60, see: 40, aim: 8, slip: 0.3, parts: true, reckon: 60 }, rand);
  const a = valleyGraded(seed, level, events);
  const b = valleyGraded(seed, level, events);
  ok(a.raw === b.raw && !a.flagged && a.score === valleyScore(a.state), `replay: ${level}: a rough run replays the same (${a.score})`);
  const f = a.raw.split("|");
  const claim = [f[0], String(a.score === 200 ? 199 : 200), ...f.slice(2)].join("|");
  ok(graded(valleyPuzzle(seed, level), claim).flagged && graded(valleyPuzzle(seed, level), claim).score === a.score, `replay: ${level}: a claimed score the replay doesn't give is flagged and recomputed`);
  ok(graded(valleyPuzzle(seed, level), [f[0], f[1], f[2]!.split(",").slice(1).join(","), ...f.slice(3)].join("|")).flagged, `replay: ${level}: a log with a shot taken out is flagged`);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = bastionValleyGames[level].init(seed);
  let whole = true;
  while (!game.isOver(s)) {
    s = bastionValleyGames[level].step(s, at.get(s.tick + 1) ?? null);
    if (!s.tanks.every((t) => [t.d, t.v, t.hp, t.off, ...valleyTankRects(t).hull].every(Number.isInteger))) whole = false;
  }
  ok(whole && s.destroyedHp <= valleyArmour(level) && s.kills + s.breached + s.tanks.length === s.nextSpawn, `replay: ${level}: whole numbers, every tank accounted for, never more armour than was sent`);
  ok(valleySummaryRows(s).length === 6 && Number(a.extra["health"]) === s.health && Number(a.extra["part_core"]) === valleyParts(s)[0]!.points, `replay: ${level}: the reveal reads the run's own numbers`);
}
ok(valleyCheckpoint(field(tank())).checksum !== valleyCheckpoint(field(tank({ tracks: 0 }))).checksum, "replay: broken parts are in the checkpoint");

/* 8. The art: each area painted on its own rectangle, and big enough. */
{
  Object.defineProperty(globalThis, "document", { configurable: true, value: { documentElement: { dataset: {} }, createElement: () => createCanvas(1, 1) } });
  const [W, H] = [390, 720];
  let worst = 0;
  let n = 0;
  let smallest = 99;
  for (const kind of [VALLEY_SCOUT, VALLEY_MEDIUM, VALLEY_HEAVY])
    for (const road of [ROAD_BRIDGE, ROAD_HILL, ROAD_WEST, ROAD_CROSS])
      for (let i = 0; i <= 12; i++) {
        const r = valleyRects(kind, road, Math.floor((VALLEY_LENGTH[road]! * FP * i) / 12));
        smallest = Math.min(smallest, r.tracks[3] - r.tracks[1], r.hull[3] - r.hull[1], r.turret[3] - r.turret[1]);
        if (r.hull[0] < 4 || r.hull[2] > W - 4) continue;
        const canvas = createCanvas(W, H);
        paintValleyTank(canvas.getContext("2d") as unknown as CanvasRenderingContext2D, r, kind, { tracks: 1, gun: 1, armed: kind > 0, flash: 0 });
        const data = (canvas.getContext("2d").getImageData(0, 0, W, H) as { data: Uint8ClampedArray }).data;
        // Every row of each area: its painted span against its rectangle (rounded corners cut a row or two).
        for (const [part, rect] of [["tracks", r.tracks], ["hull", r.hull], ["turret", r.turret]] as const) {
          let lo = W;
          let hi = 0;
          let top = H;
          let low = 0;
          for (let y = rect[1]; y < rect[3]; y++)
            for (let x = 0; x < W; x++)
              if (data[(y * W + x) * 4 + 3]! > 120) {
                lo = Math.min(lo, x);
                hi = Math.max(hi, x + 1);
                top = Math.min(top, y);
                low = Math.max(low, y + 1);
              }
          n++;
          const off = Math.max(Math.abs(lo - rect[0]), Math.abs(hi - rect[2]), Math.abs(top - rect[1]), Math.abs(low - rect[3]));
          if (off > worst) worst = off;
          void part;
        }
      }
  ok(n > 200 && worst <= 2, `art: tracks, hull and turret are painted within 2 px of the area that is hit (${n} areas, worst ${worst} px)`);
  ok(smallest >= 9, `art: no target area is ever under 9 px high (${smallest})`);
  // A whole frame draws, in play and at the end, at every level.
  let drawn = 0;
  for (const level of ACTION_LEVELS) {
    const g = bastionValleyGames[level];
    let s = g.init(BASTION_V8_DEAL[level][0]!);
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
    while (!g.isOver(s)) {
      s = g.step(s, s.tick % 90 === 0 ? { t: s.tick + 1, k: BT2_INPUT_FIRE, a: 200, b: 300, c: 0, d: 0 } : null);
      if (s.tick % 200 === 0 || g.isOver(s)) {
        drawValley(ctx, s, { width: W, height: H });
        drawn++;
      }
    }
  }
  ok(drawn > 8, `art: ${drawn} whole frames drawn, end cards included`);
  // The same with the signed look's pictures (public/action/bastion), whole and broken: what is painted is what is hit.
  for (const name of ["field", "kit", "gun", "breach"] as const) setFieldArtForShots(name, await loadImage(`public/action/bastion/${name}.webp`));
  let pictured = 0;
  let off = 0;
  let where = "";
  for (const kind of [VALLEY_SCOUT, VALLEY_MEDIUM, VALLEY_HEAVY])
    for (const road of [ROAD_BRIDGE, ROAD_HILL, ROAD_WEST, ROAD_CROSS])
      for (const [tracks, gun] of [[1, 1], [0, 1], [1, 0]] as const)
        for (let i = 0; i <= 12; i += 2) {
          const r = valleyRects(kind, road, Math.floor((VALLEY_LENGTH[road]! * FP * i) / 12));
          if (r.hull[0] < 4 || r.hull[2] > W - 4) continue;
          const canvas = createCanvas(W, H);
          paintValleyTank(canvas.getContext("2d") as unknown as CanvasRenderingContext2D, r, kind, { tracks, gun, armed: kind > 0, flash: 0 });
          const data = (canvas.getContext("2d").getImageData(0, 0, W, H) as { data: Uint8ClampedArray }).data;
          for (const [part, y0, y1, x0, x1] of [["body", r.hull[1], r.ground, r.hull[0], r.hull[2]], ["turret", r.turret[1], r.turret[3], r.turret[0], r.turret[2]]] as const) {
            let [lo, hi, top, low] = [W, 0, H, 0];
            for (let y = 0; y < H; y++)
              for (let x = 0; x < W; x++)
                if (data[(y * W + x) * 4 + 3]! > 120 && (part === "body" ? y >= y0 : y < y1)) [lo, hi, top, low] = [Math.min(lo, x), Math.max(hi, x + 1), Math.min(top, y), Math.max(low, y + 1)];
            pictured++;
            const miss = Math.max(Math.abs(lo - x0), Math.abs(hi - x1), Math.abs(top - y0), Math.abs(low - y1));
            if (miss > off) [off, where] = [miss, `${part} kind ${kind} road ${road} step ${i} tracks ${tracks} gun ${gun}`];
          }
        }
  ok(pictured > 200 && off <= 2, `art: the pictures fill the areas that are hit to 2 px, whole and broken (${pictured} areas, worst ${off} px ${where})`);
  // Whole frames and both finishes draw with the pictures.
  for (const fire of [true, false]) {
    const g = bastionValleyGames.normal;
    let s = g.init(BASTION_V8_DEAL.normal[0]!);
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
    while (!g.isOver(s)) {
      s = g.step(s, fire && s.tick % 40 === 0 && s.tanks[0] ? { t: s.tick + 1, k: BT2_INPUT_FIRE, a: valleyTankRects(s.tanks[0]).cx, b: valleyTankRects(s.tanks[0]).hull[1] + 4, c: 0, d: 0 } : null);
      if (s.tick % 150 === 0 || g.isOver(s)) drawValley(ctx, s, { width: W, height: H });
    }
    const before = JSON.stringify(s);
    for (const at of [0, 400, 900, 1600, 3300]) paintBastionFinish(ctx, s, at % 800 ? { result: "win" } : bastionOutcome(s), at, { tanks: s.tanks.map((t) => ({ r: valleyTankRects(t), kind: t.kind, i: t.i, at: 0 })), sites: [], still: at === 3300 });
    ok(JSON.stringify(s) === before, "finish: it reads the ended state and changes nothing");
  }
  for (const name of ["field", "kit", "gun", "breach"] as const) setFieldArtForShots(name, null);
  ok(bastionOutcome({ ended: 2 }).result === "loss" && [1, 3].every((ended) => bastionOutcome({ ended }).result === "win"), "finish: the base down is the breach; anything else that ends the run held the wall");
  Reflect.deleteProperty(globalThis, "document");
}

/* 9. The words. */
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.bastion);
  ok(!/overcharge|drone|weak spot|\bjam|battle smoke/i.test(help), "words: the help names nothing the stamp dropped");
  ok(["racks", "urret", "hull", "bridge", "hillside", "health", "Space", "Swipe down"].every((w) => help.includes(w)), "words: the help explains the parts, the roads, the base and the controls");
}

for (const f of failures) console.log(`FAIL ${f}`);
console.log(`bastion-valley-check: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
