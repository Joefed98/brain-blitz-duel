/**
 * orbit-race-check: Orbit on orbitRev 20, the race to the sun (22 Dec 2026; docs/gameplay/games/orbit.md,
 * docs/arcade-standard/orbit.md "orbitRev 20"). The older stamps keep their own checks.
 *
 *  1. Rooms deal rev 20 from its proved bank; the deal pin deals rev 19 as before; the levels, the picture and the help.
 *  2. Every dealt course reaches exactly 200 through the server's grade on its stored planned run, inside the target, with no
 *     crash or miss and a thumb's pace; the plan's taps have ticks to spare (a sample; every course with --full).
 *  3. The courses: whole, apart, everything the level promises, an uncharged launch from every depth reaches the next planet.
 *  4. The launch: charge, speed and reach; capture depth; the moment it settles.
 *  5. Moons, black holes, belts and rocks: what each does, and which comes first on one tick.
 *  6. Crashes and misses: back to the sector's planet, held a moment, never out, the furthest point kept.
 *  7. Waiting for a full charge every time is slower than choosing; so is never flying past a planet.
 *  8. The buzzer and the score: 0 to 149, 150 at the sun, up to 50 for the time.
 *  9. The replay is deterministic and tamper-proof, in whole numbers; the finish time stored is the tick it was reached.
 * 10. The picture: bodies, orbits, holes, moons and rocks drawn where the sim has them, the charge from the sim's own.
 * 11. The signed look: worlds and rings through one camera at the sim's places and sizes; the finishes and what ends in each.
 */
import { withDealOptions } from "../src/lib/duel/dealEra";
import { orbitCraftCourseForSeed } from "../src/lib/duel/orbitCraftBank.server";
import { readFileSync } from "node:fs";
import { FP, orbitBeltOffset, orbitCheckpoint, orbitExtent, orbitPos, ORBIT_EIGHT, ORBIT_REV_RACE, ORBIT_ROCKET_DIAMETER, ORBIT_TOTAL, type Planet } from "../src/lib/arcade/orbit";
import {
  isRaceState, OR, orbitShown, ORBIT_PACED_LEVELS, ORBIT_RACE_LEVELS, ORBIT_RACE_OF, ORBIT_RACE_STD_SPEC, raceCourseFrom, raceDepth, raceFlight, raceGain, raceInit, racePlanet, raceRate, raceRing, raceSpeed, raceStep, raceUnits,
  type OrbitRaceState, type RaceCourse,
} from "../src/lib/arcade/orbitRace";
import { racePower, raceTrail } from "../src/lib/arcade/orbitRace.renderer";
import { ORBIT_FINISH_MS, orbitOutcome } from "../src/lib/arcade/orbitFinish.renderer";
import { CRAFT_LONG, CROSSING, drawOrbitSun, Lens, paintBelt, paintWorld, ringPath, type Scene } from "../src/lib/arcade/orbitSun.renderer";
import { setRoundEndMoment } from "../src/lib/roundEnd/moment";
import { decodeOrbitExtras, decodeOrbitHoles, orbitRev3Game, orbitStartForPuzzle, ORBIT_HOLE_R, ORBIT_MOON_ASSIST, ORBIT_MOON_R } from "../src/lib/arcade/orbitRev3";
import { revealStdParts } from "../src/lib/arcade/revealStdParts";
import { generateOrbit, pinOrbitPreRace } from "../src/lib/duel/arcade.server";
import { decodeOrbitRun, replayOrbitRun } from "../src/lib/duel/orbit";
import { ORBIT_RACE_BANK, orbitRaceCourseForSeed } from "../src/lib/duel/orbitRaceBank.server";
import { traceOrbitRun } from "../src/lib/duel/orbitRunTrace";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { ORBIT_PICTURE_NORMAL } from "../src/lib/levels/pictures/retro-action/orbit";
import { ORBIT_TIME_MS } from "../src/lib/duel/types";
import { raceStoredMs } from "../src/lib/duel/raceTime";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { raceCourseWhole, raceWindow } from "./orbit-race-course";
import { orbitRaceProof, orbitRacePuzzle, orbitRaceWitness, ORBIT_RACE_KEEP, ORBIT_RACE_SPARE } from "./orbit-race-deal";
import { OP, raceOptions, racePlan, tapAt } from "./orbit-race-oracle";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}
type Row = (typeof ORBIT_RACE_BANK)["easy"][number];
const courseOf = (row: Row, level: (typeof ACTION_LEVELS)[number]): RaceCourse => {
  const x = decodeOrbitExtras(row.x);
  return raceCourseFrom(row.p, decodeOrbitHoles(row.h), x.moons, x.fields, level);
};
const startOf = (row: Row, level: (typeof ACTION_LEVELS)[number]) => orbitStartForPuzzle(orbitRacePuzzle(row, level))!() as OrbitRaceState;
const wait = (s: OrbitRaceState, n: number): OrbitRaceState => {
  for (let i = 0; i < n; i++) s = raceStep(s, null);
  return s;
};
const tap = (s: OrbitRaceState): OrbitRaceState => raceStep(s, tapAt(s.tick + 1));

