/**
 * Hover hoverRev 16 (22 Dec 2026, the gameplay record's flight race; docs/arcade-standard/hover.md "hoverRev 16"):
 *
 *  1. the deal: every seed of every level's list (hoverDealV16.server.ts) scores exactly 200 through the server replay by
 *     play inside a player's limits (hoverRace-oracle.ts: taps a sixth of a second apart, the wide lanes only); rooms deal
 *     their level's list on hoverRev 16, and the pin hoverPreRace hoverRev 14 as before (four processes side by side);
 *  2. the courses: the sections in order, every motion taught first, both currents, both lanes, one spare shield;
 *  3. the start: nothing moves on red, a red tap forfeits, the window for a flying start, a late or idle start;
 *  4. the motions: judged at a barrier's middle, a step for a right one, two back for a wrong one, one boost stored;
 *  5. the boost: two seconds, never moves the saucer up or down, nothing without one stored;
 *  6. contact: a shield takes it and nothing slows; without one a stall, base speed, a safe moment, no award; it never ends
 *     the race and never gains anything;
 *  7. the score and the replay: 150 at the line, 0 to 149 short of it, up to 50 for the time, the server's own score, a
 *     changed checkpoint caught, the levels' table is the registry's.
 *
 *   bun scripts/hoverRace-check.ts
 */
