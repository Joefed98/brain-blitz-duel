/**
 * Hover hoverRev 17 (31 Dec 2026, the race Joe agreed; docs/arcade-standard/hover.md "hoverRev 17"):
 *
 *  1. the deal: every course of every level's list (hoverDealV17.server.ts) scores exactly 200 through the server replay by its stored
 *     proof run; rooms deal their level's list on hoverRev 17, and the pin hoverPreSkim hoverRev 16 as before;
 *  2. the courses: whole numbers, flyable, no two alike: the sections, their order, heights and widths all move;
 *  3. the start: nothing moves on red, the flying start's window, an untouched ship;
 *  4. the flight: one engine tips and lifts, both level, low is quicker than high;
 *  5. the skip: a hit is thrown off with a clear hop between, gives speed, is worth more in a chain; too steep or tipped is a scrape,
 *     and past that a crash; the underside of a ledge works upside down; a power skip;
 *  6. the roll: a whole one each way pays, a half one doesn't, more than a skip;
 *  7. the crash: all speed lost, half a second held growing to one and a half, set down in clear air, safe for a moment, never over;
 *  8. the score and the replay: 150 at the line, 0 to 149 short of it, up to 50 for the time against the course's own best run; idle
 *     pays nothing, both engines held all the way under half; a claimed score and a changed checkpoint caught.
 *
 *   bun scripts/hoverSkim-check.ts        (the deal's proofs in four processes side by side)
 */
import { spawn } from "node:child_process";
import {
  hkClear, hkPace, hkWrap, hoverSkimAdvance, hoverSkimCheckpoint, hoverSkimCourseOf, hoverSkimFlown, hoverSkimGameFor, hoverSkimLength, hoverSkimStdParts, hoverSkimTicks, HOVER_REV_SKIM,
  HOVER_SKIM_LEVELS, HK_BOTH, HK_CHAIN_TICKS, HK_COURSE_START_X, HK_GAIN_MAX, HK_GO_TICKS, HK_HIGH, HK_HOLD, HK_KICK, HK_LAUNCH, HK_LEFT, HK_POP_POWER, HK_POP_ROLL, HK_POP_SCRAPE,
  HK_POP_SKIP, HK_POWER_GAIN, HK_RIGHT, HK_ROLL_GAIN, HK_RUN_TICKS, HK_SAFE_TICKS, HK_SHIP_R, HK_SKIP_GAIN, HK_START_TICKS, type HoverSkimState,
} from "../src/lib/arcade/hoverSkim";
import type { HkCourse, HkSolid } from "../src/lib/arcade/hoverSkimCourse";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import { HOVER_SKIM_LEVELS_V18 } from "../src/lib/arcade/retroLevels";
import { generateHover } from "../src/lib/duel/hover.server";
import { hover17Deal, HOVER17_DEALS } from "../src/lib/duel/hoverDealV17.server";
import { encodeHoverSkimRun, replayHoverSkimRun } from "../src/lib/duel/hoverSkim";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { hkPlay, type HkFlight } from "./hoverSkim-players";
import { hoverSkimProofRun, hoverSkimProofs } from "./hoverSkim-proof";

// Since 2 Jan 2027 rooms deal hoverRev 18 (hover-levels-check); this check keeps hoverRev 17, dealt under its pin.
setDealPin("hoverPreLevels", true);