/* 1. Rooms, levels, help. */
ok(ORBIT_REV_RACE === 20, "stamp: the race is orbitRev 20");
for (const level of ACTION_LEVELS) {
  const p = generateOrbit(level === "normal" ? undefined : level);
  const row = orbitCraftCourseForSeed(p.seed, level);
  ok(p.orbitRev === 22 && JSON.stringify([p.planets, p.holes, p.extras]) === JSON.stringify([row.p, row.h, row.x]), `rooms: ${level} deals orbitRev 22 on orbitRev 21's bank course for its seed`);
  const cfg = ORBIT_RACE_LEVELS[level];
  const shown = gameLevelSettings<Record<string, unknown>>("orbit", level);
  if (level === "normal") ok(JSON.stringify(ORBIT_PICTURE_NORMAL) === JSON.stringify({ ringPx: cfg.ring, belts: cfg.belts, holes: cfg.holes }), "levels: the picture's Normal is ORBIT_RACE_LEVELS.normal");
  else
    ok(
      JSON.stringify(shown) === JSON.stringify({ ringPx: cfg.ring, lapTicks: cfg.lap, belts: cfg.belts, fields: cfg.fields, moons: cfg.moons, holes: cfg.holes, gapPx: cfg.gap, targetTicks: ORBIT_PACED_LEVELS[level].target }),
      `levels: ${level}: gameLevels.ts mirrors ORBIT_RACE_LEVELS, and orbitRev 22's target`,
    );
}
pinOrbitPreRace(true);
ok(ACTION_LEVELS.every((l) => generateOrbit(l === "normal" ? undefined : l).orbitRev === 19), "rooms: with orbitPreRace pinned, orbitRev 19 is dealt");
pinOrbitPreRace(false);
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.orbit);
  ok(!/overcharge|stardust|fuel|first lap|perfect orbit|set checkpoint/i.test(help), "help: no fuel, stardust, first-lap bonus, checkpoint button or Overcharge");
  for (const word of ["charge", "middle", "Moons", "Black holes", "furthest planet", "buzzer", "sun"]) ok(help.includes(word), `help: says "${word}"`);
  withDealOptions({ pins: ["arcadePreDifficulty"] }, () => ok(JSON.stringify(PUZZLE_INSTRUCTIONS.orbit).includes("every five planets"), 'help: orbitRev 21 says "every five planets"'));
}

/* 2. Every dealt course at 200. */
const witness = orbitRaceWitness();
for (const level of ACTION_LEVELS) {
  const cfg = ORBIT_RACE_LEVELS[level];
  const rows = ORBIT_RACE_BANK[level];
  ok(rows.length >= 24 && new Set(rows.map((r) => JSON.stringify(r))).size === rows.length, `deal: ${level} keeps at least 24 different courses (${rows.length} of up to ${ORBIT_RACE_KEEP})`);
  let good = 0, fits = 0;
  const partial: number[] = [];
  rows.forEach((row, n) => {
    const taps = witness[level][n]!;
    const r = orbitRaceProof(orbitRacePuzzle(row, level), taps.map(tapAt));
    if (r.score === 200 && !r.flagged && r.state.finished === 1 && r.state.endedTick <= cfg.target - ORBIT_RACE_SPARE && !r.state.race.crashes && !r.state.race.misses) good++;
    if (n % 8 !== 0 && !FULL) return;
    // Each tap: a thumb's moment after the catch, and the same planet for some ticks either side.
    let s = startOf(row, level), fine = true;
    for (const t of taps) {
      while (s.tick + 1 < t && s.flying > 0) s = raceStep(s, null);
      while ((s.warp ?? 0) > 0) s = raceStep(s, null);
      const seen = s.tick;
      const o = raceOptions(s, t - s.tick + 10).find((x) => x.t === t);
      if (!o || o.room < OP.steady || t - seen < OP.react) fine = false;
      while (s.tick + 1 < t) s = raceStep(s, null);
      partial.push(s.race.charge / OR.full);
      s = tap(s);
    }
    if (fine) fits++;
  });
  ok(good === rows.length, `deal: ${level}: ${good} of ${rows.length} dealt courses reach 200 through the server's grade, ${ORBIT_RACE_SPARE} ticks or more inside the ${cfg.target / 60} s target, no crash, no miss`);
  const walked = FULL ? rows.length : Math.ceil(rows.length / 8);
  ok(fits === walked, `deal: ${level}: every tap has ${OP.steady} ticks or more either side and comes ${OP.react} or more after the catch (${fits} of ${walked} courses)`);
  const quick = partial.filter((x) => x < 0.34).length, full = partial.filter((x) => x >= 0.9).length;
  ok(quick > 0 && partial.some((x) => x >= 0.34 && x < 0.9) && full < partial.length / 2, `deal: ${level}: the planned runs mix quick, part and full launches (${quick} quick, ${partial.length - quick - full} part, ${full} full)`);
}

