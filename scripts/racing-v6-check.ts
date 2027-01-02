/**
 * racing-v6-check (22 Dec 2026, the agreed gameplay decisions; docs/gameplay/games/racing.md, docs/arcade-standard/racing.md
 * "racingRev 6"): Apex racingRev 6.
 *
 *  1. Every dealt deal reaches 200: a seed only picks the circuit, so the oracle's log on each circuit at each level is
 *     replayed through gradeAnswer on every seed of that level's proved deal. Also without the lane and without the push.
 *  2. The deal: racingRev 6 at every level with its stored settings; racingPreAgreed deals racingRev 5 as before.
 *  3. The score: the race 0-149 by distance, 150 at the flag, up to 50 on time; a faster finish never scores less; clean
 *     sectors, average speed and the push score nothing.
 *  4. Push-to-pass: once a race, only on the pit straight (never on the launch), two seconds, ended by braking; it holds the
 *     throttle itself and is faster than the same straight without it; ignored on racingRev 5.
 *  5. The lanes: open at the mouth and the exit, the barrier holds the car on its side between them within its drawn
 *     thickness, the lane is tarmac, wide enough for the car at every level, and shorter; missing it costs time.
 *  6. racingRev 5 without the new inputs drives as racingRev 6 does off the lane and without the push, tick for tick.
 *  7. The buzzer: an unfinished race scores under 150, a played run at least 1, an untouched run 0.
 *  8. The words: the help, the intro line and the level lines are racingRev 6's.
 */
import {
  racingAltBand, racingAltMouth, racingAltOf, racingAltZone, racingCheckpoint, racingCircuitOf, racingGameFor, racingLevelOf, racingPushReady, racingSegAt,
  racingStdParts, racingTrackOf, racingPushZone, RACING_CAR_HALF, RACING_CHECKPOINT_INTERVAL, RACING_CIRCUITS, RACING_INPUT_PUSH, RACING_INPUT_STICK, RACING_LAP_SEGS,
  RACING_REV_DEALT, RACING_RUN_TICKS, RACING_SEG, RACING_TOTAL, RACING_V2_GO, RACING_V6_STD_SPEC, RACING_V6_TRIAL, type RacingLevelSettings, type RacingState,
} from "../src/lib/arcade/racing";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LAT_M, WALL_T_M } from "../src/lib/three/games/racing3dLayout";
import { encodeRacingRun, replayRacingRun } from "../src/lib/duel/racing";
import { RACING_DEAL_V4 } from "../src/lib/duel/racingDealV4.server";
import { RACING_DEAL_V5_EASY } from "../src/lib/duel/racingDealV5Easy.server";
import { RACING_DEAL_V5_HARD } from "../src/lib/duel/racingDealV5Hard.server";
import { RACING_DEAL_V5_EXPERT } from "../src/lib/duel/racingDealV5Expert.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import type { RacingPuzzleData } from "../src/lib/duel/types";
import { racingPuzzle } from "../src/puzzles/racing";
import { RACING_V6_NOTES } from "../src/lib/levels/levelNotes";
import { dealAt } from "./level-tune";
import { oracleRun, racingV6Drive, racingV6Oracle } from "./racing-oracle";

let passes = 0;
let failures = 0;
const ok = (cond: boolean, label: string): void => {
  if (cond) passes++;
  else {
    failures++;
    console.log(`  FAIL: ${label}`);
  }
};
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const DEALS = { easy: RACING_DEAL_V5_EASY, normal: RACING_DEAL_V4, hard: RACING_DEAL_V5_HARD, expert: RACING_DEAL_V5_EXPERT };
const secs = (s: RacingState) => (s.finishTick - RACING_V2_GO) / 60;
const pts = (s: RacingState) => Object.fromEntries(racingStdParts(s)!.map((p) => [p.key, p.points]));
/** A log's wire form, its checkpoints taken as the phone takes them. */
function wire(seed: number, events: readonly ArcadeInputEvent[], lv: RacingLevelSettings | null, rev = 6): { raw: string; end: RacingState } {
  const g = racingGameFor(rev, lv);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = g.init(seed) as RacingState;
  const checkpoints = [];
  while (!g.isOver(s)) {
    s = g.step(s, at.get(s.tick + 1) ?? null) as RacingState;
    if (s.tick % RACING_CHECKPOINT_INTERVAL === 0) checkpoints.push(racingCheckpoint(s));
  }
  return { raw: encodeRacingRun({ seed, claimedScore: g.score(s), events: [...events], endTick: s.tick, checkpoints }), end: s };
}

