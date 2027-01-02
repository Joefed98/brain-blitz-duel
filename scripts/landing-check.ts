/**
 * Landing Lights (Dec 2026, landingRev 1): the sim's rules, its scoring and its determinism (lib/arcade/landing.ts).
 *
 *  1. The line's end leads the finger by 42 px (easing in over the first 24 px of the drag) and stays on the field.
 *  2. A press grabs the nearest plane within 30 px (a 60 px target); further away grabs nothing.
 *  3. A path that ends on the runway of the plane's colour (from 20 px short of the threshold to half its length) clears
 *     it to land: it flies the path, lands at the threshold and counts 1. On another colour's runway it does not land.
 *  4. A low-fuel plane landed counts 2; one whose fuel runs out (25 s) diverts: no landing, no touch, 5 off Clean.
 *  5. Two planes closer than 84 px for over 1 s are one close call (5 off Clean); closer than 36 px they touch and the
 *     run ends there.
 *  6. The standard's split: Landings 120 (full at the level's goal), Survive 50 (the share of the 75 s without a touch),
 *     Clean 30; the design page's examples (190 and 126), a run with no input 0, and every level's spec.
 *  7. Determinism: integers only in the state, the same log replays to the same checkpoints, no wall clock or
 *     Math.random in the sim or the deal, and every deal is a function of (seed, level).
 *  8. The bounds rule: every kind's drawn body reaches within 2 px of the touch radius.
 */
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  landingAdvance,
  landingCheckpoint,
  landingInit,
  landingIsOver,
  landingLevelSpec,
  landingScoreParts,
  landingStdSpec,
  llLineEnd,
  LANDING_LEVELS,
  LL_CLOSE_COST,
  LL_FP,
  LL_FUEL_TICKS,
  LL_GRAB,
  LL_H,
  LL_INPUT,
  LL_KIND_HELI,
  LL_KIND_JET,
  LL_KIND_PROP,
  LL_OFF,
  LL_R,
  LL_RUN_TICKS,
  LL_RUNWAYS,
  LL_W,
  type LandingArrival,
  type LandingLevel,
  type LandingState,
} from "../src/lib/arcade/landing";
import { dealLanding } from "../src/lib/arcade/landingDeal";
import { landingArtReach } from "../src/lib/arcade/landing.renderer";
import { replayLandingRun, type LandingPuzzleData } from "../src/lib/duel/landing";
import { landingPhoneRun } from "./landing-run";

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}

const ev = (t: number, x: number, y: number, down: boolean): ArcadeInputEvent => ({ t, k: LL_INPUT, a: x, b: y, c: down ? 1 : 0 });
/** Runs a state on, applying one event a tick from `plan` (tick → event). */
function run(s: LandingState, until: number, plan: Map<number, ArcadeInputEvent> = new Map()): LandingState {
  while (s.tick < until && !landingIsOver(s)) landingAdvance(s, plan.get(s.tick + 1) ?? null);
  return s;
}
const at = (p: { x: number; y: number }) => ({ x: Math.round(p.x / LL_FP), y: Math.round(p.y / LL_FP) });

/* ---- 1. the line's end ---- */
{
  const a = llLineEnd(100, 400, 100, 400);
  const b = llLineEnd(100, 400, 112, 400);
  const c = llLineEnd(100, 400, 100, 300);
  const d = llLineEnd(100, 400, 100, 20);
  ok(a.x === 100 && a.y === 400, "the line starts at the press (no lead before the finger moves)");
  ok(b.y === 400 - Math.trunc((LL_OFF * 12) / 24), `half way through the ease the lead is 21 px (${400 - b.y})`);
  ok(c.y === 300 - LL_OFF && c.x === 100, `past 24 px of drag the line's end is 42 px above the finger (${300 - c.y})`);
  ok(d.y === 0, "the line's end stays on the field");
}