/* 3. The courses. */
for (const level of ACTION_LEVELS) {
  const cfg = ORBIT_RACE_LEVELS[level];
  const all = ORBIT_RACE_BANK[level].map((row) => courseOf(row, level));
  ok(all.every((c) => raceCourseWhole(c, level)), `course: ${level}: 40 planets and the sun, ${cfg.fields} fields, ${cfg.moons} moons, ${cfg.holes} black holes, ${Math.trunc((cfg.belts * 2) / 3)} to ${cfg.belts} belts`);
  const gap = (a: Planet, b: Planet) => Math.hypot(a.x - b.x, a.y - b.y) - orbitExtent(a) - orbitExtent(b);
  ok(all.every((c) => c.planets.every((p, i) => c.planets.every((q, j) => j <= i || gap(p, q) >= 24 * FP))), `course: ${level}: no two orbits closer than 24 px`);
  ok(all.every((c) => c.planets.every((p, i) => p.kind !== ORBIT_EIGHT || (cfg.eight > 0 && i >= cfg.eight))), `course: ${level}: figures of eight only from planet ${cfg.eight || "none"}`);
  ok(all.every((c) => c.holes.every((h) => h.to - h.from >= 4 && h.to < ORBIT_TOTAL)), `course: ${level}: a black hole comes out four or five planets on, never at the sun`);
  const some = FULL ? all : all.slice(0, 2);
  let bad = 0;
  for (const c of some)
    for (let i = 0; i < ORBIT_TOTAL; i++)
      for (const [depth, least] of [[0, Math.max(5, cfg.window - 3)], [128, 3], [256, Math.max(5, cfg.window - 3)]] as const) if (raceWindow(c, i, i + 1, depth, 0, OR.flight).len < least) bad++;
  ok(bad === 0, `course: ${level}: with no charge at all, every planet is in reach of the one before, for ${Math.max(5, cfg.window - 3)} ticks or more from the deepest and the widest orbit and 3 or more between (${some.length} courses, ${bad} not)`);
}