/* 1 and 2. The deals, at 200. */
// racingRev 7 is dealt since 2 Jan 2027 (the difficulty pass): this check proves the stamp before it.
setDealPin("arcadePreDifficulty", true);
const puzzles = Object.fromEntries(LEVELS.map((l) => [l, dealAt("racing", l, 0) as RacingPuzzleData])) as Record<(typeof LEVELS)[number], RacingPuzzleData>;
for (const l of LEVELS) {
  const p = puzzles[l];
  const lv = racingLevelOf(p.racingLevel);
  ok(p.racingRev === 6 && RACING_REV_DEALT === 7 && DEALS[l].includes(p.seed), `${l}: rooms dealt racingRev 6 until 2 Jan 2027 from the level's proved deal`);
  ok(l === "normal" ? lv === null : !!lv && lv.wall === RACING_V6_TRIAL.levels[l].wall && JSON.stringify(lv.time) === JSON.stringify(RACING_V6_TRIAL.levels[l].time) && lv.pace === undefined && lv.cleanFull === undefined, `${l}: the deal stamps its own walls and target times, and no pace figures`);
  for (let c = 0; c < RACING_CIRCUITS.length; c++) {
    const on = DEALS[l].filter((s) => racingCircuitOf(s) === c);
    const best = racingV6Oracle(on[0]!, lv);
    let full = 0;
    for (const seed of on) {
      const { raw } = wire(seed, best.events, lv);
      const g = gradeAnswer({ ...p, seed }, raw, 0);
      const d = g.detail as Record<string, unknown> | undefined;
      if (g.score === 200 && d?.["flagged"] !== true) full++;
    }
    ok(on.length >= 50 && full === on.length, `${l} ${RACING_CIRCUITS[c]!.name}: ${full} of ${on.length} dealt seeds at 200 through the server`);
    ok(best.state.alts === 2 && (best.state.pushAt ?? 0) > 0 && best.events.length < 2000, `${l} ${RACING_CIRCUITS[c]!.name}: the fastest run takes the lane on both laps and uses the push`);
    const road = racingV6Drive(on[0]!, { lane: false, pushFrom: null }, lv).state;
    const lane = racingV6Drive(on[0]!, { lane: true, pushFrom: null }, lv).state;
    ok(lane.finishTick > 0 && lane.finishTick < road.finishTick, `${l} ${RACING_CIRCUITS[c]!.name}: the lane is quicker driven well (${secs(lane).toFixed(2)} s, the road ${secs(road).toFixed(2)} s)`);
    console.log(`  ${l.padEnd(7)}${RACING_CIRCUITS[c]!.name.padEnd(13)} ${full} seeds at 200; road ${secs(road).toFixed(2)} s, lane ${secs(lane).toFixed(2)} s, with the push ${secs(best.state).toFixed(2)} s`);
  }
}
{
  const was = setDealPin("racingPreAgreed", true);
  const n = dealAt("racing", "normal", 0) as RacingPuzzleData;
  const h = dealAt("racing", "hard", 0) as RacingPuzzleData;
  ok(n.racingRev === 5 && !n.racingLevel && h.racingRev === 5 && h.racingLevel?.wall === 98298 && h.racingLevel.cleanFull === 3 && n.seed === puzzles.normal.seed && h.seed === puzzles.hard.seed, "racingPreAgreed deals racingRev 5 with its own settings on the same seeds");
  setDealPin("racingPreAgreed", was);
}