const DEAL_SIZE = 120;
const FP = 256;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/* 1. The deal, one process a level. */
interface Proof { seed: number; best: number; score: number; flagged: boolean; seconds: number; skips: number; rolls: number; bytes: number; ms: number }
const one = process.argv.find((a) => a.startsWith("--prove="))?.slice(8) as Level | undefined;
if (one) {
  console.log(JSON.stringify(hoverSkimProofs()[one].map((p): Proof => {
    const from = performance.now();
    const { raw, result: r } = hoverSkimProofRun(one, p);
    return { seed: p.seed, best: p.best, score: r.score, flagged: r.flagged, seconds: hoverSkimTicks(r.state) / 60, skips: r.state.skips, rolls: r.state.rolls, bytes: raw.length, ms: performance.now() - from };
  })));
  process.exit(0);
}
const proofs = await Promise.all(LEVELS.map((level) => new Promise<Proof[]>((done, fail) => {
  const p = spawn("bun", [import.meta.path, `--prove=${level}`], { stdio: ["ignore", "pipe", "inherit"] });
  let out = "";
  p.stdout.on("data", (b: Buffer) => (out += b.toString()));
  p.on("close", (code) => (code === 0 ? done(JSON.parse(out)) : fail(new Error(`${level}: exit ${code}`))));
})));
LEVELS.forEach((level, i) => {
  const list = HOVER17_DEALS[level];
  const by = new Map(proofs[i]!.map((p) => [p.seed, p]));
  ok(list.length === DEAL_SIZE && new Set(list.map((d) => d[0])).size === DEAL_SIZE, `${level}: ${DEAL_SIZE} distinct dealt courses (${list.length})`);
  for (const [seed, best] of list) {
    const p = by.get(seed);
    ok(p !== undefined && p.best === best && p.score === 200 && !p.flagged && Math.ceil(p.seconds) === best, `${level} course ${seed}: its proof run scores ${p?.score} through the server replay in ${p?.seconds} s against ${best} s`);
    ok((p?.skips ?? 0) >= 8 && (p?.rolls ?? 0) >= 2, `${level} course ${seed}: the proof run skips and rolls (${p?.skips}, ${p?.rolls})`);
    ok((p?.bytes ?? 1e9) < 12_000, `${level} course ${seed}: its log is short enough to send (${p?.bytes})`);
  }
  const s = proofs[i]!.map((p) => p.seconds);
  console.log(`  ${level}: ${list.length} courses, every one 200 through the server replay, best runs ${Math.min(...s).toFixed(1)} to ${Math.max(...s).toFixed(1)} s, a replay ${Math.max(...proofs[i]!.map((p) => p.ms)).toFixed(0)} ms at the most`);
  for (let k = 0; k < 4; k++) {
    const d = generateHover(level);
    ok(d.hoverRev === HOVER_REV_SKIM && list.some(([seed, best]) => seed === d.seed && best === d.raceBest) && puzzleTimeLimitMs(d) === (HK_RUN_TICKS / 60) * 1000 + 3000, `${level}: rooms deal one of the level's proved courses with its best run and the race's own clock`);
  }
  ok(JSON.stringify(hover17Deal(5, level)) === JSON.stringify(hover17Deal(5 + DEAL_SIZE, level)), `${level}: the same room seed always deals the same course`);
});
{
  const old = withDealOptions({ pins: ["hoverPreSkim"] }, () => generateHover("normal"));
  const older = withDealOptions({ pins: ["hoverPreRace"] }, () => generateHover("normal"));
  ok(old.hoverRev === 16 && old.raceBest === undefined && older.hoverRev === 14, "the pin hoverPreSkim deals hoverRev 16 and hoverPreRace hoverRev 14, as before");
}

/* 2. The courses. */
for (const level of LEVELS) {
  const lv = HOVER_SKIM_LEVELS[level];
  const seeds = HOVER17_DEALS[level].map((d) => d[0]);
  const all = seeds.map((s) => hoverSkimCourseOf(s, level));
  const shape = (c: HkCourse) => c.solids.map((q) => `${q.x},${q.y},${q.w},${q.h}`).join(";");
  ok(new Set(all.map(shape)).size === all.length, `${level}: no two courses alike`);
  const orders = new Set(all.map((c) => c.parts.map((p) => p.name).join(">"))).size;
  ok(orders >= DEAL_SIZE * 0.95, `${level}: their sections come in different orders (${orders} of ${DEAL_SIZE})`);
  // The same spot in two courses: how often the way through is at the same height. A course learnt by heart is no help on the next.
  let same = 0;
  let looked = 0;
  for (let i = 1; i < all.length; i++) for (let x = 2_000; x < lv.len - 1_000; x += 500) {
    looked++;
    if (Math.abs(hkClear(all[i]!, x * FP, 465 * FP) - hkClear(all[i - 1]!, x * FP, 465 * FP)) < 12 * FP && hkClear(all[i]!, x * FP, 465 * FP) !== 465 * FP) same++;
  }
  ok(same / looked < 0.1, `${level}: two courses share a height at the same place in ${((100 * same) / looked).toFixed(1)}% of places`);
  let whole = true;
  let clear = true;
  let first = Infinity;
  for (const c of all) {
    if (!c.solids.every((q) => [q.x, q.y, q.w, q.h].every(Number.isInteger) && q.w > 0 && q.h > 0)) whole = false;
    for (let x = 100; x < c.len; x += 60) {
      const y = hkClear(c, x * FP, 465 * FP) >> 8;
      const hit = c.solids.some((q) => x + 12 > q.x && x - 12 < q.x + q.w && y + 12 > q.y && y - 12 < q.y + q.h);
      if (hit) clear = false;
    }
    first = Math.min(first, ...c.solids.filter((q) => q.lit & 1 && q.w > 200).map((q) => q.x));
    ok(c.solids.some((q) => q.lit & 1 && q.w > 200 && q.x < 1_100), `${level}: a runway to skip on in the launch`);
    ok(c.len === lv.len && c.parts.at(-1)!.x1 >= c.len - 1 && new Set(c.parts.map((p) => p.name)).size >= 7, `${level}: the full length, at least seven kinds of section`);
  }
  ok(whole, `${level}: every size a whole number`);
  ok(clear, `${level}: a way through everywhere`);
  ok(all.filter((c) => c.parts.some((p) => p.ways.length === 3)).length > DEAL_SIZE * 0.9, `${level}: three ways through somewhere in nearly every course`);
  if (level !== "normal") ok(JSON.stringify(GAME_LEVELS["hover"]!.levels[level]!.settings) === JSON.stringify(HOVER_SKIM_LEVELS_V18[level]), `${level}: the registry's settings are hoverRev 18's, the race dealt now`); // Changed 2 Jan 2027 (routine consequence of hoverRev 18)
}