/* 4. The launch and the catch. */
{
  ok(raceSpeed(0) === OR.slow && raceSpeed(OR.full) === OR.fast && raceSpeed(OR.full / 2) === (OR.slow + OR.fast) / 2 && raceSpeed(9e9) === OR.fast, "launch: speed grows evenly with the charge, up to a full one");
  ok(raceRate(0) === OR.deepRate && raceRate(256) === 100 && raceRing(0) === OR.deepRing && raceRing(256) === 100, "catch: the deepest orbit is the smallest and quickest, the edge is as dealt");
  for (const level of ACTION_LEVELS) {
    const cfg = ORBIT_RACE_LEVELS[level];
    ok(Math.ceil(OR.full / raceGain(cfg, 256)) - cfg.fill <= 1 && raceGain(cfg, 0) > raceGain(cfg, 256) * 1.5, `launch: ${level}: a full charge takes ${cfg.fill} ticks on a shallow orbit and under two thirds of that on the deepest`);
  }
  const p: Planet = { ...courseOf(ORBIT_RACE_BANK.normal[0]!, "normal").planets[0]!, x: 0, y: 0 };
  ok(raceDepth(p, -p.ring, 0, 1000, 0) === 0 && raceDepth(p, 0, -p.ring, 1000, 0) === 256 && Math.abs(raceDepth(p, -100, Math.trunc(p.ring / 2), 1000, 0) - 128) <= 1, "catch: through the middle is deepest, along the edge shallowest, half-way half");
  // The charge fills while circling and stays full.
  let s = startOf(ORBIT_RACE_BANK.normal[0]!, "normal");
  const gains = [s.race.charge];
  for (let i = 0; i < 130; i++) gains.push((s = raceStep(s, null)).race.charge);
  ok(gains[0] === OR.start && gains.every((c, i) => i === 0 || c >= gains[i - 1]!) && gains[130] === OR.full && gains[60]! < OR.full, "launch: the charge builds every tick in orbit and stops when full");
  const v = tap(s);
  ok(v.flying > 0 && v.race.launched === OR.full && Math.abs(Math.hypot(v.vx, v.vy) - OR.fast) < 12, "launch: a tap leaves at the charge's speed");
  ok(raceStep(v, tapAt(v.tick + 1)).flying === v.flying + 1, "launch: a tap in flight does nothing");
  // A caught rocket settles from where it came in to its own orbit without a jump.
  const taps = witness.normal[0]!;
  let r = startOf(ORBIT_RACE_BANK.normal[0]!, "normal"), jump = 0;
  const on = new Set(taps);
  while (!r.ended) {
    const n = raceStep(r, on.has(r.tick + 1) ? tapAt(r.tick + 1) : null);
    if (!(n.warp ?? 0) && !(r.warp ?? 0) && n.holeTick !== n.tick) jump = Math.max(jump, Math.hypot(n.x - r.x, n.y - r.y) / FP);
    r = n;
  }
  ok(jump < 16, `catch: the rocket never jumps on being caught (at most ${jump.toFixed(1)} px in a tick)`);
}

/* 5. Moons, holes, belts and rocks: a bare pair of planets with one thing between them. */
{
  const base = courseOf(ORBIT_RACE_BANK.normal[0]!, "normal");
  const p0: Planet = { ...base.planets[0]!, x: 200 * FP, y: 0, dir: -1 };
  const far: Planet = { ...p0, x: 200 * FP, y: -9000 * FP };
  const at = (x: number, y: number): Planet => ({ ...p0, x: x * FP, y: y * FP });
  /** Flying straight up from (300, 0) at `v` px ×256 a tick. */
  const flight = (c: Partial<RaceCourse>, vy = -1024): OrbitRaceState => {
    const planets = c.planets ?? [p0, ...Array.from({ length: ORBIT_TOTAL }, (_, i) => ({ ...far, y: far.y - i * 400 * FP }))];
    const s = raceInit({ planets, holes: c.holes ?? [], moons: c.moons ?? [], fields: c.fields ?? [] }, "normal");
    return { ...s, flying: 1, x: 300 * FP, y: -150 * FP, vx: 0, vy };
  };
  const until = (s: OrbitRaceState, stop: (s: OrbitRaceState) => boolean): OrbitRaceState => {
    for (let i = 0; i < 90 && !stop(s); i++) s = raceStep(s, null);
    return s;
  };
  const rest = (list: Planet[]) => [...list, ...Array.from({ length: ORBIT_TOTAL + 1 - list.length }, (_, i) => ({ ...far, y: far.y - i * 400 * FP }))];
  // A moon's ring slings once and faster; the moon itself is a crash.
  const beside = until(flight({ moons: [{ x: 335 * FP, y: -260 * FP }], planets: rest([p0, at(300, -480)]) }), (s) => !!s.boost || !s.flying);
  ok(beside.boost === 1 && beside.slung === 1 && Math.abs(-beside.vy - Math.trunc((1024 * OR.sling) / 100)) <= 1, "moon: leaving its ring slings the flight on faster");
  const into = until(flight({ moons: [{ x: 300 * FP, y: -260 * FP }], planets: rest([p0, at(300, -700)]) }), (s) => !s.flying);
  ok(into.race.crashes === 1, "moon: touching it is a crash");
  const quick = until({ ...flight({ moons: [{ x: 335 * FP, y: -260 * FP }], planets: rest([p0, at(300, -900)]) }, -2304) }, (s) => !!s.boost || !s.flying);
  ok(-quick.vy <= OR.topSpeed && -quick.vy > 2304, "moon: never past the top speed");
  // A black hole: out at its far planet, everything passed counts, one already passed does nothing.
  const hole = { from: 0, to: 5, x: 300 * FP, y: -260 * FP };
  const planets = rest([p0, at(900, -300), at(900, -700), at(900, -1100), at(900, -1500), at(300, -1500)]);
  const through = until(flight({ holes: [hole], planets }), (s) => !s.flying);
  ok(through.cur === 5 && through.best === 5 && through.checkpoint === 5 && through.jumps === 1 && through.skipped === 4, "black hole: out at its far planet, the ones between counted, the sector's checkpoint with it");
  ok(wait(through, OR.warp + 1).warp === 0 && wait(through, OR.warp + 1).flying === 0, "black hole: it flies in to the orbit and circles");
  const behind = { ...flight({ holes: [hole], planets }), cur: 6, best: 6 };
  ok(until(behind, (s) => !s.flying).jumps === 0, "black hole: one already passed does nothing");
  // Rocks crash; a planet touched on the same stretch first catches.
  const rock = { ax: 0, ay: 0, bx: 0, by: 0, rocks: [{ x: 300 * FP, y: -300 * FP, r: 12 * FP }] };
  ok(until(flight({ fields: [rock], planets: rest([p0, at(300, -480)]) }), (s) => !s.flying).race.crashes === 1, "rocks: touching one is a crash");
  const both = until(flight({ fields: [rock], planets: rest([p0, at(300, -300)]) }), (s) => !s.flying);
  ok(both.race.crashes === 0 && both.cur === 1, "order: the planet reached before the rock catches");
  const sun = rest([p0]);
  sun[ORBIT_TOTAL] = { ...at(300, -300) };
  const won = until({ ...flight({ fields: [{ ...rock, rocks: [{ x: 300 * FP, y: -300 * FP + sun[ORBIT_TOTAL]!.ring, r: 1 * FP }] }], planets: sun }), cur: 39, best: 39 }, (s) => !s.flying);
  ok(won.finished === 1 || won.race.crashes === 1, "order: one thing at a time at the sun's edge");
  const tie = until({ ...flight({ fields: [{ ...rock, rocks: [{ x: 300 * FP, y: -300 * FP, r: sun[ORBIT_TOTAL]!.ring - ORBIT_ROCKET_DIAMETER / 2 }] }], planets: sun }), cur: 39, best: 39 }, (s) => !s.flying);
  ok(tie.finished === 1 && tie.race.crashes === 0, "order: reaching the sun as something else is touched is the sun");
  // A belt: turning rocks round a planet crash a rocket that flies into them.
  const belted = { ...at(300, -500), hazard: 0 };
  let crash = 0, clean = 0;
  for (let t = 0; t < 720; t += 24) {
    const s = until({ ...flight({ planets: rest([p0, belted]) }), tick: t }, (q) => !q.flying);
    if (s.race.crashes) crash++;
    else if (s.cur === 1) clean++;
  }
  ok(crash > 0 && clean > 0 && crash + clean === 30, `belt: it turns, so the same flight gets through at some moments and not others (${clean} through, ${crash} crashed)`);
}