/* 3. The score. */
const g6 = racingGameFor(6);
const SEEDS = [0, 1, 2].map((c) => RACING_DEAL_V4.find((s) => racingCircuitOf(s) === c)!);
{
  ok(RACING_V6_STD_SPEC.parts.map((p) => `${p.key}:${p.max}`).join() === "core:150,time:50", "the parts are the race 150 and the finish time 50");
  SEEDS.forEach((seed, c) => {
    const base = g6.init(seed) as RacingState;
    const fin = (t: number): RacingState => ({ ...base, acted: 1, s: RACING_TOTAL, tick: RACING_V2_GO + t, finishTick: RACING_V2_GO + t });
    const target = RACING_V6_TRIAL.time[c]! * 6;
    ok(g6.score(fin(target)) === 200 && g6.score(fin(target - 300)) === 200 && g6.score(fin(target + 30)) < 200, `circuit ${c + 1}: 200 at the target time and not after it`);
    ok(g6.score(fin(RACING_RUN_TICKS)) === 150, `circuit ${c + 1}: a finish at the buzzer is 150`);
    let falls = true;
    for (let t = target - 60; t < RACING_RUN_TICKS; t++) if (g6.score(fin(t + 1)) > g6.score(fin(t))) falls = false;
    ok(falls, `circuit ${c + 1}: a later finish never scores more`);
    const f = fin(target + 60);
    ok(g6.score(f) === g6.score({ ...f, clean: 8, cleanMask: 255, wallHits: 3, offTicks: 90, pushAt: 900 }), `circuit ${c + 1}: clean sectors, hits and the push score nothing`);
  });
  const base = g6.init(SEEDS[0]!) as RacingState;
  let up = true;
  for (let s = 0; s < RACING_TOTAL; s += RACING_SEG) {
    const here = pts({ ...base, acted: 1, s })["core"]!;
    if (here !== Math.floor((149 * s) / RACING_TOTAL)) up = false;
  }
  ok(up && pts({ ...base, acted: 1, s: RACING_TOTAL - 1 })["core"]! < 150, "unfinished: up to 149 by course progress, in a straight line");
}

/* 4. Push-to-pass. */
{
  const seed = SEEDS[0]!;
  const start = g6.init(seed) as RacingState;
  const track = racingTrackOf(start);
  const at = (seg: number, over: Partial<RacingState> = {}): RacingState => ({ ...start, acted: 1, tick: 2000, s: seg * RACING_SEG, v: 2400, pedal: 100, ...over });
  const push: ArcadeInputEvent = { t: 2001, k: RACING_INPUT_PUSH, a: 1, b: 0, c: 0, d: 0 };
  const ready: number[] = [];
  for (let seg = 0; seg < 2 * RACING_LAP_SEGS; seg++) if (racingPushReady(at(seg))) ready.push(seg);
  const last = track.sections[track.sections.length - 1]!.start;
  const first = track.sections[0]!.len;
  ok(ready.length > 0 && ready.every((s) => racingPushZone(track, s % RACING_LAP_SEGS)) && ready[0] === last && ready[ready.length - 1] === 2 * RACING_LAP_SEGS - 1 && ready.length === 2 * (RACING_LAP_SEGS - last) + first, "ready on the pit straight alone, from the last corner of lap 1 to the flag, never on the launch");
  let s = g6.step(at(last), push) as RacingState;
  ok(s.pushAt === 2001 && s.push! > 0, "the button starts it");
  let ran = 1;
  while ((s.push ?? 0) > 0) (s = g6.step(s, null) as RacingState), ran++;
  ok(ran === RACING_V6_TRIAL.pushTicks && RACING_V6_TRIAL.pushTicks === 120, `it lasts two seconds (${ran} ticks)`);
  ok(!racingPushReady(at(last, { pushAt: 2001 })) && (g6.step(at(1290 + 20, { pushAt: 2001, push: 0 }), push) as RacingState).push === 0, "once a race");
  let b = g6.step(at(last), push) as RacingState;
  b = g6.step(b, { t: 2002, k: RACING_INPUT_STICK, a: 0, b: -100, c: 0, d: 0 }) as RacingState;
  ok(b.push === 0 && b.v < 2400 + 60, "braking ends it");
  ok((g6.step(at(last, { pedal: -100 }), push) as RacingState).pushAt === 0, "it does not start while braking");
  const coast = (p: ArcadeInputEvent | null) => {
    let q = at(last, { pedal: 0 });
    q = g6.step(q, p) as RacingState;
    for (let i = 1; i < 90; i++) q = g6.step(q, null) as RacingState;
    return q;
  };
  ok(coast(push).s > coast(null).s && coast(push).v > 2400, "it holds the throttle down while the thumb is off the stick");
  const flat = (p: ArcadeInputEvent | null) => {
    let q = at(last, { v: 3000 });
    let top = 0;
    q = g6.step(q, p) as RacingState;
    for (let i = 1; i < 110; i++) (q = g6.step(q, null) as RacingState), (top = Math.max(top, q.v));
    return { s: q.s, top };
  };
  ok(flat(push).s > flat(null).s + RACING_SEG && flat(push).top > 3072 && flat(push).top <= RACING_V6_TRIAL.pushVmax, "it is faster than flat out");
  const g5 = racingGameFor(5);
  const s5 = { ...(g5.init(seed) as RacingState), acted: 1, tick: 2000, s: last * RACING_SEG, v: 2400, pedal: 100 };
  ok(JSON.stringify(g5.step(s5, push)) === JSON.stringify(g5.step(s5, null)), "racingRev 5 ignores the push");
}

