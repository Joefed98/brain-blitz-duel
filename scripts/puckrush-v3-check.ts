/**
 * Puck Rush puckRev 3 (23 Dec 2026, Joe's new control: the stick follows the thumb and strikes the puck;
 * docs/gameplay/games/puckrush.md, docs/arcade-standard/puckrush.md). Proves:
 *
 *  1. every dealt deal reaches 200 at a hand's pace: the oracle's strikes score exactly 200 through the server's own replay
 *     at every level (seeds 0–39 and 10000–10039; CHECKS_FULL=1: 0–199 and 10000–10199), one strike a goal, the thumb never
 *     faster than PR3_ORACLE_TRAVEL between strikes and the stick under its top speed in them, inside 3 s a goal;
 *  2. the strike: the puck leaves along the line from the stick's centre through its own, at 21/16 of the stick's speed
 *     into it; a harder strike is faster; a soft one nudges and is no shot; a still stick takes the pace off the puck;
 *  3. the input is felt on its own tick, exactly where the thumb asks within the top speed; lifted, the stick stays put;
 *  4. solid: in wild play the stick and the puck never overlap, the stick keeps to its half, the puck to the table, and
 *     every number in the state is an integer;
 *  5. the keeper: it holds its spot until its delay after the hit has passed, and tapping the puck again never resets it;
 *  6. the score, the quota, the buzzer (a struck puck is played out and counts), the replay and tampering, the grader;
 *  7. no fixed strike scores from more than 80 % of the serves at any level;
 *  8. the art draws the stick where the sim has it and at its radius, and every place a proof needs is on the screen;
 *  9. a thumb that moves on every tick of the run fits the log and the stored answer;
 * 10. rooms deal puckRev 3 with its words; under the pin `puckrushPreStick` puckRev 2 with its own.
 *
 *   bun scripts/puckrush-v3-check.ts [level …] [--full]
 */
import { readFileSync } from "node:fs";
import {
  PR2_TRIAL, PR3_ORACLE_TRAVEL, PR3_TRIAL, PR_HL, PR_HW, PR_INPUT_STICK, PR_LEVEL_ORDER, PR_LIVE, PR_MID, PR_OUT_GOAL, PR_PR, PR_READY,
  PR_RUN_TICKS, PR_SHOW, PR_U, prCanShoot, prDeal, prDealOf, prInit, prStep, prStrikePath, prTryStrike, puckRushGameFor, puckRushScore, puckRushStdParts, type PrLevel, type PrState,
} from "../src/lib/arcade/puckrush";
import { PR_TABLE, prMalletAt } from "../src/lib/arcade/puckrush.renderer";
import { prAtSim, prCamera, prStickTarget } from "../src/lib/arcade/puckrushView";
import { icos, isin } from "../src/lib/arcade/trig";
import { decodePuckRushRun, encodePuckRushRun, replayPuckRushRun } from "../src/lib/duel/puckrush";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { puckRushOracleRun } from "./puckrush-oracle";

// puckRev 4 (2 Jan 2027) is what rooms deal; this check keeps proving puckRev 3 (arcade-difficulty-check has puckRev 4).
setDealPin("arcadePreDifficulty", true);
const args = process.argv.slice(2);
const FULL = process.env["CHECKS_FULL"] === "1" || args.includes("--full");
const levels = PR_LEVEL_ORDER.filter((l) => !args.some((a) => !a.startsWith("--")) || args.includes(l));
const failures: string[] = [];
let passes = 0;
const ok = (cond: boolean, label: string): void => void (cond ? passes++ : failures.push(label));
const parts = (s: PrState): Record<string, number> => Object.fromEntries((puckRushStdParts(s) ?? []).map((p) => [p.key, p.points]));
const n = FULL ? 200 : 40;
const seeds = [...Array.from({ length: n }, (_, i) => i), ...Array.from({ length: n }, (_, i) => 10000 + i)];
const R = PR3_TRIAL.stickR + PR_PR;
const stick = (t: number, a: number, b: number, c = 1) => ({ t, k: PR_INPUT_STICK, a: Math.round(a), b: Math.round(b), c, d: 0 });
const counts: string[] = [];

