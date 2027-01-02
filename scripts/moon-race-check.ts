/**
 * moon-race-check: Moon Climb on ricoRev 9, the race to the summit (22 Dec 2026; docs/gameplay/games/ricochet.md,
 * docs/arcade-standard/ricochet.md "ricoRev 9"). The older stamps keep their own checks.
 *
 *  1. Rooms deal rev 9 from its proved deal; the deal pin deals rev 8 as before; the levels, the help and the display copy.
 *  2. The proved deal: every surface, a ledge, a lantern and a shuriken on the tower, and exactly 200 through the server's
 *     grade at a thumb's pace, unflagged (a sample; every seed with CHECKS_FULL=1 or --full).
 *  3. The jumps: the crouch builds, stops at full and then only height is lost; power follows the crouch; one second jump a leap.
 *  4. The surfaces: ice, moss, vines, ledges; a quick leap and a full crouch each win time somewhere.
 *  5. The lanterns: safe, steady, a kick either way at a full crouch's power, back at its place after.
 *  6. Hazards and the end: knock-down, stun, protection, nobody out, the high point kept; the summit against a blade and
 *     on the last tick.
 *  7. Scoring: 150 + 50, unfinished under 150, nothing for rides, and the time left is the verified finish time.
 *  8. The replay is deterministic and tamper-proof, and the state stays in whole numbers.
 *  9. The picture: the crouched box is the one the hazards hit, its feet still; the reveal's figures; the strip's reading.
 */
import { withDealOptions } from "../src/lib/duel/dealEra";
import { createCanvas } from "@napi-rs/canvas";
import {
  moonCheckpoint, moonFullM, moonSkyAt, NINJA_BODY, NINJA_INPUT_TAP, NINJA_RUN_TICKS, MODE_CLING, MODE_FLIGHT, MODE_RIDE, MODE_STUN, SURF_ICE, SURF_MOSS, SURF_STONE,
} from "../src/lib/arcade/ricochetNinja";
import {
  MOON_RACE_LEVELS, MOON_RACE_STD_SPEC, MOON_REV_RACE, MOON_TALL_LEVELS, moonRaceBody, moonRaceGames, moonRaceInit, moonRaceMetres, moonRaceRise, moonRaceScore, moonRaceShare, moonRaceStdParts, moonRaceStep, moonRaceSummitM,
  moonRaceSurface, moonRaceTower, MR, SURF_VINE, type MoonRaceState,
} from "../src/lib/arcade/moonRace";
import { generateRicochet, pinRicoPreRace } from "../src/lib/duel/arcade.server";
import { MOON_V9_DEAL } from "../src/lib/duel/moonDealV9.server";
import { MOON_V10_DEAL } from "../src/lib/duel/moonDealV10.server";
import { decodeMoonRun, replayMoonRun } from "../src/lib/duel/ricochet";
import { moonRunSummary } from "../src/lib/duel/moonSummary";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { RICOCHET_NORMAL } from "../src/lib/levels/pictures/retro-action/ricochet";
import { COURSE_GHOSTS } from "../src/lib/live/courseGhosts";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { moonRacePlan } from "./moon-race-oracle";
import { moonRaceProof, moonRaceWhole } from "./moon-race-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}
const press = (s: MoonRaceState, b = 1, a = 0) => ({ t: s.tick + 1, k: NINJA_INPUT_TAP, a, b, c: 0, d: 0 });
/** A bare tower (no blades, shurikens, patches, ledges or lanterns) with what a proof needs put in. */
const bare = (add: Partial<MoonRaceState["tower"]> = {}, over: Partial<MoonRaceState> = {}): MoonRaceState => {
  const s = moonRaceInit(1, "normal");
  const tower = { ...s.tower, katanas: [], shurikens: [], patches: [], ledges: [], sky: [], ...add };
  return { ...s, acted: 1, tower, gotSky: tower.sky.map(() => 0), ...over, race: { ...s.race, back: tower.sky.map(() => 0), ...over.race } };
};
/** Up the left wall, `px` above the floor. */
const up = (px: number) => ({ y: NINJA_BODY.start + px * 256, best: NINJA_BODY.start + px * 256 });
const wait = (s: MoonRaceState, n: number): MoonRaceState => {
  for (let i = 0; i < n; i++) s = moonRaceStep(s, null);
  return s;
};
const tap = (s: MoonRaceState, a = 0): MoonRaceState => moonRaceStep(moonRaceStep(s, press(s, 1, a)), press({ ...s, tick: s.tick + 1 }, -1));
const until = (s: MoonRaceState, f: (s: MoonRaceState) => boolean): MoonRaceState => {
  while (!f(s) && !s.ended) s = moonRaceStep(s, null);
  return s;
};
const px = (v: number) => v / 256;