/* The rest on Normal, in open air made for the purpose. */
const game = hoverSkimGameFor("normal", 60);
const G = HK_START_TICKS;
const open = (solids: HkSolid[] = []): HkCourse => {
  const len = 400_000;
  const bins = Array.from({ length: 3_200 }, (_, b) => solids.filter((q) => q.x < b * 128 + 148 && q.x + q.w > b * 128 - 20));
  return { len, solids, parts: [], bins };
};
const floor = (y: number, lit = 1): HkSolid => ({ x: 0, y, w: 60_000, h: 1_000, lit, hue: 0 });
const roof = (y: number, lit = 2): HkSolid => ({ x: 0, y: y - 400, w: 60_000, h: 400, lit, hue: 0 });
const air = (o: Partial<HoverSkimState> = {}, solids: HkSolid[] = []): HoverSkimState => {
  const s = { ...game.init(1), course: open(solids), tick: G + 500, x: 2_000 * FP, y: 465 * FP, level: 0, ...o };
  return { ...s, vx: o.vx ?? hkPace(s.base, s.y) };
};
/** Flown on for `n` ticks with the engines `act` says. */
const run = (s: HoverSkimState, n: number, act: number | ((s: HoverSkimState, i: number) => number) = 0): HoverSkimState => {
  const q = { ...s };
  for (let i = 0; i < n; i++) hoverSkimAdvance(q, typeof act === "number" ? act : act(q, i));
  return q;
};
const until = (s: HoverSkimState, stop: (s: HoverSkimState) => boolean, act: number | ((s: HoverSkimState, i: number) => number) = 0, most = 900) => {
  const q = { ...s };
  let n = 0;
  for (; !stop(q) && n < most; n++) hoverSkimAdvance(q, typeof act === "number" ? act : act(q, n));
  return { s: q, n };
};

/* 3. The start. */
{
  const idle = run(game.init(1), G, HK_BOTH);
  ok(idle.x === HK_COURSE_START_X && idle.y === 430 * FP && !idle.flying, "nothing moves on red, whatever is held");
  const early = run(game.init(1), G + 30, HK_BOTH);
  ok(early.flying === 0, "engines held since red are no flying start");
  const go = (late: number) => run(run(game.init(1), G + late), 30, HK_BOTH);
  ok(go(0).flying === 1 && go(HK_GO_TICKS - 1).flying === 1 && go(HK_GO_TICKS).flying === 0, "both on within the window of green: a flying start");
  ok(run(run(game.init(1), G + 4), 1, HK_BOTH).gain > HK_LAUNCH * 0.99 && run(run(game.init(1), G + HK_GO_TICKS + 4), 1, HK_BOTH).gain === 0 && HK_LAUNCH > 0, "and it is worth speed");
  const still = run(game.init(1), G + 50);
  ok(still.x > HK_COURSE_START_X && still.y === 430 * FP, "an untouched ship sets off level");
}