/** A puck in play at (x, y) with the stick at (mx, my), nothing moving: a bare table to test the strike on. */
function bench(x: number, y: number, mx: number, my: number, over: Partial<PrState> = {}): PrState {
  let s = prInit(7, "easy", 3);
  while (s.phase !== PR_READY) s = prStep(s, null);
  return { ...s, x, y, mx, my, tx: mx, ty: my, ...over };
}

/* 1. Every deal at 200. */
for (const level of levels) {
  let worst = "", slow = 0, travel = 0, fast = 0, extra = 0, moves = 0, proved = 0;
  for (const seed of seeds) {
    const { result, events } = puckRushOracleRun(seed, level, 3);
    const s = result.state;
    if (result.score === 200 && !result.flagged) proved++;
    else worst ||= `seed ${seed}: ${result.score}`;
    if (s.shots !== s.goals || s.hits !== s.goals) extra++;
    slow = Math.max(slow, s.endTick / PR2_TRIAL[level].target);
    moves = Math.max(moves, events.length);
    // The thumb's own speed: between strikes, and in them.
    const deal = prDeal(seed, level, 3);
    const strikes = deal.proof.map((p) => (p.b * 16) / (16 + PR3_TRIAL.bounce));
    for (let i = 1; i < events.length; i++) {
      if (events[i]!.t !== events[i - 1]!.t + 1) continue;
      const d = Math.hypot(events[i]!.a - events[i - 1]!.a, events[i]!.b - events[i - 1]!.b);
      fast = Math.max(fast, d);
      if (d <= PR3_ORACLE_TRAVEL + 2) travel = Math.max(travel, d);
    }
    if (strikes.some((v) => v > PR3_TRIAL.stickMax)) extra++;
  }
  counts.push(`${level} ${proved} of ${seeds.length}`);
  ok(!worst && proved === seeds.length, `200: every ${level} deal (${seeds.length} seeds) scores exactly 200 through the server replay (${worst})`);
  ok(extra === 0, `200: at ${level} each goal is one strike and one shot, inside the stick's top speed (${extra} runs off)`);
  ok(slow <= PR3_TRIAL.parPerGoal, `200: the slowest ${level} run takes ${(slow / 60).toFixed(2)} s a goal, inside full Speed's ${PR3_TRIAL.parPerGoal / 60} s`);
  ok(fast < PR3_TRIAL.stickMax && travel <= PR3_ORACLE_TRAVEL + 2, `200: at ${level} the thumb stays at a hand's pace (${((fast / PR_U) * 60).toFixed(1)} table units a second at most)`);
  ok(moves < PR_RUN_TICKS, `200: at ${level} at most ${moves} inputs a run`);
}

/* 1b. Two Expert deals whose keeper and bar leave almost no spot provable at the first three waits (found by a search of 1,800
   Expert seeds on 23 Dec 2026): dealt from the wider search, and at 200 like the rest. */
if (levels.includes("expert")) for (const seed of [1452585730, 1076694120]) {
  const { result } = puckRushOracleRun(seed, "expert", 3);
  ok(result.score === 200 && !result.flagged, `200: the hard-to-deal Expert seed ${seed} is dealt and scores 200 (${result.score})`);
}