/* 1. Rooms, levels, help. */
ok(MOON_REV_RACE === 9, "stamp: the race is ricoRev 9");
for (const level of ACTION_LEVELS) {
  const p = withDealOptions({ pins: ["actionPreFeel"] }, () => generateRicochet(level === "normal" ? undefined : level));
  ok(p.ricoRev === 10 && MOON_V10_DEAL[level].includes(p.seed), `rooms: ${level} with actionPreFeel pinned, deals ricoRev 10 from its proved deal`);
  ok(MOON_V9_DEAL[level].length >= 100 && new Set(MOON_V9_DEAL[level]).size === MOON_V9_DEAL[level].length, `deal: ${level} keeps at least 100 different seeds (${MOON_V9_DEAL[level].length})`);
  // The display copy is the live stamp's (ricoRev 12 since 2 Jan 2027; its blades' gap is the one at the top of the tower).
  const cfg = MOON_TALL_LEVELS[level];
  const shown = gameLevelSettings<Record<string, number>>("ricochet", level) ?? { ...RICOCHET_NORMAL, targetS: 4400 / 60, knockM: 7 };
  const patches = cfg.mix[1] + cfg.mix[2] + cfg.mix[3];
  ok(
    shown["summitM"] === cfg.summit / 40 && shown["targetS"] === cfg.target / 60 && shown["bladeGapPx"] === cfg.bladeTop![0] && shown["knockM"] === cfg.knock / 40 && shown["lanterns"] === cfg.chain && Math.abs(shown["ice"]! - cfg.mix[1] / patches) < 0.01,
    `levels: ${level}: gameLevels.ts mirrors MOON_TALL_LEVELS`,
  );
}
pinRicoPreRace(true);
ok(generateRicochet().ricoRev === 8, "rooms: with ricoPreRace pinned, ricoRev 8 is dealt");
pinRicoPreRace(false);
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.ricochet);
  ok(!/overcharge|scroll|flow/i.test(help), "help: no Overcharge, scrolls or flow");
  for (const word of ["crouch", "Ice", "Moss", "Vines", "Ledges", "lantern", "summit", "550 m", "525 m", "490 m", "480 m"]) ok(help.includes(word), `help: says "${word}"`);
}

/* 2. The proved deal. */
for (const level of ACTION_LEVELS) {
  const all = MOON_V9_DEAL[level];
  ok(all.every((seed) => moonRaceWhole(seed, level)), `deal: ${level}: every tower has ice, moss, vines, a ledge, a lantern and a shuriken`);
  const seeds = all.filter((_, i) => FULL || i % 25 === 0);
  let good = 0;
  let least = NINJA_RUN_TICKS;
  for (const seed of seeds) {
    const plan = moonRacePlan(seed, level, 40);
    const r = moonRaceProof(seed, level, plan.events);
    const gaps = plan.events.every((e, i) => i === 0 || e.t - plan.events[i - 1]!.t >= 4);
    if (r.score === 200 && !r.flagged && r.extra["finishTick"] === plan.finish && gaps) good++;
    least = Math.min(least, MOON_RACE_LEVELS[level].target - (plan.finish ?? NINJA_RUN_TICKS));
  }
  ok(good === seeds.length, `deal: ${level}: ${good} of ${seeds.length} dealt seeds reach 200 through the server's grade, inputs never under 4 ticks apart`);
  ok(least >= 60, `deal: ${level}: at least a second to spare on the target (${least} ticks)`);
}
ok(ACTION_LEVELS.every((l, i) => i === 0 || MOON_RACE_LEVELS[l].summit > MOON_RACE_LEVELS[ACTION_LEVELS[i - 1]!].summit), "levels: a higher summit each level");
{
  const blades = (l: (typeof ACTION_LEVELS)[number]) => MOON_V9_DEAL[l].slice(0, 40).reduce((n, seed) => n + moonRaceTower(seed, l).katanas.length / MOON_RACE_LEVELS[l].summit, 0);
  ok(ACTION_LEVELS.every((l, i) => i === 0 || blades(l) > blades(ACTION_LEVELS[i - 1]!)), "levels: more blades a metre each level");
}