/* 5. The lanes. */
ok(Math.abs(RACING_V6_TRIAL.divider - WALL_T_M / LAT_M) < 2, "the barrier is as thick as the drawn tyre wall");
for (const l of LEVELS) {
  const lv = racingLevelOf(puzzles[l].racingLevel);
  const g = racingGameFor(6, lv);
  SEEDS.forEach((seed) => {
    const st = g.init(seed) as RacingState;
    const plan = racingAltOf(st)!;
    const band = racingAltBand(st);
    const mouth = racingAltMouth(st);
    const name = `${l} ${plan.name}`;
    ok(band.outer - band.inner > 2 * RACING_CAR_HALF + 4000, `${name}: wide enough for the car (${band.outer - band.inner} for a car of ${2 * RACING_CAR_HALF})`);
    const kerb = lv ? lv.kerb : 73728;
    const run = (x: number, segs: number, from: number, alt: number, drift: number) => {
      let q: RacingState = { ...st, acted: 1, tick: 3000, s: from * RACING_SEG, v: 1200, x: x * plan.side, pedal: 60, steer: drift * plan.side, wheel: drift * plan.side, alt };
      let min = Infinity, max = -Infinity, off = 0;
      while (racingSegAt(q.s) < from + segs) {
        q = g.step(q, null) as RacingState;
        if (racingAltZone(plan, mouth, racingSegAt(q.s)) === 2) {
          min = Math.min(min, q.x * plan.side);
          max = Math.max(max, q.x * plan.side);
          off += q.off;
        }
      }
      return { q, min, max, off };
    };
    const inLane = run(band.centre, 20, plan.from + mouth + 2, 1, -100);
    ok(inLane.min >= band.inner + RACING_CAR_HALF && inLane.off === 0, `${name}: steering at the barrier, the car stays in the lane on tarmac`);
    const onRoad = run(kerb - RACING_CAR_HALF - 2000, 20, plan.from + mouth + 2, 0, 100);
    ok(onRoad.max <= kerb - RACING_CAR_HALF, `${name}: from the road the barrier stops the car at the kerb line`);
    // The way in and out: steer across the open mouth, and the lane holds the car behind the barrier.
    const entered = racingV6Drive(seed, { lane: true, pushFrom: null }, lv).state;
    ok(entered.alts === 2, `${name}: the lane can be entered and left on both laps`);
    const step = (alt: number, x: number) => {
      const q: RacingState = { ...st, acted: 1, tick: 3000, s: (plan.from + mouth + 6) * RACING_SEG, v: 2000, x: x * plan.side, pedal: 0, alt };
      return (g.step(q, null) as RacingState).s - q.s;
    };
    ok(step(1, band.centre) > step(0, 0), `${name}: the lane is the shorter way`);
  });
}
{
  // Missing the opening: the car that aims for the lane late meets the barrier's end and loses time.
  const seed = SEEDS[0]!;
  const st = g6.init(seed) as RacingState;
  const plan = racingAltOf(st)!;
  const kerb = 73728;
  const go = (x: number) => {
    let q: RacingState = { ...st, acted: 1, tick: 3000, s: (plan.from + racingAltMouth(st) - 1) * RACING_SEG, v: 2000, x: x * plan.side, pedal: 100 };
    for (let i = 0; i < 60; i++) q = g6.step(q, null) as RacingState;
    return q;
  };
  const missed = go(kerb - 6000);
  const road = go(0);
  ok(missed.wallHits > 0 && missed.alt === 0 && missed.s < road.s && Math.abs(missed.x) <= kerb, "a car half way over when the mouth closes hits the barrier's end, stays on the road and loses time");
}