/* 2. The strike. */
{
  const speeds: number[] = [];
  let line = 0, ratio = 0;
  for (const deg of [-60, -35, -10, 0, 20, 45]) for (const v of [0.02, 0.05, 0.08, 0.11]) {
    // The stick drives straight up; it meets the puck off centre, so the contact line is `deg` off straight up.
    const a = (deg * Math.PI) / 180;
    const x = 0, y = Math.round(-0.9 * PR_U);
    const mx = Math.round(x - Math.sin(a) * R), my = Math.round(y - Math.cos(a) * R - 3.5 * v * PR_U);
    let s = bench(x, y, mx, my);
    let py = my;
    for (let i = 0; i < 8 && !s.hits; i++) {
      py += Math.round(v * PR_U);
      s = prStep(s, stick(s.tick + 1, mx, py));
    }
    const got = Math.atan2(s.hvx!, s.hvy!);
    if (Math.abs(got - a) > 0.03) line++;
    const speed = Math.hypot(s.hvx!, s.hvy!) / PR_U;
    const want = Math.min(0.15, v * Math.cos(a) * (21 / 16));
    if (Math.abs(speed - want) > 0.004) ratio++;
    if (deg === 0) speeds.push(speed);
  }
  ok(line === 0, `strike: the puck leaves along the line from the stick's centre through its own (${line} off)`);
  ok(ratio === 0, `strike: it leaves at 21/16 of the stick's speed into it (${ratio} off)`);
  ok(speeds.every((v, i) => !i || v > speeds[i - 1]!), "strike: a harder strike is a faster puck");

  // A soft nudge rolls it on and is no shot.
  let s = bench(0, Math.round(-0.9 * PR_U), 0, Math.round(-0.9 * PR_U) - R - 200);
  for (let i = 1; i <= 6; i++) s = prStep(s, stick(s.tick + 1, 0, s.my! + 0.006 * PR_U));
  for (let i = 0; i < 90; i++) s = prStep(s, null);
  ok(s.hits! > 0 && s.shots === 0 && s.y > -0.9 * PR_U && s.y < PR_MID, "strike: a soft nudge moves the puck a little and is no shot");

  // A still stick takes the pace off a puck coming down onto it.
  s = bench(0, Math.round(-0.5 * PR_U), 0, Math.round(-1.2 * PR_U), { phase: PR_LIVE, vy: Math.round(-0.08 * PR_U) });
  while (!s.hits) s = prStep(s, null);
  ok(Math.abs(s.vy) < 0.03 * PR_U && s.vy > 0, "strike: a still stick takes two thirds of the pace off the puck");
}

/* 3. The input. */
{
  let s = bench(0, Math.round(-0.4 * PR_U), 0, Math.round(-1.3 * PR_U));
  const a = Math.round(0.05 * PR_U), b = Math.round(-1.25 * PR_U);
  s = prStep(s, stick(s.tick + 1, a, b));
  ok(s.mx === a && s.my === b, "input: the stick is exactly where the thumb asks on the input's own tick");
  const from = s.mx!;
  s = prStep(s, stick(s.tick + 1, -0.8 * PR_U, b));
  ok(Math.abs(from - s.mx! - PR3_TRIAL.stickMax) <= 2, "input: a jump further than its top speed starts on the same tick, at that speed");
  const at = [s.mx, s.my];
  s = prStep(s, stick(s.tick + 1, -0.8 * PR_U, b, 0));
  for (let i = 0; i < 30; i++) s = prStep(s, null);
  ok(s.mx === at[0] && s.my === at[1], "input: lifted off, the stick stays where it is");
}