/* 6. Crashes and misses. */
{
  const row = ORBIT_RACE_BANK.normal[0]!;
  // Fly the plan a while, then launch where nothing waits.
  let s = startOf(row, "normal");
  const on = new Set(witness.normal[0]!);
  while (s.best < 12 || s.flying > 0 || (s.warp ?? 0) > 0) s = raceStep(s, on.has(s.tick + 1) ? tapAt(s.tick + 1) : null);
  const best = s.best, checkpoint = s.checkpoint;
  ok(checkpoint === Math.trunc(best / OR.sector) * OR.sector && checkpoint >= 10, `checkpoint: set by itself every ${OR.sector} planets (${checkpoint} at planet ${best})`);
  const course = courseOf(row, "normal");
  while (raceFlight(course, s.cur, s.race.here, s, s.angle, s.race.charge, s.tick + 1).hit !== "miss") s = raceStep(s, null);
  let lost = tap(s), flown = 1;
  while (lost.flying > 0) {
    lost = raceStep(lost, null);
    flown++;
  }
  ok(lost.race.misses === 1 && lost.race.why === 2 && flown <= OR.flight + 1 && flown >= OR.lostAfter, `miss: a flight that will reach nothing is called back after ${flown} ticks`);
  ok(lost.cur === checkpoint && lost.best === best && lost.ended === 0 && lost.race.charge === OR.start && lost.hold === OR.recover, "miss: back at the sector's planet with no charge, the furthest planet kept");
  let held = lost, moved = false;
  for (let i = 0; i < OR.recover; i++) {
    held = tap(held);
    if (held.flying) moved = true;
  }
  ok(!moved && tap(held).flying > 0, `miss: held for ${OR.recover} ticks (no launch), then free`);
  // Whatever happens, nobody is out: tapping on every tick runs to the buzzer or the sun.
  for (const level of ACTION_LEVELS) {
    let q = startOf(ORBIT_RACE_BANK[level][1]!, level);
    while (!q.ended) q = tap(q);
    ok((q.finished === 1 || q.tick === OR.runTicks) && q.race.crashes + q.race.misses > 0, `never out: ${level}: tapping without looking still flies to the end (${q.race.crashes + q.race.misses} sent back, planet ${q.best})`);
    let back = true;
    let p = startOf(ORBIT_RACE_BANK[level][1]!, level);
    while (!p.ended) {
      const n = p.tick % 41 ? raceStep(p, null) : tap(p);
      if (n.best < p.best || raceUnits(n) < raceUnits(p) || n.checkpoint < p.checkpoint) back = false;
      p = n;
    }
    ok(back, `progress: ${level}: the furthest point and the checkpoint never go back`);
  }
}