/* 3. The jumps. */
{
  let s = bare({}, up(1000));
  const crouch: number[] = [];
  const lost: number[] = [];
  for (let i = 0; i < 40; i++) {
    const was = s.y;
    s = moonRaceStep(s, null);
    crouch.push(s.race.crouch);
    lost.push(was - s.y);
  }
  const at = crouch.indexOf(MR.full);
  ok(at > 0 && at <= 30 && crouch.every((c, i) => (i < at ? c > (crouch[i - 1] ?? 0) : c === MR.full)), `jump: the crouch builds to full in ${at + 1} ticks and stops there`);
  ok(lost.every((d) => d === MR.slide[SURF_STONE]), "jump: every tick on the wall loses height, before and after a full crouch");
  const rise = (waited: number) => {
    const a = wait(bare({}, up(1000)), waited);
    const b = until(tap(a), (q) => q.mode === MODE_CLING);
    return { up: px(b.y - a.y), ticks: b.tick - a.tick, wall: b.wall };
  };
  const quick = rise(0);
  const half = rise(12);
  const full = rise(24);
  const over = rise(60);
  ok(quick.up > 0 && half.up > quick.up + 30 && full.up > half.up + 30, `jump: a deeper crouch springs higher (${quick.up.toFixed(0)}, ${half.up.toFixed(0)}, ${full.up.toFixed(0)} px)`);
  ok(over.up === full.up && over.ticks === full.ticks, "jump: past a full crouch, no more power");
  ok(quick.ticks < full.ticks && quick.wall === 1, "jump: the quick leap is the faster one, to the other wall");
  ok(Math.abs(quick.up - moonRaceRise(0)) <= 1 && Math.abs(full.up - moonRaceRise(MR.full)) <= 1, "jump: moonRaceRise is the leap the sim makes");
  // The second jump, once a leap.
  let a = wait(tap(bare({}, up(1000))), 12);
  a = tap(a);
  const djs = a.djs;
  const again = tap(wait(a, 4));
  ok(djs === 1 && again.djs === 1, "jump: one second jump in a leap");
  const lifted = until(a, (q) => q.mode === MODE_CLING);
  ok(px(lifted.y - bare({}, up(1000)).y) > quick.up + 20, "jump: the second jump lifts higher");
  ok(until(tap(lifted), (q) => q.mode === MODE_CLING).leaps === 2 && tap(wait(tap(lifted), 6)).djs === 2, "jump: the next leap has its own second jump");
}