/* 4. The flight. */
{
  const right = run(air(), 14, HK_LEFT);
  const left = run(air(), 14, HK_RIGHT);
  ok(right.a > 0 && Math.abs(left.a + right.a) < 40 && right.y < run(air(), 14).y && Math.abs(left.y - right.y) < FP, "one engine lifts and tips the ship away from itself, the same either side");
  const tipped = air({ a: 5_000 });
  ok(Math.abs(hkWrap(run(tipped, 40, HK_BOTH).a)) < 900 && run(tipped, 40).a === 5_000, "both bring it level; neither leaves it as it was");
  ok(run(air(), 30, HK_BOTH).y < 465 * FP && run(air(), 30).y > 465 * FP, "both climb, none falls");
  const s = air();
  ok(hkPace(s.base, 880 * FP) > hkPace(s.base, 465 * FP) && hkPace(s.base, 465 * FP) > hkPace(s.base, 50 * FP), "low is quicker than high");
  ok(run(air(), 2, HK_BOTH).vy > run(air(), 1).vy * 2 - 1 - 80_000 && run(air(), 1, HK_BOTH).left < 256 && run(air(), 5, HK_BOTH).left === 256, "an engine takes a few ticks to come on");
  const top = run(air({ y: 20 * FP, gain: HK_GAIN_MAX }), 120, HK_BOTH);
  ok(top.y === HK_SHIP_R && top.gain < HK_GAIN_MAX / 8, "pressed against the very top it drags and loses its momentum");
}

/* 5. The skip. */
{
  const hit = until(air({ y: 740 * FP }, [floor(800)]), (s) => s.popAt === s.tick);
  const s = hit.s;
  ok(s.pop === HK_POP_SKIP && s.skips === 1 && s.vy <= -HK_KICK && s.gain === HK_SKIP_GAIN[0] && s.crashes === 0, "come down flat on a lit face: thrown off it, faster");
  const high = until(s, (q) => q.vy >= 0).s;
  ok((s.y - high.y) / FP > 30, `with a clear hop between contacts (${Math.round((s.y - high.y) / FP)} px)`);
  // In rhythm: one short press a hop to bring it level, then fall.
  const beat = (q: HoverSkimState) => (q.vy > 0 && Math.abs(hkWrap(q.a)) > 700 && q.tick - q.popAt < 60 ? HK_BOTH : 0);
  let q = { ...s };
  const at: number[] = [s.tick];
  const gains: number[] = [];
  for (let i = 0; i < 400 && at.length < 6 && !q.crashes && !q.scrapes; i++) {
    const was = { ...q };
    hoverSkimAdvance(q, beat(q));
    if (q.skips > was.skips) { at.push(q.tick); gains.push(q.gain - was.gain); }
  }
  ok(at.length === 6 && q.chain === 6 && q.scrapes + q.crashes === 0, `in rhythm it skips on and on (${at.length} hits, chain ${q.chain}, scrapes ${q.scrapes}, crashes ${q.crashes})`);
  const beats = at.slice(1).map((t, i) => t - at[i]!);
  ok(beats.every((b) => b >= 24 && b <= HK_CHAIN_TICKS), `each a separate hit, ${Math.min(...beats)} to ${Math.max(...beats)} ticks apart`);
  ok(gains.slice(1).every((g, i) => g > gains[i]! - 4_000) && HK_SKIP_GAIN.every((g, i) => i === 0 || g > HK_SKIP_GAIN[i - 1]!), "each worth more than the last, to a limit");
  const left = until(s, (v) => v.popAt === v.tick || v.crashes > 0, 0).s;
  ok(until(left, (v) => v.scrapes + v.crashes > 0, 0, 400).s.scrapes + until(left, (v) => v.scrapes + v.crashes > 0, 0, 400).s.crashes > 0, "left alone, the nose tips on and it ends in a scrape or a crash: the rhythm is the skill");
  const at30 = until(air({ y: 780 * FP, a: 9_000, vy: 100_000 }, [floor(800)]), (v) => v.popAt === v.tick).s;
  ok(at30.pop === HK_POP_SCRAPE && at30.scrapes === 1 && at30.chain === 0 && at30.crashes === 0, "too tipped is a scrape: some speed and the chain lost, no hold");
  ok(until(air({ y: 780 * FP, a: 9_000, vy: 100_000, gain: 90_000 }, [floor(800)]), (v) => v.popAt === v.tick).s.gain < 45_000, "a scrape costs about half the momentum");
  ok(until(air({ y: 640 * FP }, [floor(800)]), (v) => v.popAt === v.tick).s.pop === HK_POP_SCRAPE, "dropped from too high it comes in too steep: a scrape, not a skip");
  ok(until(air({ y: 780 * FP, a: 20_000, vy: 100_000 }, [floor(800)]), (v) => v.popAt === v.tick).s.crashes === 1, "further over than that is a crash");
  ok(until(air({ y: 780 * FP }, [floor(800, 0)]), (v) => v.popAt === v.tick).s.crashes === 1, "an unlit face can't be skipped off");
  const under = until(air({ y: 330 * FP, a: 32_768, vy: -200_000 }, [roof(300)]), (v) => v.popAt === v.tick).s;
  ok(under.pop === HK_POP_SKIP && under.vy >= HK_KICK, "upside down it skips off the underside of a ledge");
  const power = until(air({ y: 780 * FP, dive: 640_000, vy: 100_000 }, [floor(800)]), (v) => v.popAt === v.tick).s;
  ok(power.pop === HK_POP_POWER && power.powers === 1 && power.gain === HK_SKIP_GAIN[0]! + HK_POWER_GAIN, "after a dive driven upside down the touch is a power skip, worth more");
}