/* 7. Waiting for everything, or never flying far, is slower than choosing. */
for (const level of FULL ? ACTION_LEVELS : (["normal"] as const)) {
  const row = ORBIT_RACE_BANK[level][0]!;
  const chosen = orbitRaceProof(orbitRacePuzzle(row, level), witness[level][0]!.map(tapAt)).state.endedTick;
  const full = racePlan(startOf(row, level), { beam: 1, keep: (o) => o.charge >= OR.full })?.state.endedTick ?? OR.runTicks;
  const near = racePlan(startOf(row, level), { beam: 1, keep: (o, s) => o.flight.to === s.cur + 1 && o.flight.hit === "planet" })?.state.endedTick ?? OR.runTicks;
  ok(full >= chosen + 300 && near >= chosen + 300, `choice: ${level}: always a full charge takes ${(full / 60).toFixed(0)} s, always the next planet ${(near / 60).toFixed(0)} s, choosing ${(chosen / 60).toFixed(0)} s`);
}

/* 8. The buzzer and the score. */
{
  const row = ORBIT_RACE_BANK.normal[0]!;
  const at = (over: Partial<OrbitRaceState>) => orbitRev3Game.score({ ...startOf(row, "normal"), acted: 1, ended: 1, tick: OR.runTicks, endedTick: OR.runTicks, ...over } as OrbitRaceState);
  const target = ORBIT_RACE_LEVELS.normal.target;
  ok(ORBIT_RACE_STD_SPEC.parts.map((p) => `${p.key} ${p.max}`).join() === "core 150,pace 50" && ORBIT_RACE_OF === 640, "score: the course 150 and speed 50");
  ok(at({ best: 0, reach: 0 }) === 1 && at({ best: 20, reach: 0 }) === 75 && at({ best: 39, reach: 15 }) === 149, "score: a straight line to 149 short of the sun");
  ok(at({ finished: 1, best: 40 }) === 150 && at({ finished: 1, best: 40, endedTick: target }) === 200 && at({ finished: 1, best: 40, endedTick: 600 }) === 200, "score: the sun is 150, 200 at the target or sooner");
  const steps = Array.from({ length: 41 }, (_, i) => at({ finished: 1, best: 40, endedTick: target + Math.trunc(((OR.runTicks - target) * i) / 40) }));
  ok(steps.every((v, i) => i === 0 || v <= steps[i - 1]!) && steps[40] === 150, "score: the later the sun, the less for speed");
  ok(at({ best: 20, slung: 15, jumps: 2, race: { ...startOf(row, "normal").race, crashes: 9, skips: 9 } }) === at({ best: 20 }), "score: slingshots, black holes, long flights and crashes change nothing");
  ok(orbitRaceProof(orbitRacePuzzle(row, "normal"), []).score === 0, "score: an untouched run is 0");
  // A flight in the air at the buzzer is flown out, and no launch is taken after it.
  const taps = witness.normal[0]!;
  let s = startOf(row, "normal");
  const on = new Set(taps.slice(0, 3));
  while (s.tick < taps[2]!) s = raceStep(s, on.has(s.tick + 1) ? tapAt(s.tick + 1) : null);
  const late = raceStep({ ...s, tick: OR.runTicks - 1 }, null);
  ok(s.flying > 0 && late.ended === 1 && late.flying === 0 && late.best > s.best, "buzzer: a flight already in the air finishes and its planet counts");
  const idle = raceStep({ ...startOf(row, "normal"), tick: OR.runTicks } as OrbitRaceState, tapAt(OR.runTicks + 1));
  ok(idle.ended === 1 || idle.tick > OR.runTicks, "buzzer: the run is over at 90 s");
}