/* 4. Solid, in wild play. */
{
  let over = 0, out = 0, off = 0, frac = 0, ticks = 0, hits = 0;
  for (let run = 0; run < (FULL ? 60 : 16); run++) {
    let h = (run + 1) * 7919;
    const r = () => ((h = (Math.imul(h ^ (h >>> 13), 0x5bd1e995) + 0x3c6ef372) >>> 0) & 0xffff) / 0xffff;
    let s = prInit(run, PR_LEVEL_ORDER[run % 4]!, 3);
    let gx = 0, gy = -1.3;
    while (!s.ended) {
      // Chase the puck, overshooting, from every side.
      if (r() < 0.15) {
        gx = s.x / PR_U + (r() - 0.5) * 0.7;
        gy = s.y / PR_U + (r() - 0.6) * 0.7;
      }
      s = prStep(s, stick(s.tick + 1, Math.max(-1, Math.min(1, gx)) * PR_U, Math.max(-1.8, Math.min(0, gy)) * PR_U));
      ticks++;
      const solid = s.phase === PR_READY || s.phase === PR_LIVE;
      if (solid && Math.hypot(s.x - s.mx!, s.y - s.my!) < R - 0.004 * PR_U) over++;
      if (Math.abs(s.mx!) > PR3_TRIAL.stickX || s.my! < PR3_TRIAL.stickLow || s.my! > PR3_TRIAL.stickHigh) out++;
      if (solid && (Math.abs(s.x) > PR_HW - PR_PR + 2 || s.y < -PR_HL + PR_PR - 2)) off++;
      if (Object.values(s).some((v) => typeof v === "number" && !Number.isInteger(v))) frac++;
    }
    hits += s.hits!;
  }
  ok(hits > 200 && over === 0, `solid: the stick and the puck never overlap (${over} of ${ticks} ticks, ${hits} hits)`);
  ok(out === 0 && off === 0, `solid: the stick keeps to its half and the puck to the table (${out}, ${off})`);
  ok(frac === 0, "engine: every number in the state is an integer");
}

/* 5. The keeper. */
for (const level of levels) {
  let early = 0, moved = 0, reset = 0;
  for (const seed of seeds.slice(0, 12)) {
    const deal = prDeal(seed, level, 3);
    let s = prInit(seed, level, 3);
    while (s.phase !== PR_READY) s = prStep(s, null);
    // A slow diagonal push up the table, then small taps after it while it rolls: the keeper still sets off on time.
    const x = s.x, y = s.y;
    s = { ...s, mx: x - Math.round(0.2 * PR_U), my: y - Math.round(0.35 * PR_U), tx: 0, ty: 0 };
    let hitAt = -1, first = -1;
    for (let i = 0; i < 90 && s.phase !== PR_SHOW; i++) {
      s = prStep(s, stick(s.tick + 1, s.x - 0.1 * PR_U, s.y - 0.18 * PR_U));
      if (hitAt < 0 && s.hits) hitAt = s.tick;
      if (first < 0 && s.kx !== 0) first = s.tick;
    }
    if (first >= 0 && first < hitAt + deal.delay) early++;
    if (first >= 0) moved++;
    if (first > hitAt + deal.delay + 3) reset++;
  }
  ok(early === 0 && moved > 0, `keeper: at ${level} it holds its spot until its delay after the hit has passed (${early} early, ${moved} moved)`);
  ok(reset === 0, `keeper: at ${level} tapping the puck again never resets it (${reset} late)`);
}