/* 6. Off the lane and without the push, racingRev 5's car exactly. */
SEEDS.forEach((seed) => {
  const log = new Map(oracleRun(seed, 5).map((e) => [e.t, e]));
  const a5 = racingGameFor(5);
  let a = a5.init(seed) as RacingState;
  let b = g6.init(seed) as RacingState;
  let same = true;
  while (!a5.isOver(a)) {
    a = a5.step(a, log.get(a.tick + 1) ?? null) as RacingState;
    b = g6.step(b, log.get(b.tick + 1) ?? null) as RacingState;
    if (a.s !== b.s || a.x !== b.x || a.v !== b.v || a.off !== b.off || a.clean !== b.clean) same = false;
  }
  ok(same && a.finishTick === b.finishTick && b.splits?.length === 8 && b.splits[7] === b.finishTick - RACING_V2_GO, `${RACING_CIRCUITS[racingCircuitOf(seed)]!.name}: racingRev 5's fastest log drives the same race on racingRev 6, with eight sector times`);
});

/* 7. The buzzer. */
{
  const seed = SEEDS[2]!;
  const idle = replayRacingRun(seed, wire(seed, [], null).raw, 6);
  ok(idle.score === 0, "an untouched run is 0");
  const tap = replayRacingRun(seed, wire(seed, [{ t: 5, k: RACING_INPUT_STICK, a: 0, b: -100, c: 0, d: 0 }], null).raw, 6);
  ok(tap.score === 1, "a played run is at least 1");
  const half = replayRacingRun(seed, wire(seed, [{ t: 400, k: RACING_INPUT_STICK, a: 0, b: 30, c: 0, d: 0 }], null).raw, 6);
  ok(!half.finished && half.score > 1 && half.score < 150 && !half.flagged && half.state.tick === RACING_V2_GO + RACING_RUN_TICKS, `an unfinished race runs the full 90 s and scores its distance (${half.score})`);
}

/* 8. The words. */
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.racing);
  ok(help.includes("PUSH") && RACING_V6_TRIAL.alts.every((a) => help.includes(a.name)) && !/par pace|Clean sectors/.test(help) && help.includes("150") && help.includes("50"), "the help says racingRev 6's rules and no par pace or clean sectors");
  ok(/150/.test(INTRO_SCORE.racing ?? "") && !/clean sector/i.test(INTRO_SCORE.racing ?? ""), "the intro line says the race and the time");
  for (const l of ["easy", "hard", "expert"] as const) ok(racingPuzzle.introLine?.(puzzles[l]) === RACING_V6_NOTES[l] && !/par/.test(RACING_V6_NOTES[l]), `${l}: its line is racingRev 6's`);
}

console.log(failures ? `FAIL racing-v6-check: ${failures} failed, ${passes} passed` : `racing-v6-check: ${passes} passed, 0 failed`);
process.exit(failures ? 1 : 0);