import { spawn } from "node:child_process";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  hoverRaceCheckpoint, hoverRaceCourse, hoverRaceGameFor, hoverRaceSpeed, hoverRaceStdParts, hoverRaceTicks, hrAnswers, hrPull, HOVER_RACE_LEVELS, HR_BASE_SPEED, HR_BOOST,
  HR_BOOST_SPEED, HR_BOOST_TICKS, HR_CHARGE_FULL, HR_FALL, HR_FLOOR, HR_FORKS, HR_FULL_TIME_S, HR_GO_TICKS, HR_KICK, HR_LAUNCH_SPEED, HR_LAUNCH_TICKS, HR_LEVEL,
  HR_MOMENTUM_GATES, HR_MOVE_VY, HR_NARROW_STEPS, HR_OPENING, HR_RISE, HR_RUN_TICKS, HR_SAFE_TICKS, HR_SHIP_R, HR_SHIP_X, HR_SLALOM_GAP, HR_SLALOM_GATES, HR_SPRINT_GATES, HR_STALL_TICKS,
  HR_START_HOLD_TICKS, HR_START_TICKS, HR_STEP_SPEED, HR_STEPS, HR_TAP, HR_WIDE_STEPS, HR_WRONG_STEPS, type HoverRaceState, type HrItem,
} from "../src/lib/arcade/hoverRace";
import { HOVER_SKIM_LEVELS_V18 } from "../src/lib/arcade/retroLevels";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { HOVER16_DEALS } from "../src/lib/duel/hoverDealV16.server";
import { encodeHoverRaceRun, replayHoverRaceRun } from "../src/lib/duel/hoverRace";
import { generateHover } from "../src/lib/duel/hover.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { ev, hoverRaceCrashRun, hoverRaceOracleRun, ORACLE_BOOST, ORACLE_START, ORACLE_TAP_GAP } from "./hoverRace-oracle";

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
  seconds: number;
  human: boolean;
  clean: boolean;
  crash: number;
}
const one = process.argv.find((a) => a.startsWith("--prove="))?.slice(8) as Level | undefined;
if (one) {
  const out: Proof[] = HOVER16_DEALS[one].map((seed) => {
    const found = hoverRaceOracleRun(seed, one);
    const crash = hoverRaceCrashRun(seed, one).score;
    if (!found) return { seed, score: -1, flagged: true, seconds: 0, human: false, clean: false, crash };
    const { events, result: r } = found;
    const taps = events.filter((e) => e.a === HR_TAP).map((e) => e.t);
    const human = taps[0]! >= HR_START_TICKS + ORACLE_START && taps.every((t, i) => i === 0 || t - taps[i - 1]! >= ORACLE_TAP_GAP);
    const s = r.state;
    return { seed, score: r.score, flagged: r.flagged, seconds: r.raceSeconds, human, clean: s.wrecks + s.used + s.wrong + s.narrows + s.picked === 0, crash };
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
  const list = HOVER16_DEALS[level];
  ok(list.length === DEAL_SIZE && new Set(list).size === list.length, `${level}: ${DEAL_SIZE} distinct deal seeds (${list.length})`);
  for (const p of proofs[i]!) {
    ok(p.score === 200 && !p.flagged && p.human, `${level} deal seed ${p.seed}: the oracle's run scores ${p.score} through the server replay, inside the limits`);
    ok(p.clean, `${level} deal seed ${p.seed}: with no contact, no wrong motion, no narrow lane and no spare shield`);
    ok(p.crash < 150, `${level} deal seed ${p.seed}: flying into everything never reaches the line (${p.crash})`);
  }
  console.log(`  ${level}: ${list.length} deal seeds, every one 200 through the server replay, the slowest at ${Math.max(...proofs[i]!.map((p) => p.seconds)).toFixed(1)} s; crashing all the way pays ${Math.max(...proofs[i]!.map((p) => p.crash))} at most`);
  for (let k = 0; k < 4; k++) {
    // Changed 31 Dec 2026 (routine consequence of hoverRev 17): rooms deal hoverRev 16 behind its pin.
    const d = withDealOptions({ pins: ["hoverPreSkim"] }, () => generateHover(level));
    ok(d.hoverRev === 16 && list.includes(d.seed) && puzzleTimeLimitMs(d) === (HR_RUN_TICKS / 60) * 1000 + 3000, `${level}: rooms deal one of the level's proved seeds on hoverRev 16, with the race's own clock`);
  }
});
{
  const old = withDealOptions({ pins: ["hoverPreRace"] }, () => generateHover("normal"));
  ok(old.hoverRev === 14 && puzzleTimeLimitMs(old) === 63_000, "the pin hoverPreRace deals hoverRev 14 on its 63 s clock, as before");
}

/* 2. The courses. */
for (const level of LEVELS) {
  const lv = HOVER_RACE_LEVELS[level];
  for (const seed of HOVER16_DEALS[level]) {
    const c = hoverRaceCourse(seed, level);
    const at = `${level} seed ${seed}`;
    const forks = c.items.filter((i) => i.narrow !== undefined);
    const bars = c.items.filter((i) => i.narrow === undefined);
    ok(c.items.length === HR_MOMENTUM_GATES + HR_FORKS * 3 + HR_SLALOM_GATES + HR_SPRINT_GATES && forks.length === HR_FORKS && c.currents.length === HR_FORKS, `${at}: every section's barriers, forks and currents`);
    ok(c.items.slice(0, 3).map((i) => i.ask).join() === "1,2,3" && c.items[0]!.x >= HR_OPENING * 256, `${at}: a clear opening, then one of each motion`);
    ok(bars.every((b) => b.h === lv.gap * 256 && b.top > 0 && b.top + b.h < HR_FLOOR * 256), `${at}: every opening the level's, inside the flight`);
    ok(forks.every((f) => [f.h, f.h2!][f.narrow!] === lv.narrow * 256 && [f.h, f.h2!][1 - f.narrow!] === lv.gap * 256 && f.top > 0 && f.top + f.h < f.top2! && f.top2! + f.h2! < HR_FLOOR * 256), `${at}: every fork a wide and a narrow lane with a wall between`);
    ok(forks.filter((f) => f.shield).length === 1 && !forks[0]!.shield, `${at}: one spare shield, never in the first fork`);
    ok(c.currents.some((k) => k.pull === lv.current) && c.currents.some((k) => k.pull === -lv.current), `${at}: a current each way`);
    ok(c.items.every((b, k) => k === 0 || b.x - c.items[k - 1]!.x - c.items[k - 1]!.w >= (HR_SLALOM_GAP - 40) * 256) && c.len > c.items.at(-1)!.x, `${at}: the items in order, a flight apart, the line past the last`);
  }
}
ok(JSON.stringify(hoverRaceCourse(5, "normal")) === JSON.stringify(hoverRaceCourse(5, "normal")) && JSON.stringify(hoverRaceCourse(5, "normal")) !== JSON.stringify(hoverRaceCourse(6, "normal")), "a seed's course is the same every time");
ok(LEVELS.map((l) => HOVER_RACE_LEVELS[l].shields).join() === "3,2,1,0", "shields 3 / 2 / 1 / 0");
{
  const l = LEVELS.map((k) => HOVER_RACE_LEVELS[k]);
  const falling = (f: (v: (typeof l)[number]) => number) => l.every((v, i) => i === 0 || f(v) < f(l[i - 1]!));
  ok(falling((v) => v.gap) && falling((v) => v.narrow) && falling((v) => v.level) && falling((v) => -v.swing) && falling((v) => -v.current), "each level smaller openings, a stricter level flight, wider swings and stronger currents");
}

/* 3. The start. */
const game = hoverRaceGameFor("normal");
const SEED = HOVER16_DEALS.normal[0]!;
const base = game.init(SEED);
type Acts = Record<number, number>;
function run(s0: HoverRaceState, ticks: number, acts: Acts = {}): HoverRaceState {
  let s = s0;
  for (let i = 0; i < ticks && !game.isOver(s); i++) {
    const a = acts[s.tick + 1];
    s = game.step(s, a ? ev(s.tick + 1, a) : null);
  }
  return s;
}
const G = HR_START_TICKS;
{
  const red = run(base, G);
  ok(G === 180 && red.y === base.y && red.distance === 0 && red.vy === 0 && red.acted === 0, "three seconds of red, and nothing moves");
  const red2 = run(base, G, { 40: HR_TAP });
  ok(red2.y === base.y && red2.jumped === 1 && run(red2, 5, { [G + 5]: HR_TAP }).launch === 0, "a tap on red moves nothing and forfeits the flying start");
  const off = (t: number) => run(red, t, { [G + t]: HR_TAP });
  ok(off(1).flying === 1 && off(HR_GO_TICKS).flying === 1 && off(HR_GO_TICKS + 1).flying === 0, "a first tap up to HR_GO_TICKS after green is a flying start, a tick later it isn't");
  ok(hoverRaceSpeed(off(1)) === HR_BASE_SPEED + HR_LAUNCH_SPEED && run(off(1), HR_LAUNCH_TICKS - 1).launch === 0, "a short acceleration, then base speed");
  const slow = off(HR_GO_TICKS + 1);
  ok(hoverRaceSpeed(slow) === HR_BASE_SPEED && slow.vy === HR_KICK && off(2).distance > run(red, 2).distance, "a late start flies normally");
  const idle = run(red, HR_START_HOLD_TICKS);
  ok(idle.y === base.y && idle.distance === HR_START_HOLD_TICKS * HR_BASE_SPEED && run(idle, 1).vy > 0, "an idle saucer sets off level, at base speed, then starts to fall");
}

/* 4. The motions. One barrier just ahead, the saucer in its opening at a set vertical speed. */
const clear: HrItem = { x: 0, w: 40 * 256, top: 60 * 256, h: 550 * 256, ask: 0 };
/** Flying at `vy` a tick before the middle of a barrier asking `ask` (and past the lights, all the flying start spent). */
function facing(ask: number, vy: number, o: Partial<HoverRaceState> = {}, item: Partial<HrItem> = {}): HoverRaceState {
  const it = { ...clear, ask, ...item };
  const distance = 100_000;
  it.x = distance + HR_SHIP_X - (it.w >> 1) + 300;
  return { ...base, tick: G + 300, acted: 1, started: 1, hold: 0, distance, y: 330 * 256, vy: vy - 90, course: { items: [it, { ...clear, x: distance + 900 * 256 }], currents: [], len: 9_000_000 }, ...o };
}
const tol = HOVER_RACE_LEVELS.normal.level;
{
  const steps = (ask: number, vy: number, o = {}) => run(facing(ask, vy, { steps: 4, ...o }), 1);
  ok(steps(HR_RISE, -HR_MOVE_VY).right === 1 && steps(HR_RISE, -HR_MOVE_VY + 1).wrong === 1, "rising: at least HR_MOVE_VY up");
  ok(steps(HR_FALL, HR_MOVE_VY).right === 1 && steps(HR_FALL, HR_MOVE_VY - 1).wrong === 1, "falling: at least HR_MOVE_VY down");
  ok(steps(HR_LEVEL, tol).right === 1 && steps(HR_LEVEL, -tol).right === 1 && steps(HR_LEVEL, tol + 1).wrong === 1 && steps(HR_LEVEL, -tol - 1).wrong === 1, "level: the level's tolerance either way");
  ok(LEVELS.every((l) => !hrAnswers(HR_LEVEL, HR_KICK, HOVER_RACE_LEVELS[l].level)) && LEVELS.every((l) => HOVER_RACE_LEVELS[l].level > HR_MOVE_VY), "a fresh tap is never level flight");
  ok(steps(HR_RISE, -400).steps === 5 && steps(HR_RISE, 400).steps === 4 - HR_WRONG_STEPS && steps(HR_RISE, -400, { steps: HR_STEPS }).steps === HR_STEPS && steps(HR_RISE, 400, { steps: 1 }).steps === 0, "a right motion is a step up to the most, a wrong one two back to none");
  ok(hoverRaceSpeed(steps(HR_RISE, -400)) === HR_BASE_SPEED + 5 * HR_STEP_SPEED, "each step adds HR_STEP_SPEED");
  const full = steps(HR_RISE, -400, { charge: HR_CHARGE_FULL - 1 });
  ok(full.stored === 1 && full.charge === 0 && steps(HR_RISE, -400).charge === 1 && steps(HR_RISE, 400, { charge: 2 }).charge === 2, "four right motions store a boost; a wrong one leaves the bar");
  ok(steps(HR_RISE, -400, { stored: 1 }).charge === 0 && steps(HR_RISE, -400, { stored: 1 }).stored === 1, "never more than one boost stored");
  const fork = (lane: number, narrow: number) => run(facing(0, 0, { steps: 1, y: (lane ? 500 : 160) * 256 }, { narrow, top: 60 * 256, h: 200 * 256, top2: 400 * 256, h2: 200 * 256, w: 598 }), 1);
  ok(fork(0, 0).steps === 1 + HR_NARROW_STEPS && fork(1, 0).steps === 1 + HR_WIDE_STEPS && fork(1, 1).narrows === 1 && fork(0, 1).narrows === 0, "a fork's narrow lane gives more than its wide one");
  const c = HOVER16_DEALS.normal.slice(0, 1).map((s) => hoverRaceCourse(s, "normal"))[0]!.currents[0]!;
  const inside = c.x - HR_SHIP_X + 1000;
  ok(hrPull({ items: [], currents: [c], len: 0 }, inside) === c.pull && hrPull({ items: [], currents: [c], len: 0 }, inside + c.w) === 0, "a current pulls while the saucer is in it, and only then");
}

/* 5. The boost. */
{
  const open = { ...facing(0, 0), course: { items: [], currents: [], len: 9_000_000 }, stored: 1 };
  const acts: Acts = { [open.tick + 5]: HR_TAP, [open.tick + 30]: HR_TAP };
  const plain = run(open, 60, acts);
  const quick = run(open, 60, { ...acts, [open.tick + 10]: HR_BOOST });
  ok(quick.y === plain.y && quick.vy === plain.vy && quick.stored === 0 && quick.boosts === 1, "the boost never moves the saucer up or down");
  const all = run(open, HR_BOOST_TICKS + 1, { [open.tick + 1]: HR_BOOST, [open.tick + 40]: HR_TAP, [open.tick + 80]: HR_TAP, [open.tick + 110]: HR_TAP });
  const none = run(open, HR_BOOST_TICKS + 1, { [open.tick + 40]: HR_TAP, [open.tick + 80]: HR_TAP, [open.tick + 110]: HR_TAP });
  ok(HR_BOOST_TICKS === 120 && all.distance - none.distance === HR_BOOST_TICKS * HR_BOOST_SPEED && all.boost === 0, "two seconds of HR_BOOST_SPEED more, then over");
  ok(run({ ...open, stored: 0 }, 1, { [open.tick + 1]: HR_BOOST }).boost === 0, "nothing without one stored");
}

/* 6. Contact. */
{
  // A barrier whose opening is far below the saucer, its face just ahead.
  const wall = (o: Partial<HoverRaceState> = {}) => {
    const s = facing(HR_LEVEL, 0, { steps: 6, stored: 1, charge: 2, y: 150 * 256, hold: 200, ...o }, { top: 400 * 256, h: 200 * 256 });
    s.course.items[0]!.x = s.distance + HR_SHIP_X + HR_SHIP_R + 200;
    return s;
  };
  const kept = run(wall({ shields: 2 }), 1);
  ok(kept.shields === 1 && kept.used === 1 && kept.steps === 6 && !kept.stall && hoverRaceSpeed(kept) === hoverRaceSpeed(wall()), "a shield takes the hit and nothing slows");
  const past = run(wall({ shields: 2 }), 60);
  ok(past.next >= 1 && past.right === 0 && past.wrong === 0 && past.shields === 1, "the touched barrier gives no award and costs one shield, not two");
  const hit = run(wall({ shields: 0 }), 1);
  ok(hit.wrecks === 1 && hit.stall === HR_STALL_TICKS && HR_STALL_TICKS === 45 && hit.steps === 0 && hit.stored === 1 && !hit.ended, "without one: a stall of 0.75 s, the speed lost, the race still on");
  const still = run(hit, HR_STALL_TICKS - 1);
  ok(still.distance === hit.distance, "nothing moves forward in a stall");
  const back = run(hit, HR_STALL_TICKS);
  ok(back.stall === 0 && back.vy === 0 && back.y === 500 * 256 && back.distance === hit.distance && hoverRaceSpeed(back) === HR_BASE_SPEED && back.hold > 0 && back.safe === HR_SAFE_TICKS, "then set level in the opening, at base speed, safe for a moment");
  const on = run(back, 40);
  ok(on.right === 0 && on.wrecks === 1 && on.next === 1, "through the barrier it hit with no award");
  ok((HR_SAFE_TICKS * HR_BASE_SPEED) / 256 < HR_SLALOM_GAP - 40, "the safe time ends before the next barrier");
  const floor = run({ ...wall({ shields: 0, y: HR_FLOOR * 256 - HR_SHIP_R - 100, vy: 800, hold: 0 }), course: { items: [], currents: [], len: 9_000_000 } }, 1);
  const top = run({ ...wall({ shields: 1, y: HR_SHIP_R + 100, vy: -900, hold: 0 }), course: { items: [], currents: [], len: 9_000_000 } }, 1);
  ok(floor.wrecks === 1 && top.used === 1, "the floor and the top count as contact");
  // A crash never gains: however it falls, the wrecked run is behind the same flight with the wall lifted out of its way.
  let behind = true;
  for (let n = 0; n < 40; n++) {
    const s = game.init(HOVER16_DEALS.normal[n]!);
    let t: HoverRaceState = { ...s, shields: 0 };
    while (!game.isOver(t)) {
      const was = t;
      t = game.step(t, t.tick > G && !t.stall && t.y > 400 * 256 && t.vy >= 0 ? ev(t.tick + 1, HR_TAP) : null);
      if (t.wrecks > was.wrecks) {
        const after = run(t, HR_STALL_TICKS + 30);
        if (after.distance - t.distance > 30 * HR_BASE_SPEED) behind = false;
      }
    }
  }
  ok(behind, "after a crash the saucer has flown less than level flight at base speed would");
  const pick = { ...clear, narrow: 0, top: 200 * 256, h: 130 * 256, top2: 420 * 256, h2: 200 * 256, w: 240 * 256, shield: 1 as const };
  const at = { ...facing(0, 0, { y: 265 * 256, hold: 200 }, pick) };
  at.course.items[0]!.x = at.distance + HR_SHIP_X;
  ok(run(at, 60).picked === 1 && run(at, 60).shields === base.shields + 1, "the spare shield in the narrow lane is picked up once");
}

/* 7. The score and the replay. */
{
  const parts = (s: HoverRaceState) => hoverRaceStdParts(s)!.map((p) => p.points).join();
  const at = (seconds: number): HoverRaceState => ({ ...base, acted: 1, ended: 1, distance: base.course.len + 10, tick: G + seconds * 60 });
  ok(parts(at(HR_FULL_TIME_S)) === "150,50" && parts(at(30)) === "150,50" && parts(at(90)) === "150,0" && parts(at((90 + HR_FULL_TIME_S) / 2)) === "150,25", "the line pays 150 and up to 50 for the time, all of it by HR_FULL_TIME_S");
  const short = (share: number): HoverRaceState => ({ ...base, acted: 1, ended: 2, tick: HR_RUN_TICKS, distance: Math.floor(base.course.len * share) });
  ok(game.score(short(0.9999)) === 149 && game.score(short(0.5)) >= 74 && game.score(short(0.5)) <= 75 && game.score(short(0)) === 1, "short of the line 0 to 149 for the distance (1 for having played)");
  const idle = run(base, HR_RUN_TICKS + 10);
  ok(idle.ended === 2 && idle.tick === HR_RUN_TICKS && hoverRaceTicks(idle) === 90 * 60 && game.score(idle) === 0, "an untouched run goes the whole 90 s and scores 0");
  ok(game.score({ ...short(0.4), wrecks: 9, right: 0 }) === game.score({ ...short(0.4), right: 20, narrows: 4, boosts: 5, shields: 3 }), "motions, lanes, boosts and shields pay nothing of their own");

  const seed = HOVER16_DEALS.normal[3]!;
  const { raw, result, events } = hoverRaceOracleRun(seed, "normal")!;
  ok(result.score === 200 && result.finished && result.raceSeconds <= HR_FULL_TIME_S, "a phone's log replays to its score");
  // A scruffy flight: every third tap dropped.
  const some = events.filter((_, i) => i % 3 !== 1);
  const byTick = new Map<number, ArcadeInputEvent>(some.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints: ReturnType<typeof hoverRaceCheckpoint>[] = [];
  while (!game.isOver(s)) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null);
    if (s.tick % 300 === 0) checkpoints.push(hoverRaceCheckpoint(s));
  }
  const send = (o: object = {}) => encodeHoverRaceRun({ seed, claimedScore: game.score(s), events: some.filter((e) => e.t <= s.tick), endTick: s.tick, checkpoints, ...o });
  const good = replayHoverRaceRun(seed, send(), "normal");
  ok(!good.flagged && good.score === game.score(s) && JSON.stringify(good.state) === JSON.stringify(s) && good.score > 0 && good.score < 200, "a scruffy one too, to the same state");
  const liar = replayHoverRaceRun(seed, send({ claimedScore: 200 }), "normal");
  ok(liar.flagged && liar.score === good.score, "a claimed score is flagged and never used");
  ok(replayHoverRaceRun(seed, send({ checkpoints: checkpoints.map((c, i) => (i === 4 ? { ...c, checksum: c.checksum ^ 1 } : c)) }), "normal").desyncTick === checkpoints[4]!.tick, "a changed checkpoint is caught at its tick");
  ok(raw.length < 12_000, `the longest log is short enough to send (${raw.length})`);
  for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(GAME_LEVELS["hover"]!.levels[level]!.settings) === JSON.stringify(HOVER_SKIM_LEVELS_V18[level]), `${level}: the registry's settings are hoverRev 18's, the race dealt now`); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: hoverRev 17's. Changed 31 Dec 2026 (routine consequence of hoverRev 17)
}

if (failures.length) {
  for (const f of failures.slice(0, 30)) console.log(`FAIL ${f}`);
  console.log(`hoverRace-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`hoverRace-check: all ${checks} checks passed`);
