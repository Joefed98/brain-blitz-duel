/**
 * Tight Fit, tightFitRev 2 (30 Dec 2026, the late grace): what rev 2 changes, what it does not, and rev 1 as it was.
 *
 *   bun scripts/tightfit-polish-check.ts                  12 room seeds a level for the 200 proof
 *   CHECKS_FULL=1 bun scripts/tightfit-polish-check.ts    150 room seeds a level
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { TF_CHARGE, TF_CRASH_PAUSE, TF_EASE, TF_GRACE, TF_INPUT, TF_LOOK, TF_NEXT, TF_PACE, TF_PACE_CHARGE, TF_PASS_PAUSE, TF_TURN_TICKS, TIGHT_FIT_LEVELS, tfOutline, tfRunTicks, tfSolve, tightFitInit, tightFitIsOver, tightFitRevOf, tightFitScore, tightFitStep, type TightFitRev, type TightFitState } from "../src/lib/arcade/tightfit";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { TIGHTFIT_TIME_MS, type TightFitPuzzleData } from "../src/lib/duel/tightfit";
import { generateTightFit } from "../src/lib/duel/tightfit.server";
import type { PuzzleData } from "../src/lib/duel/types";
import fixture from "./fixtures/tightfit-rev1.json";
import { lazyFit, tightFitLog, tightFitPhoneRun } from "./tightfit-run";

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else failed++;
  if (!cond) console.log(`  FAIL ${msg}`);
}
const said = (msg: string, from: number) => console.log(`  ${failed === from ? "PASS" : "FAIL"} ${msg}`);

// 1. Rev 1 scores as the server scored it before rev 2 existed.
{
  const before = failed;
  for (const r of fixture.runs) {
    const p = { ...generateTightFit(r.seed, r.level as (typeof TIGHT_FIT_LEVELS)[number]), tightFitRev: 1 } as TightFitPuzzleData;
    const g = gradeAnswer(p as PuzzleData, r.answer, 500);
    const e = g.extra as { passed: number; neat: number; shields: number; met: { mid: boolean }[] };
    const got = [g.score, g.isCorrect, e.passed, e.neat, e.shields, e.met.filter((m) => m.mid).length].join();
    const want = [r.score, r.win, r.passed, r.neat, r.shields, r.mid].join();
    ok(got === want, `rev 1 ${r.level} ${r.seed}: ${got}, recorded ${want}`);
  }
  ok(fixture.runs.some((r) => r.mid > 0), "some of them were caught still turning");
  said(`${fixture.runs.length} rev 1 runs score exactly as recorded`, before);
}

// 2. The grace, on a first wall that one turn fits (Easy), its turn made so many ticks before the wall is there.
const { walls } = generateTightFit(4242, "easy");
const turn = tfSolve(walls[0]!.cubes, walls[0]!.hole)!;
ok(turn.length === 1, "the wall takes one turn");
// A turn that does not.
const wrong = [0, 1, 2, 3, 4, 5].find((k) => tfOutline(walls[0]!.cubes, TF_NEXT[0]![k]!) !== walls[0]!.hole)!;
const ARRIVE = 312;
type Move = readonly [tick: number, a: number];
function play(rev: TightFitRev, moves: readonly Move[], until: (s: TightFitState) => boolean): TightFitState {
  let s = tightFitInit("easy", walls, rev);
  while (!until(s) && !tightFitIsOver(s)) {
    const m = moves.find((q) => q[0] === s.tick + 1);
    s = tightFitStep(s, m ? ({ t: m[0], k: TF_INPUT, a: m[1], b: 0, c: 0, d: 0 } as ArcadeInputEvent) : null);
  }
  return s;
}
const met = (s: TightFitState) => s.done.length === 1;
{
  const before = failed;
  for (let left = 0; left <= 12; left++) {
    // `left` ticks between the swipe and the wall: the turn still wants the rest of its eight.
    const one = play(1, [[ARRIVE - left, turn[0]!]], met).done[0]!;
    const two = play(2, [[ARRIVE - left, turn[0]!]], met).done[0]!;
    const wants = Math.max(0, TF_TURN_TICKS - left);
    ok(one.ok === (wants === 0) && one.mid === wants > 0 && one.waited === undefined, `rev 1, ${left} ticks before: ${JSON.stringify(one)}`);
    ok(two.ok === wants <= TF_GRACE, `rev 2, ${left} ticks before: ${JSON.stringify(two)}`);
    ok((two.waited ?? 0) === (wants > 0 && wants <= TF_GRACE ? wants : 0), `rev 2, ${left} ticks before: it waits only as long as the turn wants (${two.waited})`);
  }
  // A turn too late to be begun, and the wrong turn in time for the grace.
  ok(!play(2, [[ARRIVE + 1, turn[0]!]], met).done[0]!.ok, "a turn asked for once the wall is there does nothing");
  ok(!play(2, [[ARRIVE - 4, wrong]], met).done[0]!.ok, "the wrong turn, waited for, is still a crash");
  // Two swipes at the last moment: the second is waiting, so there is no grace for the first.
  const flurry = play(2, [[ARRIVE - 4, turn[0]!], [ARRIVE - 3, turn[0]!]], met).done[0]!;
  ok(!flurry.ok && flurry.mid && flurry.waited === undefined, `a flurry gets no grace: ${JSON.stringify(flurry)}`);
  said(`a turn begun at least ${TF_TURN_TICKS - TF_GRACE} ticks before the wall is let end (up to ${TF_GRACE} ticks); a flurry and a wrong turn are not helped`, before);
}
{
  const before = failed;
  // The wait comes off the pause: the next wall sets off on the same tick either way.
  const next = (left: number) => play(2, [[ARRIVE - left, turn[0]!]], (s) => s.i === 1);
  const plain = next(20);
  ok(plain.tick === ARRIVE + TF_PASS_PAUSE, `the next wall sets off at ${plain.tick}`);
  for (let left = 2; left < 8; left++) ok(next(left).tick === plain.tick, `and no later after a wait (${left}: ${next(left).tick})`);
  const crash = play(2, [[ARRIVE - 4, wrong]], (s) => s.i === 1);
  ok(crash.tick === ARRIVE + TF_CRASH_PAUSE, `nor after a crash that was waited for (${crash.tick})`);
  for (const level of TIGHT_FIT_LEVELS) ok((Math.max(tfRunTicks(level), tfRunTicks(level, 3)) * 1000) / 60 < TIGHTFIT_TIME_MS, `${level}: the longest run fits the clock`);
  said("the wait comes off the pause after the wall, so no run is longer for it", before);
}
{
  const before = failed;
  // A charge held into the next wall.
  const held = (rev: TightFitRev, more: readonly Move[] = []) => {
    const from = play(rev, [[20, turn[0]!], [40, TF_CHARGE], ...more], (s) => s.i === 1);
    let s = from;
    const paces: number[] = [];
    for (let k = 0; k < TF_LOOK + 5; k++) {
      const z = s.z;
      const m = more.find((q) => q[0] === s.tick + 1);
      s = tightFitStep(s, m ? ({ t: m[0], k: TF_INPUT, a: m[1], b: 0, c: 0, d: 0 } as ArcadeInputEvent) : null);
      paces.push(z - s.z);
    }
    return { from: from.tick, paces };
  };
  const one = held(1);
  ok(one.paces.every((p) => p === TF_PACE_CHARGE), "rev 1 charges the new wall from its first tick");
  const two = held(2);
  ok(two.paces.slice(0, TF_LOOK).every((p) => p === TF_PACE) && two.paces.slice(TF_LOOK).every((p) => p === TF_PACE_CHARGE), `rev 2 gives ${TF_LOOK} ticks to see the new crystal, then goes on charging`);
  const again = held(2, [[two.from + 3, TF_EASE], [two.from + 5, TF_CHARGE]]);
  ok(again.paces[3] === TF_PACE && again.paces.slice(4).every((p) => p === TF_PACE_CHARGE), "a fresh press charges at once");
  said(`a charge held over from the last wall waits ${TF_LOOK} ticks at a new crystal; a fresh press does not`, before);
}
{
  const before = failed;
  // What the grace gives a player who does not read the walls: nothing that looks like a way to play.
  for (const level of TIGHT_FIT_LEVELS)
    for (const how of ["burst", "burst, then look", "turn and look"] as const) {
      const mean = (rev: TightFitRev) => {
        let n = 0;
        for (let i = 0; i < 12; i++) n += tightFitScore(lazyFit({ ...generateTightFit(7001 + i * 7919, level), tightFitRev: rev }, how, i + 1));
        return Math.round(n / 12);
      };
      const [one, two] = [mean(1), mean(2)];
      ok(two <= one + 8, `${level}, ${how}: ${two} on rev 2, ${one} on rev 1`);
    }
  said("swiping without reading the walls earns no more than on rev 1 (within 8 points)", before);
}

// 3. The round: dealt on rev 3, unknown stamps refused, 200 on every deal through the server.
{
  const before = failed;
  for (const rev of [0, 4, "2"]) {
    let threw = false;
    try {
      tightFitRevOf({ tightFitRev: rev } as never);
    } catch {
      threw = true;
    }
    ok(threw, `tightFitRev ${JSON.stringify(rev)} is refused`);
  }
  ok(tightFitRevOf({}) === 1 && tightFitRevOf({ tightFitRev: 1 }) === 1 && tightFitRevOf({ tightFitRev: 2 }) === 2, "1, 2 and no stamp are known");
  said("unknown stamps are refused", before);
}
{
  const before = failed;
  // Wild thumbs on rev 2: what the phone counted is what the server's replay gives, waits and all.
  let rng = 77;
  const rand = (n: number) => ((rng = (Math.imul(rng, 1103515245) + 12345) >>> 0), (rng >>> 8) % n);
  let waits = 0;
  for (const level of TIGHT_FIT_LEVELS)
    for (let i = 0; i < 8; i++) {
      const p = generateTightFit(900 + i, level);
      const events: ArcadeInputEvent[] = [];
      for (let t = 3; t < 4500; t += 1 + rand(i % 2 ? 14 : 50)) events.push({ t, k: TF_INPUT, a: rand(8), b: 0, c: 0, d: 0 });
      const run = tightFitPhoneRun(p, events);
      const g = gradeAnswer(p as PuzzleData, run.answer, 500);
      ok(p.tightFitRev === 3 && g.score === tightFitScore(run.state) && (g.extra as { passed: number }).passed === run.state.passed, `${level} ${i}: the server gives ${g.score}, the phone ${tightFitScore(run.state)}`);
      waits += run.state.done.filter((d) => d.waited).length;
    }
  ok(waits > 0, "some of the wild runs were waited for");
  said("wild rev 2 runs score on the server as they did on the phone", before);
}
const SEEDS = process.env["CHECKS_FULL"] === "1" ? 150 : 12;
for (const level of TIGHT_FIT_LEVELS) {
  const before = failed;
  let full = 0;
  for (let i = 0; i < SEEDS; i++) {
    const p = generatePuzzle("tightfit", { bankSeed: 0x2b0d + i * 6007, ...(level !== "normal" ? { level } : {}) }) as TightFitPuzzleData;
    ok(p.tightFitRev === 3, `${level} ${i}: dealt on rev 3`);
    const pub = splitPuzzle(p as PuzzleData).pub as unknown as TightFitPuzzleData;
    const g = gradeAnswer(p as PuzzleData, tightFitPhoneRun(pub, tightFitLog(pub)).answer, 500);
    ok(g.score === 200 && g.isCorrect === true, `${level} ${i}: ${g.score} of 200`);
    if (g.score === 200) full++;
  }
  said(`${level}: ${full}/${SEEDS} rev 2 deals reach 200 through gradeAnswer`, before);
}
console.log(`tightfit-polish-check: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