/* 6. The score, the end, the replay. */
{
  const run = (goals: number, shots: number, over: Partial<PrState> = {}): PrState => ({ ...prInit(1, "normal", 3), acted: 1, ended: 2, endTick: 3600, goals, shots, ...over });
  ok(parts(run(10, 10)).core === 150 && parts(run(1, 1)).core === 15, "score: 15 a goal at Normal, 150 at the quota");
  ok(parts(run(10, 10)).accuracy === 30 && parts(run(10, 20)).accuracy === 15 && parts(run(5, 10)).accuracy === 7, "score: accuracy is weighted by progress");
  ok(parts(run(10, 10, { ended: 1, endTick: 1800 })).speed === 20 && parts(run(10, 10, { ended: 1, endTick: 3599 })).speed === 0, "score: speed 20 by 3 s a goal, down to none at the buzzer");
  ok(PR_LEVEL_ORDER.map((l) => prDeal(1, l, 3).rules.target).join("/") === "8/10/10/12", "score: quotas 8 / 10 / 10 / 12");
  const g = puckRushGameFor("normal", 3);
  let s = g.init(9);
  while (!g.isOver(s)) s = prStep(s, null);
  ok(puckRushScore(s) === 0 && s.ended === 2 && s.tick === PR_RUN_TICKS, "end: no input scores 0 at the buzzer");

  let tried = 0, counted = 0, late = 0;
  for (let seed = 1; seed <= 10; seed++) {
    // The proved strike, its clock moved so it meets the puck six ticks before the buzzer.
    const deal = prDeal(seed, "normal", 3);
    const p = deal.proof[0]!, [x, y] = deal.spots[0]!;
    const path = prStrikePath(x, y, p.a, p.b);
    let b = g.init(seed);
    while (b.phase !== PR_READY) b = prStep(b, null);
    b = { ...b, tick: PR_RUN_TICKS - 11, readyTick: PR_RUN_TICKS - 11 - (p.c - 5), phaseTick: PR_RUN_TICKS - 60, mx: path[0]![0], my: path[0]![1] };
    for (let i = 1; !b.ended; i++) b = prStep(b, stick(b.tick + 1, ...(path[Math.min(i, path.length - 1)]! as [number, number])));
    tried++;
    if (b.goals === 1 && b.shots === 1 && b.tick === PR_RUN_TICKS && b.endTick === PR_RUN_TICKS) counted++;
    if (prStep(b, stick(b.tick + 1, 0, -PR_U)) !== b) late++;
  }
  ok(counted === tried, `buzzer: a puck already struck is played out, scores and counts as a shot (${counted} of ${tried})`);
  ok(late === 0, "buzzer: nothing moves after it");

  const o = puckRushOracleRun(77, "normal", 3);
  const d = decodePuckRushRun(o.raw);
  ok(puckRushOracleRun(77, "normal", 3).raw === o.raw, "replay: the same log, the same run");
  ok(replayPuckRushRun(77, encodePuckRushRun({ ...d, claimedScore: 150 }), 3).flagged, "replay: a changed claim is flagged");
  ok(replayPuckRushRun(77, encodePuckRushRun({ ...d, checkpoints: d.checkpoints.map((c, i) => (i ? c : { ...c, checksum: (c.checksum ^ 1) >>> 0 })) }), 3).flagged, "replay: a changed checkpoint is flagged");
  for (const level of levels) {
    const puzzle = { ...(generatePuzzle("puckrush", level === "normal" ? {} : { level }) as unknown as Record<string, unknown>), seed: 77 } as unknown as Parameters<typeof gradeAnswer>[0];
    ok(gradeAnswer(puzzle, puckRushOracleRun(77, level, 3).raw, 0).score === 200, `grade: the grader stores 200 for a perfect ${level} run`);
  }
}

/* 7. The stop rule. */
for (const level of levels) {
  const serves = seeds.slice(0, FULL ? 60 : 12).flatMap((seed) => {
    const deal = prDeal(seed, level, 3);
    return Array.from({ length: deal.rules.target }, (_, serve) => ({ deal: prDealOf({ ...prInit(seed, level, 3), serve }), spot: deal.spots[serve]! }));
  });
  let best = 0;
  for (let deg = -48; deg <= 48; deg += 3) for (const v of [0.15, 0.13]) {
    const a = Math.round((deg * 65536) / 360), speed = Math.round(v * PR_U);
    const vx = Math.trunc((isin(a) * speed) / 16384), vy = Math.trunc((icos(a) * speed) / 16384);
    best = Math.max(best, serves.filter((q) => prTryStrike(q.deal, q.spot[0], q.spot[1], 45, vx, vy).out === PR_OUT_GOAL).length / serves.length);
  }
  ok(best <= 0.8, `stop rule: at ${level} no fixed strike scores from more than 80 % of serves (best ${(best * 100).toFixed(0)} % of ${serves.length})`);
}