/* 4. The surfaces. */
{
  const wall = (kind: number) => [{ wall: 0, kind, lo: 0, hi: 4000 }, { wall: 1, kind, lo: 0, hi: 4000 }];
  const slid = (kind: number, n: number) => {
    const s = wait(bare({ patches: wall(kind) }, up(1500)), n);
    return { px: 1500 - px(s.y - NINJA_BODY.start), crouch: s.race.crouch };
  };
  ok(slid(SURF_ICE, 20).px > 3 * slid(SURF_STONE, 20).px && slid(SURF_ICE, 60).crouch < MR.full / 2, "ice: a fast slide and less than half a crouch");
  ok(slid(SURF_MOSS, 15).crouch === MR.full && slid(SURF_STONE, 15).crouch < MR.full && slid(SURF_MOSS, 15).px < slid(SURF_STONE, 15).px, "moss: a stronger grip and a full crouch sooner");
  /** px a tick up a shaft of one surface, waiting `n` ticks at every landing. */
  const pace = (kind: number, n: number) => {
    let s = bare({ patches: wall(kind) }, { ...up(200), race: undefined });
    s = { ...s, race: { ...s.race, top: 99999 * 256 } };
    const from = s;
    for (let i = 0; i < 12; i++) s = until(tap(wait(s, n)), (q) => q.mode === MODE_CLING);
    return px(s.y - from.y) / (s.tick - from.tick);
  };
  const quickMoss = pace(SURF_MOSS, 1), fullMoss = pace(SURF_MOSS, 15), quickStone = pace(SURF_STONE, 1), fullStone = pace(SURF_STONE, 24);
  ok(fullMoss > quickMoss, `surfaces: on moss the full crouch climbs faster (${fullMoss.toFixed(2)} against ${quickMoss.toFixed(2)} px a tick)`);
  ok(quickStone > fullStone, `surfaces: on stone the quick leap climbs faster (${quickStone.toFixed(2)} against ${fullStone.toFixed(2)} px a tick)`);
  ok(pace(SURF_ICE, 1) > pace(SURF_ICE, 10), "surfaces: on ice waiting only costs time");
  // The page's example: a blade at a quick leap's height, cleared by a crouch.
  const y0 = 1000;
  const blade = { wall: 1, y: (NINJA_BODY.start >> 8) + y0 + moonRaceRise(0) };
  const hits = (n: number) => until(tap(wait(bare({ katanas: [blade] }, up(y0)), n)), (q) => q.mode === MODE_CLING || q.hits > 0).hits;
  ok(hits(0) === 1 && hits(24) === 0, "surfaces: a blade at a quick leap's height hits the quick leap and not the crouched one");
  // Vines.
  let v = bare({ patches: [{ wall: 0, kind: SURF_VINE, lo: 900, hi: 1300 }] }, up(1000));
  ok(moonRaceSurface(v) === SURF_VINE && wait(v, 50).y === v.y && wait(v, 50).race.crouch === 0, "vines: hold him still, with no crouch");
  v = moonRaceStep(v, press(v));
  const climbed = wait(v, 40);
  ok(climbed.y > v.y && climbed.mode === MODE_CLING, "vines: holding climbs");
  const let_go = moonRaceStep(climbed, press(climbed, -1));
  ok(let_go.mode === MODE_CLING && let_go.leaps === 0 && wait(let_go, 5).y === let_go.y, "vines: letting go after a climb stays put");
  ok(tap(let_go).mode === MODE_FLIGHT && px(until(tap(let_go), (q) => q.mode === MODE_CLING).y - let_go.y) <= moonRaceRise(0) + MR.climb / 128, "vines: a tap leaps, at a quick leap's power");
  ok((wait(v, 2000).y >> 8) <= 1300, "vines: the climb stops at the vine's top");
  // Ledges.
  const ledge = { x: 195, lo: (NINJA_BODY.start >> 8) + 1030, hi: (NINJA_BODY.start >> 8) + 1130 };
  const on = until(tap(bare({ ledges: [ledge] }, up(1000))), (q) => q.mode === MODE_CLING);
  ok(on.ledge === 0 && wait(on, 200).y === on.y && wait(on, 200).tick === on.tick + 200, "ledges: hold him still while the clock runs");
  ok(wait(on, 40).race.crouch === MR.full && until(tap(on), (q) => q.mode === MODE_CLING).wall === 0, "ledges: a crouch builds there, and the leap goes back to the wall it came from");
}