/* 9. The replay. */
for (const level of ACTION_LEVELS) {
  const row = ORBIT_RACE_BANK[level][1]!;
  const puzzle = orbitRacePuzzle(row, level, 77);
  const proof = orbitRaceProof(puzzle, witness[level][1]!.map(tapAt));
  const run = (raw: string) => replayOrbitRun(77, raw, 20, puzzle.planets, puzzle.holes, puzzle.extras, undefined, puzzle.level);
  const a = run(proof.raw);
  ok(JSON.stringify(a.state) === JSON.stringify(run(proof.raw).state) && orbitCheckpoint(a.state as never).checksum === orbitCheckpoint(proof.state as never).checksum && !a.flagged, `replay: ${level}: the same log is the same run`);
  const lied = run(proof.raw.replace(/^([^|]+)\|[^|]+/, "$1|7"));
  ok(decodeOrbitRun(proof.raw).claimedScore === 200 && lied.score === 200 && lied.flagged, `replay: ${level}: a false claim is flagged and the server's score stands`);
  const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
  ok(whole(a.state), `replay: ${level}: whole numbers only`);
  ok(a.race?.finishTick === a.state.endedTick && proof.storedMs === raceStoredMs(ORBIT_TIME_MS, a.race!.finishTick), `replay: ${level}: the stored time is the tick the sun was reached`);
  ok(revealStdParts("orbit", a.state)!.map((p) => p.points).join() === "150,50", `reveal: ${level}: the parts add up to the stored 200`);
  const t = traceOrbitRun(puzzle, proof.raw)!;
  ok(t.finished && t.best === ORBIT_TOTAL && t.slips.length === 0 && t.flights.length === witness[level][1]!.length, `reveal: ${level}: the run map reads the flights off the stored run`);
}

/* 10. The picture. */
{
  ok(ORBIT_MOON_R === OR.moon && ORBIT_MOON_ASSIST === OR.assist && Math.abs(ORBIT_HOLE_R - OR.hole) <= 2 * FP, "picture: moons, their rings and black holes drawn within 2 px of the sim's");
  // The orbit drawn is the one flown: every circling tick of a run lies on the shown planet's path once settled.
  const on = new Set(witness.normal[0]!);
  let s = startOf(ORBIT_RACE_BANK.normal[0]!, "normal"), off = 0, trail = 0;
  while (!s.ended) {
    s = raceStep(s, on.has(s.tick + 1) ? tapAt(s.tick + 1) : null);
    if (s.flying || (s.warp ?? 0) || (s.hold ?? 0)) continue;
    const pts = raceTrail(s);
    if (s.tick - s.race.caught >= OR.settle) {
      const p = orbitPos(orbitShown(s, s.cur), s.angle);
      off = Math.max(off, Math.hypot(p.x - s.x, p.y - s.y) / FP);
      if (pts.length) trail = Math.max(trail, Math.hypot(pts[0]!.x - s.x / FP, pts[0]!.y - s.y / FP));
    }
  }
  ok(off < 0.01 && trail < 0.01, "picture: the orbit and its trail are drawn on the rocket's own path");
  ok(orbitShown(s, 3) === s.planets[3] && isRaceState(s), "picture: every other planet as dealt");
  const full = { ...s, ended: 0, flying: 0, race: { ...s.race, charge: OR.full } }, none = { ...full, race: { ...s.race, charge: 0 } };
  ok(racePower(full) === 1 && racePower(none) === 0 && raceTrail(full).length > 40 && raceTrail(none).length <= 1, "picture: the trail runs from nothing to a lap round the orbit with the charge");
  const two = readFileSync("src/lib/arcade/orbit.renderer.ts", "utf8"), three = readFileSync("src/lib/three/games/orbit3d.ts", "utf8");
  ok(/const p = orbitShown\(state, i\);/.test(two) && /const p = orbitShown\(state, i\);/.test(three) && /race \? racePower\(race\) : undefined/.test(two) && /raceTrail\(race\)/.test(three), "picture: both views draw the caught orbit and the charge");
  const planet = racePlanet(courseOf(ORBIT_RACE_BANK.normal[0]!, "normal").planets[1]!, 0);
  ok(planet.r + 8 * FP < planet.ring, "picture: the deepest orbit clears the planet's body");
}