/* 6. The roll. */
{
  for (const side of [HK_LEFT, HK_RIGHT]) {
    const r = until(air({ y: 500 * FP }), (s) => s.rolls === 1 || s.crashes > 0, side, 200);
    ok(r.s.rolls === 1 && r.s.pop === HK_POP_ROLL && r.s.gain > HK_ROLL_GAIN[0]! * 0.99 && r.n > 24 && r.n < 90, `one engine held goes right over and round in ${(r.n / 60).toFixed(2)} s and pays`);
  }
  const half = run(run(air({ y: 500 * FP }), 26, HK_LEFT), 60, (s) => (s.a > 0 ? HK_RIGHT : 0));
  ok(half.rolls === 0, "a half roll taken back pays nothing");
  ok(HK_ROLL_GAIN[0]! > 2 * HK_SKIP_GAIN[0]! && HK_ROLL_GAIN.every((g, i) => i === 0 || g > HK_ROLL_GAIN[i - 1]!), "a roll gives more than two skips, and more in a chain");
  // Real time: the same stretch of air with one roll in it, and without.
  const level = (s: HoverSkimState) => (s.y > 465 * FP || Math.abs(hkWrap(s.a)) > 1_500 ? HK_BOTH : 0);
  const fly = (s: HoverSkimState, i: number) => (i < 38 ? HK_LEFT : s.rolls || i > 70 ? level(s) : 0);
  const rolled = run(air(), 300, fly);
  const plain = run(air(), 300, level);
  const saved = (((rolled.x - plain.x) / plain.vx) * 256) / 60;
  ok(rolled.rolls === 1 && rolled.crashes === 0 && saved > 0.8, `one roll in five seconds of clear air saves ${saved.toFixed(2)} s`);
  const near = until(air({ y: 740 * FP }, [floor(800)]), (s) => s.rolls + s.crashes + s.scrapes > 0, HK_LEFT, 200).s;
  ok(near.rolls === 0 && near.crashes + near.scrapes === 1, "a roll begun too near a ledge ends on it");
}

/* 7. The crash. */
{
  const wall: HkSolid = { x: 2_100, y: 300, w: 60, h: 400, lit: 0, hue: 0 };
  const hit = until(air({ gain: 100_000 }, [wall]), (s) => s.crashes > 0, (s) => (s.y > 465 * FP ? HK_BOTH : 0)).s;
  ok(hit.vx === 0 && hit.vy === 0 && hit.gain === 0 && hit.chain === 0 && hit.hold === HK_HOLD[0] && !hit.ended, "into a wall: all speed lost, held, the race still on");
  const held = run(hit, HK_HOLD[0]! - 1);
  ok(held.x === hit.x && held.hold === 1, "nothing moves forward while held");
  const back = run(hit, HK_HOLD[0]!);
  ok(back.hold === 0 && back.safe === HK_SAFE_TICKS && Math.abs(back.a) < 400 && (back.y < 300 * FP || back.y > 700 * FP), "then level in the nearest clear air, safe for a moment");
  ok(run(back, HK_SAFE_TICKS, (s) => (s.vy > 0 ? HK_BOTH : 0)).crashes === 1, "and off again without a second crash");
  ok(HK_HOLD[0] === 30 && HK_HOLD.at(-1) === 90 && HK_HOLD.every((h, i) => i === 0 || h > HK_HOLD[i - 1]!), "half a second held, growing to one and a half");
  const third = until(air({ crashes: 2 }, [wall]), (s) => s.crashes > 2, (s) => (s.y > 465 * FP ? HK_BOTH : 0)).s;
  ok(third.hold === HK_HOLD[2] && until(air({ crashes: 11 }, [wall]), (s) => s.crashes > 11, (s) => (s.y > 465 * FP ? HK_BOTH : 0)).s.hold === 90, "longer with each crash, never past that");
  ok(until(air({ y: 900 * FP, vy: 300_000 }), (s) => s.crashes > 0).s.crashes === 1 && HK_HIGH === 930, "the very bottom counts as a crash");
}