/* 8. What is drawn, and what a thumb can reach. */
{
  const s = { ...prInit(3, "normal", 3), mx: 1234, my: -20000 };
  const m = prMalletAt(s, null);
  ok(m.tx === 1234 / PR_U && m.ty === -20000 / PR_U && Math.round(PR_TABLE.malletR * PR_U) === PR3_TRIAL.stickR, "art: the stick is drawn at the sim's place and radius");
  let off = 0, places = 0, back = 0;
  for (const [w, h] of [[390, 700], [390, 730], [375, 540], [412, 780]] as const) {
    const cam = prCamera(w, h, "stick");
    for (const level of levels) for (const seed of seeds.slice(0, 10)) {
      const deal = prDeal(seed, level, 3);
      deal.proof.forEach((p, i) => {
        for (const [x, y] of prStrikePath(deal.spots[i]![0], deal.spots[i]![1], p.a, p.b)) {
          places++;
          // The thumb behind the stick is on the play area, and it maps back to that very place.
          const at = prAtSim(cam, x, y - 0.2 * PR_U);
          if (at.x < 4 || at.x > w - 4 || at.y > h - 2) off++;
          const t = prStickTarget(w, h, at.x, at.y, false);
          if (!t || Math.hypot(t.a - x, t.b - y) > 0.002 * PR_U) back++;
        }
      });
    }
  }
  ok(off === 0, `reach: every place a proof needs is under a thumb on the play area (${off} of ${places} off it)`);
  ok(back === 0, `reach: a touch maps back to exactly the stick's place (${back} off)`);
}

/* 8b. The stage sends the stick's own input kind (without it the engine records a plain drag, which the sim ignores). */
{
  const stage = readFileSync("src/puzzles/puckrush.tsx", "utf8");
  const part = stage.slice(stage.indexOf("function StickStage"), stage.indexOf("function PullStage"));
  ok(/k: PR_INPUT_STICK, \.\.\.last\.current/.test(part) && !/return \{ \.\.\.last\.current/.test(part), "stage: every stick input carries the stick's own kind");
  const s = prInit(3, "normal", 3);
  const moved = prStep(s, stick(1, s.mx! + 500, s.my!)), ignored = prStep(s, { ...stick(1, s.mx! + 500, s.my!), k: 7 });
  ok(moved.mx === s.mx! + 500 && ignored.mx === s.mx, "stage: only that kind moves the stick");
}

/* 9. The longest log. */
{
  const g = puckRushGameFor("normal", 3);
  let s = g.init(5);
  const events = [];
  while (!g.isOver(s)) {
    const t = s.tick + 1;
    const e = stick(t, Math.round(Math.sin(t / 9) * 0.6 * PR_U), Math.round((-1.2 + 0.4 * Math.cos(t / 7)) * PR_U) + (t % 2));
    events.push(e);
    s = g.step(s, e);
  }
  const raw = encodePuckRushRun({ seed: 5, claimedScore: g.score(s), events, endTick: s.tick, checkpoints: [] });
  const r = replayPuckRushRun(5, raw, 3);
  ok(events.length === PR_RUN_TICKS && raw.length < 200_000 && r.score === g.score(s) && r.state.hits === s.hits, `log: a thumb moving on all ${events.length} ticks replays the same (${Math.round(raw.length / 1000)} kB)`);
}

/* 10. Rooms and words. */
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.puckrush);
  ok((generatePuzzle("puckrush", {}) as { puckRev?: number }).puckRev === 3, "deal: rooms deal puckRev 3");
  ok(/stick/i.test(help) && !/flick|curl|spin|pull back/i.test(help) && /halfway/i.test(help), "words: the help says how the stick plays, and nothing of the old shot");
  const was = setDealPin("puckrushPreStick", true);
  ok((generatePuzzle("puckrush", {}) as { puckRev?: number }).puckRev === 2 && /Pull back/.test(JSON.stringify(PUZZLE_INSTRUCTIONS.puckrush)), "deal: under the pin, puckRev 2 with its own words");
  setDealPin("puckrushPreStick", was);
  let s = prInit(3, "normal", 3);
  while (s.phase !== PR_READY) s = prStep(s, null);
  ok(prCanShoot(s) && s.openTick === s.tick, "ring: the puck is yours from the tick it lands");
}

if (failures.length) {
  console.log(failures.map((f) => `  - ${f}`).join("\n"));
  console.log(`FAIL puckrush-v3-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS puckrush-v3-check: ${passes} checks — 200 through the server replay on ${counts.join(", ")} deals`);