/* 11. The signed look (December 2026): every body stands where the sim has it, through one camera, and nothing is written back. */
{
  const arcs: number[][] = [], chips: number[][] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (o, k) => (k in o ? o[k as string] : k === "arc" || k === "ellipse" ? (...a: number[]) => void arcs.push(a) : k === "moveTo" || k === "lineTo" ? (x: number, y: number) => void chips.push([x, y, 0]) : k === "canvas" ? undefined : String(k).startsWith("create") ? () => ({ addColorStop() {} }) : () => undefined),
    set: (o, k, v) => ((o[k as string] = v), k === "strokeStyle" && strokes.add(String(v)), true),
  }) as unknown as CanvasRenderingContext2D;
  let bodies = 0, worst = 0, belts = 0, stray = 0;
  const strokes = new Set<string>();
  for (const level of ACTION_LEVELS) {
    const s = startOf(ORBIT_RACE_BANK[level][0]!, level), lens = new Lens({ x: s.x / FP, y: s.y / FP, yaw: 0.1 });
    const view: Scene = { ctx, s, lens, sec: 1, ratio: 1, lite: true, still: false, left: 0, top: -1e6, foot: 1e6, gold: () => 0, dim: 1 };
    for (let i = 0; i < 12; i++) {
      const p = s.planets[i]!, eight = p.kind === ORBIT_EIGHT, at = lens.at(p.x / FP, p.y / FP);
      const path = ringPath(p);
      for (let k = 0; k < path.length / 2; k += 7) {
        const o = orbitPos(p, (k * 65536 * 2) / path.length);
        worst = Math.max(worst, Math.hypot(path[k * 2]! + p.x / FP - o.x / FP, path[k * 2 + 1]! + p.y / FP - o.y / FP));
      }
      // Both ways a belt is drawn: its rocks one by one, and (far off, or on a slow phone) as chips of one shape.
      arcs.length = chips.length = 0;
      for (const lite of [false, true]) paintBelt({ ...view, lite }, i);
      for (const [x, y, r] of [...arcs, ...chips]) {
        // A rock's edge, back on the course from the belt's own line.
        let near = Infinity;
        for (let q = 0; q < 4096; q++) {
          const o = orbitBeltOffset(p, q * 16), b = lens.at((p.x + o.u) / FP, (p.y + o.v) / FP);
          near = Math.min(near, Math.hypot(b.x - x!, b.y - y!) / b.s + r! / b.s);
        }
        belts++;
        stray = Math.max(stray, near);
      }
      if (eight || at.x < 0 || at.x > 390) continue;
      arcs.length = 0;
      paintWorld(view, i);
      const [x, y, r] = arcs[0]!;
      bodies++;
      worst = Math.max(worst, Math.hypot(x! - at.x, y! - at.y) / at.s, Math.abs(r! / at.s - p.r / FP));
    }
  }
  ok(bodies > 20 && worst < 0.05, `look: worlds and rings are drawn at the sim's own places and sizes (${bodies} worlds, worst ${worst.toFixed(3)} px)`);
  ok(belts > 100 && stray <= 4.05, `look: every belt rock stays within 2 px of the band the sim crashes in (${belts} rocks, the furthest edge ${stray.toFixed(2)} px off its line)`);
  ok(CRAFT_LONG * FP <= ORBIT_ROCKET_DIAMETER + 4 * FP, "look: the craft is drawn within 2 px of the body the sim crashes");
  for (const [level, tick] of [["normal", 9999], ["expert", 700]] as const) {
    const on = new Set(witness[level][0]!);
    let s = startOf(ORBIT_RACE_BANK[level][0]!, level);
    while (!s.ended && s.tick < tick) {
      s = raceStep(s, on.has(s.tick + 1) ? tapAt(s.tick + 1) : null);
      if (s.tick % 40 === 0) drawOrbitSun(ctx, s, { width: 450, height: 900 });
    }
    if (level === "expert") ok(strokes.has(CROSSING), "look: a pair's crossing is marked");
    const end = orbitOutcome(s), before = JSON.stringify(s);
    ok(end.result === (level === "normal" ? "win" : "loss") && (end.result === "win" || end.cause === "clock"), `finish: ${level}: the sun reached is the win; anything else is the clock's loss`);
    for (const still of [false, true])
      for (const back of [0, 700, 1500, 2100, 3000]) {
        setRoundEndMoment({ type: "orbit", phase: "finish", outcome: end, startedAt: performance.now() - back, ms: ORBIT_FINISH_MS.win, still });
        drawOrbitSun(ctx, s, { width: 450, height: 900 });
      }
    setRoundEndMoment(null);
    ok(JSON.stringify(s) === before, `finish: ${level}: it reads the ended state and changes nothing`);
  }
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`orbit-race-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`PASS orbit-race-check: ${checks} checks`);