/* ---- 2 and 3. grabbing and landing ---- */
// One orange plane from the left edge at y 300, heading right; the orange runway's threshold is (79, 218), heading east.
const ORANGE: LandingArrival = [1, -14, 300, 180, 300, 0, LL_KIND_PROP, 0];
function onePlane(level: LandingLevel = "normal", arrivals: LandingArrival[] = [ORANGE]): LandingState {
  return run(landingInit(level, arrivals), 120);
}
/** A drag from the plane to a finger end point (fx, fy), one step a tick, released there. */
function dragTo(s: LandingState, fx: number, fy: number, from?: { x: number; y: number }): Map<number, ArcadeInputEvent> {
  const p = from ?? at(s.planes[0]!);
  const plan = new Map<number, ArcadeInputEvent>();
  let t = s.tick + 1;
  plan.set(t++, ev(t - 1, p.x, p.y, true));
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    const x = Math.round(p.x + ((fx - p.x) * i) / steps);
    const y = Math.round(p.y + ((fy - p.y) * i) / steps);
    plan.set(t, ev(t, x, y, true));
    t++;
  }
  plan.set(t, ev(t, fx, fy, false));
  return plan;
}
{
  const s = onePlane();
  const p = at(s.planes[0]!);
  const near = run(landingAdvance(structuredClone(s), ev(s.tick + 1, p.x + LL_GRAB - 1, p.y, true)), s.tick + 1);
  ok(near.sel === s.planes[0]!.id, "a press 29 px from a plane grabs it");
  const far = landingAdvance(structuredClone(s), ev(s.tick + 1, p.x + LL_GRAB + 2, p.y, true));
  ok(far.sel === -1 && far.held === 1, "a press 32 px away grabs nothing");
  // Drag so the line's end finishes on the orange runway's threshold (finger 42 px below it).
  const rw = LL_RUNWAYS[0]!;
  const good = structuredClone(s);
  run(good, good.tick + 20, dragTo(good, rw.x + 30, rw.y + LL_OFF));
  ok(good.planes[0]?.ok === 1 && !good.landings.length, "a path ending on its own colour's runway is cleared to land");
  run(good, good.tick + 600);
  ok(good.landings.length === 1 && good.pts === 1 && good.landings[0]!.fuel === 0, `it flies the path and lands, counting 1 (${good.landings.length}, ${good.pts})`);
  // The same drag to the lime runway (another colour) does not land.
  const lime = LL_RUNWAYS[2]!;
  const wrong = structuredClone(s);
  run(wrong, wrong.tick + 20, dragTo(wrong, lime.x + 30, lime.y + LL_OFF));
  ok(wrong.planes[0]?.ok === 0, "a path ending on another colour's runway is not cleared");
  run(wrong, wrong.tick + 600);
  ok(wrong.landings.length === 0, "and the plane does not land");
  // Ending past half the runway is not cleared either.
  const long = structuredClone(s);
  run(long, long.tick + 20, dragTo(long, rw.x + Math.floor((rw.len * 3) / 4), rw.y + LL_OFF));
  ok(long.planes[0]?.ok === 0, "a path ending past half the runway is not cleared");
}

/* ---- 4. low fuel ---- */
{
  const fuelled: LandingArrival = [1, -14, 300, 180, 300, 0, LL_KIND_PROP, 1];
  const s = onePlane("normal", [fuelled]);
  // It arrives on tick 1 with 25 s of fuel and burns a tick's worth on every tick from that one.
  ok(s.planes[0]!.fuel === LL_FUEL_TICKS - s.tick, `a low-fuel plane arrives with 25 s of fuel (${s.planes[0]!.fuel} left at tick ${s.tick})`);
  const landed = structuredClone(s);
  const rw = LL_RUNWAYS[0]!;
  run(landed, landed.tick + 20, dragTo(landed, rw.x + 30, rw.y + LL_OFF));
  run(landed, landed.tick + 600);
  ok(landed.pts === 2 && landed.landings[0]?.fuel === 1, `a low-fuel landing counts 2 (${landed.pts})`);
  const left = structuredClone(s);
  run(left, 1 + LL_FUEL_TICKS + 5);
  ok(left.diverts.length === 1 && left.planes.length === 0 && left.crash === null && left.pts === 0, "an empty tank diverts the plane: no landing, no touch");
  ok(landingScoreParts({ ...left, tick: LL_RUN_TICKS, acted: 1 }).clean === 30 - 5, "a diversion costs 5 off Clean");
}