/* 8. The score and the replay. */
{
  const base = game.init(1);
  const len = hoverSkimLength(base.course);
  const parts = (s: HoverSkimState) => hoverSkimStdParts(s)!.map((p) => p.points).join();
  const at = (seconds: number): HoverSkimState => ({ ...base, acted: 1, ended: 1, x: base.course.len * FP, tick: G + seconds * 60 });
  ok(parts(at(60)) === "150,50" && parts(at(50)) === "150,50" && parts(at(75)) === "150,25" && parts(at(90)) === "150,0", "the line pays 150 and up to 50 for the time, all of it level with the course's best run (60 s here), none at the 90 s");
  const short = (share: number): HoverSkimState => ({ ...base, acted: 1, ended: 2, tick: HK_RUN_TICKS, x: HK_COURSE_START_X + Math.floor(len * share) });
  ok(game.score(short(0.9999)) === 149 && game.score(short(0.5)) >= 74 && game.score(short(0.5)) <= 75 && game.score(short(0)) === 1, "short of the line 0 to 149 for the distance (1 for having played)");
  ok(game.score({ ...short(0.4), crashes: 9 }) === game.score({ ...short(0.4), skips: 40, rolls: 20, powers: 9 }), "skips, rolls and crashes pay nothing of their own");
  const idleRun = run(base, HK_RUN_TICKS + 10);
  ok(idleRun.ended === 2 && idleRun.tick === HK_RUN_TICKS && hoverSkimTicks(idleRun) === 90 * 60 && game.score(idleRun) === 0, "an untouched run goes the whole 90 s and scores 0");
  let worst = 0;
  for (const level of LEVELS) for (const [seed, best] of HOVER17_DEALS[level].slice(0, 6)) {
    const g = hoverSkimGameFor(level, best);
    for (const act of [HK_BOTH, HK_LEFT, HK_RIGHT]) worst = Math.max(worst, g.score(run(g.init(seed), HK_RUN_TICKS, act)));
  }
  ok(worst < 100, `an engine held all the way, or both, never pays 100 (${worst})`);

  const p = hoverSkimProofs().normal[1]!;
  const g = hoverSkimGameFor("normal", p.best);
  // A scruffy flight: every seventh change of the proof run missed.
  const f: HkFlight = hkPlay(p.seed, "normal", p.best, p.acts.filter((_, i) => i % 7 !== 3));
  const send = (o: object = {}) => encodeHoverSkimRun({ seed: p.seed, claimedScore: g.score(f.state), events: f.events, endTick: f.state.tick, checkpoints: f.checkpoints, ...o });
  const good = replayHoverSkimRun(p.seed, send(), "normal", p.best);
  ok(!good.flagged && good.score === g.score(f.state) && JSON.stringify(good.state) === JSON.stringify(f.state) && good.score > 0 && good.score < 200 && hoverSkimFlown(good.state) > 0, `a scruffy one replays to the same state (${good.score})`);
  const liar = replayHoverSkimRun(p.seed, send({ claimedScore: 200 }), "normal", p.best);
  ok(liar.flagged && liar.score === good.score, "a claimed score is flagged and never used");
  ok(replayHoverSkimRun(p.seed, send({ checkpoints: f.checkpoints.map((c, i) => (i === 4 ? { ...c, checksum: c.checksum ^ 1 } : c)) }), "normal", p.best).desyncTick === f.checkpoints[4]!.tick, "a changed checkpoint is caught at its tick");
  ok(JSON.stringify(hoverSkimCheckpoint(f.state)) === JSON.stringify(hoverSkimCheckpoint({ ...f.state, pop: 9, popAt: 3 })), "what is only drawn is outside the checksum");
}

if (failures.length) {
  for (const f of failures.slice(0, 60)) console.log(`FAIL ${f}`);
  console.log(`hoverSkim-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`hoverSkim-check: all ${checks} checks passed`);