/* 5. The lanterns. */
{
  const sky = [{ x: 195, y0: (NINJA_BODY.start >> 8) + 1050, t0: 0, bob: MR.bob, period: MR.bobPeriod, phase: 0 }];
  const blades = Array.from({ length: 40 }, (_, i) => ({ y0: 1100 + i * 20, dy: 0, period: 40, phase: i * 7 }));
  const caught = until(tap(bare({ sky }, up(1000))), (q) => q.mode === MODE_RIDE);
  ok(caught.mode === MODE_RIDE && caught.rides === 1, "lanterns: caught in flight");
  const ys = [caught.y];
  let r = { ...caught, tower: { ...caught.tower, shurikens: blades } };
  while (r.mode === MODE_RIDE && r.ride > 1) ys.push((r = moonRaceStep(r, null)).y);
  ok(r.hits === 0 && ys.every((y, i) => i === 0 || y - ys[i - 1]! === MR.rideVy), "lanterns: a steady ascent, safe from shurikens");
  const full = until(tap(wait(bare({}, up(1000)), 24)), (q) => q.mode === MODE_CLING);
  const from = wait(bare({}, up(1000)), 24);
  for (const [a, wall] of [[-1, 0], [1, 1]] as const) {
    const kick = moonRaceStep(caught, press(caught, 1, a));
    ok(kick.mode === MODE_FLIGHT && kick.wall === wall, `lanterns: a tap on the ${a < 0 ? "left" : "right"} kicks to that wall`);
    const own = moonRaceStep(from, press(from));
    ok(kick.vy === own.vy, "lanterns: the kick has a full crouch's power at once");
  }
  ok(full.leaps === 1 && until(caught, (q) => q.mode !== MODE_RIDE).mode === MODE_FLIGHT, "lanterns: the ride ends and lets him go");
  const back = wait(caught, MR.ride + MR.lanternAway + 5);
  ok(caught.gotSky[0] === 1 && back.gotSky[0] === 0, "lanterns: back at its place after the ride");
  ok(Array.from({ length: 500 }, (_, t) => moonSkyAt(sky[0]!, t)!).every((p) => Math.abs(p.y - sky[0]!.y0) <= MR.bob), "lanterns: float in place, within their bob");
}

/* 6. Hazards and the end. */
{
  const knock = MOON_RACE_LEVELS.normal.knock;
  const blade = { wall: 1, y: (NINJA_BODY.start >> 8) + 1000 + moonRaceRise(0) };
  const hit = until(tap(bare({ katanas: [blade] }, up(1000))), (q) => q.hits > 0);
  ok(hit.mode === MODE_STUN && hit.stun === MR.stun && hit.ended === 0, "hazards: a blade stuns, nobody is out");
  const woke = until(hit, (q) => q.mode !== MODE_STUN);
  ok(woke.tick - hit.tick === MR.stun && Math.abs(px(hit.y - woke.y) - knock) <= 1 && woke.safe > 0, `hazards: ${knock} px down, ${MR.stun} ticks stunned, then a moment's protection`);
  ok(woke.best === hit.best && woke.best > woke.y, "hazards: the high point is kept after the knock-down");
  ok(moonRaceStep(hit, press(hit)).mode === MODE_STUN, "hazards: a tap while stunned does nothing");
  ok(until({ ...hit, y: NINJA_BODY.start + 40 * 256, knockTo: NINJA_BODY.start }, (q) => q.mode !== MODE_STUN).y >= NINJA_BODY.start, "hazards: never knocked below the floor");
  // The summit and a blade on the same tick.
  const top = MOON_RACE_LEVELS.normal.summit;
  const near = (add: Partial<MoonRaceState["tower"]>, over: Partial<MoonRaceState> = {}) => tap(bare(add, { ...up(top - 40), ...over }));
  const clean = until(near({}), (q) => q.ended > 0);
  ok(clean.ended === 2 && clean.best === clean.race.top, "summit: reached as his middle crosses the line");
  const wide = Array.from({ length: 2 }, (_, w) => ({ wall: w, y: (clean.y >> 8) + NINJA_BODY.hh + 3 }));
  const both = { ...clean, tick: clean.tick - 1, ended: 0, y: clean.y - 256 * 4, vy: 256 * 5, mode: MODE_FLIGHT, prog: 1, fromX: clean.x, toX: clean.x, ft: 99, best: clean.race.top - 1024, safe: 0, tower: { ...clean.tower, katanas: wide.map((k) => ({ ...k, y: clean.y >> 8 })), shurikens: [] } } as MoonRaceState;
  const settled = moonRaceStep(both, null);
  ok(settled.y >= settled.race.top && settled.ended === 2 && settled.hits === 0, "summit: a blade touched on the same tick doesn't take it away");
  const late = near({}, { tick: NINJA_RUN_TICKS - (clean.tick - 0) });
  const last = until(late, (q) => q.ended > 0);
  ok(last.tick === NINJA_RUN_TICKS && last.ended === 2, `summit: on the last tick is a finish (tick ${last.tick})`);
  ok(moonRaceStdParts(last).map((p) => p.points).join() === "150,0", "summit: on the last tick it is worth 150 and no speed");
  const out = until(near({}, { tick: NINJA_RUN_TICKS - 4 }), (q) => q.ended > 0);
  ok(out.ended === 1 && moonRaceScore(out) < 150, "time: a climb in the air at the buzzer ends at its highest point");
  // An early choice: past Easy, the very first quick leap meets a blade.
  for (const level of ACTION_LEVELS.slice(1)) {
    const seeds = MOON_V9_DEAL[level].slice(0, 40);
    const struck = seeds.filter((seed) => until(tap(moonRaceInit(seed, level)), (q) => q.mode === MODE_CLING || q.hits > 0).hits > 0).length;
    ok(struck === seeds.length, `start: ${level}: a quick leap straight off the floor meets a blade (${struck} of ${seeds.length})`);
  }
}