/* ---- 5. close calls and touches ---- */
{
  // Two planes on parallel tracks 60 px apart (inside 84, outside 36): one close call after 1 s, never a touch.
  const pair: LandingArrival[] = [
    [1, -14, 300, 360, 300, 1, LL_KIND_PROP, 0],
    [1, -14, 360, 360, 360, 2, LL_KIND_PROP, 0],
  ];
  const s = run(landingInit("normal", pair), 200);
  ok(s.close === 1 && s.crash === null, `two planes 60 px apart for over 1 s are one close call (${s.close})`);
  const short = run(landingInit("normal", pair), 1 + 59);
  ok(short.close === 0 && short.warns.length === 1, "under 1 s it is a red ring, not yet a close call");
  // Head on: they touch, and the run ends there.
  const head: LandingArrival[] = [
    [1, -14, 300, 180, 300, 1, LL_KIND_PROP, 0],
    [1, 374, 300, 180, 300, 2, LL_KIND_PROP, 0],
  ];
  const h = run(landingInit("normal", head), LL_RUN_TICKS);
  ok(h.crash !== null && landingIsOver(h) && h.tick === h.crash.tick, `two planes closer than 36 px touch and end the run (${h.crash?.tick})`);
  ok(h.crash !== null && Math.abs(h.crash.x / LL_FP - 180) <= 2, "the touch is where they met");
}

/* ---- 6. the standard's split ---- */
{
  const goal = landingLevelSpec("normal", 1).goal;
  const base = landingInit("normal", []);
  const win = landingScoreParts({ ...base, acted: 1, tick: LL_RUN_TICKS, pts: goal, close: 2 });
  ok(win.core === 120 && win.survive === 50 && win.clean === 20 && win.score === 190, `the design's win: 120 + 50 + 20 = 190 (${JSON.stringify(win)})`);
  const loss = landingScoreParts({ ...base, acted: 1, tick: 48 * 60, pts: 15, close: 1, crash: { tick: 48 * 60, a: 0, b: 1, x: 0, y: 0 } });
  ok(loss.core === 69 && loss.survive === 32 && loss.clean === 25 && loss.score === 126, `the design's loss: 69 + 32 + 25 = 126 (${JSON.stringify(loss)})`);
  const perfect = landingScoreParts({ ...base, acted: 1, tick: LL_RUN_TICKS, pts: goal + 9 });
  ok(perfect.score === 200, "the goal met, the 75 s flown, no close call: 200 (landings past the goal add nothing)");
  ok(landingScoreParts({ ...base, tick: LL_RUN_TICKS }).score === 0, "a run with no input scores 0 (Survive and Clean need a touch of the screen)");
  ok(landingScoreParts({ ...base, acted: 1, tick: LL_RUN_TICKS, close: 9 }).clean === 0, "Clean never goes below 0");
  ok(LL_CLOSE_COST === 5, "a close call costs 5");
  for (const level of LANDING_LEVELS) {
    const spec = landingStdSpec(level);
    ok(spec.parts.reduce((n, p) => n + p.max, 0) === 200 && spec.parts[0]!.of === landingLevelSpec(level).goal, `${level}: the parts add to 200 and Landings is full at the goal (${landingLevelSpec(level).goal})`);
    ok(landingStdSpec(level) === spec, `${level}: one spec object a level`);
  }
  const g = LANDING_LEVELS.map((l) => landingLevelSpec(l, 2));
  ok(g[0]!.rws === 2 && g[1]!.rws === 3 && g[2]!.rws === 3 && g[3]!.rws === 4, "runways 2 / 3 / 3 / 4 (the design page)");
  ok(g[0]!.maxAir === 4 && g[1]!.maxAir === 6 && g[2]!.maxAir === 8 && g[3]!.maxAir === 10, "up to 4 / 6 / 8 / 10 planes in the air");
  ok(g[0]!.goal === 18 && g[1]!.goal === 26 && g[2]!.goal === 32 && g[3]!.goal === 38, "goals 18 / 26 / 32 / 38");
  // landingRev 3 (the level pace, 2 Jan 2027): the same runways and kinds, room between the planes and goals to fit.
  const q = LANDING_LEVELS.map((l) => landingLevelSpec(l, 3));
  ok(q.map((l) => l.maxAir).join() === "3,4,6,8" && q.map((l) => l.goal).join() === "10,18,24,30", "revision 3: up to 3 / 4 / 6 / 8 in the air, goals 10 / 18 / 24 / 30");
  ok(q.every((l, i) => l.rws === g[i]!.rws && l.fuel === g[i]!.fuel && l.jetEvery > 0 === g[i]!.jetEvery > 0 && l.heliEvery === g[i]!.heliEvery), "revision 3: the same runways, fuel, jets and helicopters");
  // landingRev 4 (the second lap): fewer planes up on Easy, slower ones further apart on Expert; the rest is revision 3's.
  const q4 = LANDING_LEVELS.map((l) => landingLevelSpec(l));
  ok(q4.map((l) => l.maxAir).join() === "2,4,6,8" && q4.map((l) => l.goal).join() === "10,18,24,28", "revision 4: up to 2 / 4 / 6 / 8 in the air, goals 10 / 18 / 24 / 28");
  ok(q4.every((l, i) => l.rws === q[i]!.rws && l.fuel === q[i]!.fuel && l.jetEvery === q[i]!.jetEvery && l.heliEvery === q[i]!.heliEvery), "revision 4: the same runways, fuel, jets and helicopters");
  ok(!g[0]!.fuel && g[1]!.fuel && g[2]!.fuel && g[3]!.fuel, "low-fuel planes from Normal up");
  ok(!g[0]!.jetEvery && !g[1]!.jetEvery && g[2]!.jetEvery > 0 && g[3]!.jetEvery > 0 && !g[2]!.heliEvery && g[3]!.heliEvery > 0, "jets on Hard and Expert, helicopters on Expert");
}