/* 7. Scoring. */
{
  ok(MOON_RACE_STD_SPEC.parts.map((p) => `${p.key} ${p.max}`).join() === "core 150,pace 50", "score: Climb 150 and Speed 50");
  for (const level of ACTION_LEVELS) {
    const cfg = MOON_RACE_LEVELS[level];
    const s = { ...moonRaceInit(1, level), acted: 1, ended: 1, tick: NINJA_RUN_TICKS };
    const at = (p: number) => moonRaceScore({ ...s, best: NINJA_BODY.start + p * 256 });
    let last = 0;
    let rising = true;
    for (let p = 0; p < cfg.summit; p += 7) {
      const v = at(p);
      rising &&= v >= last && v < 150;
      last = v;
    }
    ok(rising && at(cfg.summit - 1) === 149 && at(0) === 1, `score: ${level}: rises with the height, 149 a pixel short of the summit`);
    const won = (tick: number) => moonRaceScore({ ...s, best: s.race.top, ended: 2, tick });
    ok(won(cfg.target) === 200 && won(cfg.target - 300) === 200 && won(NINJA_RUN_TICKS) === 150 && won(cfg.target + 60) < 200, `score: ${level}: 200 at ${cfg.target / 60} s, 150 on the buzzer`);
    ok(moonRaceMetres({ best: s.race.top }) === cfg.summit / 40 && moonFullM(s) === cfg.summit / 40 && moonRaceSummitM(s) === cfg.summit / 40, `score: ${level}: the summit is ${cfg.summit / 40} m`);
    ok(moonRaceScore({ ...s, rides: 9, hits: 0, djs: 40 }) === 1, `score: ${level}: rides and clean climbing alone earn nothing`);
  }
  ok(moonRaceScore(until(moonRaceInit(1, "normal"), () => false)) === 0, "score: an untouched run is 0");
  const seed = MOON_V9_DEAL.normal[0]!;
  const plan = moonRacePlan(seed, "normal", 40);
  const r = moonRaceProof(seed, "normal", plan.events);
  ok(r.storedMs === Math.round(63_000 - (plan.finish! * 1000) / 60), `time: the round keeps the verified finish time (${r.storedMs} ms left)`);
  const cut = moonRaceProof(seed, "normal", plan.events.slice(0, 20));
  ok(cut.storedMs === 0 && cut.score > 0 && cut.score < 150 && cut.extra["finishTick"] === 0, "time: no finish, no time left");
}

/* 8. The replay. */
for (const level of ACTION_LEVELS) {
  const seed = MOON_V9_DEAL[level][1]!;
  const plan = moonRacePlan(seed, level, 40);
  const { raw, state } = moonRaceProof(seed, level, plan.events);
  const a = replayMoonRun(seed, raw, 9, level);
  const b = replayMoonRun(seed, raw, 9, level);
  ok(JSON.stringify(a.state) === JSON.stringify(b.state) && moonCheckpoint(a.state).checksum === moonCheckpoint(state).checksum && !a.flagged, `replay: ${level}: the same log is the same run`);
  const run = decodeMoonRun(raw);
  const lied = replayMoonRun(seed, raw.replace(/^([^|]+)\|[^|]+/, "$1|7"), 9, level);
  ok(run.claimedScore === 200 && lied.score === 200 && lied.flagged, `replay: ${level}: a false claim is flagged and the server's score stands`);
  const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
  ok(whole(a.state), `replay: ${level}: whole numbers only`);
  let s = moonRaceGames[level].init(seed);
  const at = new Map(plan.events.map((e) => [e.t, e]));
  let bounds = true;
  let share = 0;
  let forward = true;
  while (!s.ended) {
    s = moonRaceStep(s, at.get(s.tick + 1) ?? null);
    bounds &&= s.x >= NINJA_BODY.clingX[0] && s.x <= NINJA_BODY.clingX[1] && s.y >= NINJA_BODY.start;
    const read = COURSE_GHOSTS["ricochet"]!.read(s as never)!;
    forward &&= (read.pr ?? 0) >= share && (read.pr ?? 0) <= 1000;
    share = read.pr ?? 0;
  }
  ok(bounds, `replay: ${level}: he stays between the walls and above the floor`);
  ok(forward && share === 1000 && moonRaceShare(s, 1000) === 1000, `strip: ${level}: the progress never goes back and is whole at the summit`);
}

/* 9. The picture. */
{
  Object.defineProperty(globalThis, "document", { configurable: true, value: { documentElement: { dataset: {} }, createElement: () => createCanvas(1, 1) } });
  let feet = true;
  let shrinks = true;
  for (let c = 0; c <= MR.full; c++) {
    const { body, lower } = moonRaceBody({ mode: MODE_CLING, race: { crouch: c, back: [], top: 0 } });
    feet &&= lower + body.hh === NINJA_BODY.hh && body.hw === NINJA_BODY.hw;
    shrinks &&= body.hh <= NINJA_BODY.hh && body.hh * 2 >= NINJA_BODY.hh * 2 - MR.duck;
  }
  ok(feet && shrinks, "picture: a crouch brings the head down and keeps the feet and the sides");
  ok(moonRaceBody({ mode: MODE_FLIGHT, race: { crouch: MR.full, back: [], top: 0 } }).body.hh === NINJA_BODY.hh, "picture: full height in the air");
  const { drawNinjaFrame } = await import("../src/lib/arcade/ricochetNinja.renderer");
  /** The rows (world px) where a crouched climber's drawing differs from the bare wall's. */
  const rows = (crouch: number) => {
    const s = { ...bare({}, up(1000)), tick: 50 };
    const canvas = [{ ...s, race: { ...s.race, crouch } }, { ...s, x: -400, race: { ...s.race, crouch } }].map((q) => {
      const c = createCanvas(390, 730);
      const ctx = c.getContext("2d");
      drawNinjaFrame(ctx as never, q as never, { width: 390, height: 730 });
      return ctx.getImageData(60, 60, 60, 600).data;
    });
    let lo = 999, hi = 0;
    for (let i = 0; i < canvas[0]!.length; i++) if (canvas[0]![i] !== canvas[1]![i]) { const y = Math.floor(i / 240); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    return { lo, hi, h: hi - lo + 1 };
  };
  const stand = rows(0);
  const down = rows(MR.full);
  ok(stand.h > 0 && stand.h <= NINJA_BODY.hh * 2 + 2 && down.h <= NINJA_BODY.hh * 2 - MR.duck + 2, `picture: drawn inside the box the hazards hit (${stand.h} px standing, ${down.h} px crouched)`);
  ok(Math.abs(stand.hi - down.hi) <= 2 && down.lo > stand.lo + 6, "picture: the crouch shows in the pose, feet still");
  const seed = MOON_V9_DEAL.normal[2]!;
  const plan = moonRacePlan(seed, "normal", 40);
  const sum = moonRunSummary(seed, moonRaceProof(seed, "normal", plan.events).raw, 9);
  ok(sum.finishTick === plan.finish && sum.fullM === 190 && sum.metres === 190 && sum.hitCount === 0, "reveal: the run's own finish, summit and hits");
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`moon-race-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`moon-race-check: ${checks} passed, 0 failed`);