/* ---- 7. determinism ---- */
{
  for (const level of LANDING_LEVELS) {
    const seed = 0x51d + level.length;
    const a = dealLanding(seed, level);
    const b = dealLanding(seed, level);
    ok(JSON.stringify(a) === JSON.stringify(b), `${level}: the deal is a function of (seed, level)`);
    ok(a.arrivals.every((r) => r.every((v) => Number.isInteger(v))), `${level}: the schedule is integers`);
    const kinds = new Set(a.arrivals.map((r) => r[6]));
    ok(level === "expert" ? kinds.has(LL_KIND_HELI) : !kinds.has(LL_KIND_HELI), `${level}: helicopters only on Expert`);
    ok(level === "hard" || level === "expert" ? kinds.has(LL_KIND_JET) : !kinds.has(LL_KIND_JET), `${level}: jets only on Hard and Expert`);
    ok(a.arrivals.every((r) => r[1] < 0 || r[1] > LL_W || r[2] < 0 || r[2] > LL_H), `${level}: every plane arrives from outside the field`);
    const puzzle: LandingPuzzleData = { type: "landing", landingRev: 1, ...(level !== "normal" ? { level } : {}), seed, arrivals: a.arrivals };
    const r1 = landingPhoneRun(puzzle, a.events);
    const r2 = landingPhoneRun(puzzle, a.events);
    ok(r1.answer === r2.answer, `${level}: the same log replays to the same run and checkpoints`);
    let ints = true;
    const seen: number[] = [];
    const rep = replayLandingRun(puzzle, r1.answer, (s) => {
      if (s.tick % 60 === 0) seen.push(landingCheckpoint(s).checksum);
      for (const p of s.planes) if (![p.x, p.y, p.vx, p.vy, ...p.path].every(Number.isInteger)) ints = false;
    });
    ok(ints, `${level}: every plane's position, velocity and path stay integers`);
    ok(rep.score === 200 && !rep.flagged && rep.desyncTick === null, `${level}: the replay agrees with the phone (${rep.score}, ${rep.desyncTick})`);
  }
  // The sim: no wall clock, no Math.random, no float maths. The deal (run once on the server and stored, like every
  // generator) draws from its seeded generator and never reads a clock or Math.random.
  const strip = (file: string) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  ok(!/Math\.random|Date\.now|performance\.now|new Date|Math\.(sin|cos|atan2|sqrt|hypot|pow)\b/.test(strip("src/lib/arcade/landing.ts")), "the sim: no wall clock, Math.random or float maths");
  ok(!/Math\.random|Date\.now|performance\.now|new Date/.test(strip("src/lib/arcade/landingDeal.ts")), "the deal: no wall clock or Math.random");
}

/* ---- 8. the bounds rule ---- */
for (const kind of [LL_KIND_PROP, LL_KIND_JET, LL_KIND_HELI]) {
  const reach = landingArtReach(kind);
  ok(Math.abs(reach - LL_R) <= 2, `kind ${kind}: the drawn body reaches ${reach.toFixed(1)} px, within 2 px of the ${LL_R} px touch radius`);
}

console.log(`${failed ? "FAIL" : "PASS"}: landing-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
