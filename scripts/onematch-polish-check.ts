/**
 * One Match, oneMatchRev 2 (30 Dec 2026, the forgiving hand): what rev 2 changes, what it does not, and rev 1 as it was.
 *
 *   bun scripts/onematch-polish-check.ts                  12 room seeds a level for the 200 proof
 *   CHECKS_FULL=1 bun scripts/onematch-polish-check.ts    150 room seeds a level
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { OM_BEAT, OM_CATCH, OM_INPUT, OM_LOOSE, OM_NEAR_REACH, OM_REST, OM_REST_SHORT, OM_SLIP, OM_SLIP_REACH, OM_UNIT, ONE_MATCH_LEVELS, omAim, omBombs, omChain, omLoose, omRunTicks, oneMatchInit, oneMatchRevOf, oneMatchScore, oneMatchScoreParts, oneMatchStep, type OneMatchRev, type OneMatchState } from "../src/lib/arcade/onematch";
import { omWin } from "../src/lib/arcade/onematchDeal";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { OneMatchPuzzleData } from "../src/lib/duel/onematch";
import { generateOneMatch } from "../src/lib/duel/onematch.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";
import { ONEMATCH_TIME_MS } from "../src/lib/duel/onematch";
import fixture from "./fixtures/onematch-rev1.json";
import { oneMatchLog, oneMatchPhoneRun } from "./onematch-run";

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
    const p = { ...generateOneMatch(r.seed, r.level as (typeof ONE_MATCH_LEVELS)[number]), oneMatchRev: 1 } as OneMatchPuzzleData;
    const g = gradeAnswer(p as PuzzleData, r.answer, 500);
    const e = g.extra as { blown: number; sweeps: number; parts: { left: number } };
    const got = [g.score, g.isCorrect, e.blown, e.sweeps, e.parts.left].join();
    ok(got === [r.score, r.win, r.blown, r.sweeps, r.left].join(), `rev 1 ${r.level} ${r.seed}: ${got}, recorded ${[r.score, r.win, r.blown, r.sweeps, r.left].join()}`);
  }
  said(`${fixture.runs.length} rev 1 runs score exactly as recorded`, before);
}

// 2. The hand. A board from a dealt round; the flame is led tick by tick.
const board = generateOneMatch(4242, "expert").boards[0]!;
const middle = (i: number) => ({ a: (i % board.w) * OM_UNIT + OM_UNIT / 2, b: Math.trunc(i / board.w) * OM_UNIT + OM_UNIT / 2 });
type Move = readonly [tick: number, a: number, b: number, c: 0 | 1 | 2];
function lead(rev: OneMatchRev, moves: readonly Move[], ticks: number): OneMatchState {
  let s = oneMatchInit("expert", [board, board, board, board, board], rev);
  for (let t = 1; t <= ticks; t++) {
    const m = moves.find((q) => q[0] === t);
    s = oneMatchStep(s, m ? ({ t, k: OM_INPUT, a: m[1], b: m[2], c: m[3], d: 0 } as ArcadeInputEvent) : null);
  }
  return s;
}
const win = omWin(board).start;
const at = middle(win);
const lit = (s: OneMatchState) => s.burn?.start ?? -1;
{
  const before = failed;
  // Down on tick 10, let go `n` ticks later.
  const press = (rev: OneMatchRev, n: number) => lead(rev, [[10, at.a, at.b, 1], [10 + n, at.a, at.b, 0]], 10 + n);
  for (let n = 1; n < OM_CATCH; n++) {
    ok(lit(press(1, n)) === win, `rev 1 lights a bomb brushed for ${n} ticks`);
    const s = press(2, n);
    ok(lit(s) < 0 && s.brushed === 10 + n, `rev 2 does not light a bomb brushed for ${n} ticks`);
    ok(s.done.length === 0 && s.left > 0, `a brush costs nothing but its time`);
  }
  ok(lit(press(2, OM_CATCH)) === win, `rev 2 lights a bomb the flame rested on for ${OM_CATCH} ticks`);
  said(`a bomb lights only once the flame has rested ${OM_CATCH} ticks on it; a brush keeps the match`, before);
}
{
  const before = failed;
  // Caught, then the thumb rolls `d` units off the middle as it lifts, `late` ticks after leaving: off to where no bomb stands.
  const off = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
  const clear = off.find(([x, y]) => omAim(board, at.a + x * OM_SLIP_REACH, at.b + y * OM_SLIP_REACH, 2) < 0);
  ok(clear !== undefined, "the board has room beside its winning bomb");
  const [x, y] = clear!;
  const roll = (rev: OneMatchRev, d: number, late: number) => lead(rev, [[10, at.a, at.b, 1], [30, at.a + x * d, at.b + y * d, 1], [30 + late, at.a + x * d, at.b + y * d, 0]], 30 + late);
  ok(lit(roll(1, OM_SLIP_REACH, 2)) < 0, "rev 1 loses a bomb rolled off as the thumb lifts");
  for (let late = 1; late <= OM_SLIP; late++) ok(lit(roll(2, OM_SLIP_REACH, late)) === win, `rev 2 still lights it ${late} ticks after`);
  ok(lit(roll(2, OM_SLIP_REACH, OM_SLIP + 1)) < 0, `not ${OM_SLIP + 1} ticks after: sliding off keeps the match`);
  ok(lit(roll(2, OM_SLIP_REACH + 1, 1)) < 0, `not from further than ${OM_SLIP_REACH} units`);
  said(`a caught bomb is still lit up to ${OM_SLIP} ticks and ${OM_SLIP_REACH} units after the thumb rolls off it; past that, sliding off cancels`, before);
}
{
  const before = failed;
  // Every place on and round the board: rev 1 is the square, rev 2 the square and then the nearest middle within reach.
  for (let b = -OM_UNIT; b < (board.h + 1) * OM_UNIT; b++)
    for (let a = -OM_UNIT; a < (board.w + 1) * OM_UNIT; a++) {
      const one = omAim(board, a, b, 1);
      const two = omAim(board, a, b, 2);
      if (one >= 0) ok(one === two, `at ${a}, ${b} rev 2 means the bomb standing there`);
      else if (two >= 0) ok(Math.hypot(a - middle(two).a, b - middle(two).b) <= OM_NEAR_REACH, `at ${a}, ${b} the bomb meant is within ${OM_NEAR_REACH} units`);
    }
  const loose = omLoose(board);
  const l = middle(loose);
  ok((board.cells[loose]! & OM_LOOSE) !== 0 && lead(2, [[5, l.a, l.b, 2]], 5).turns === 1, "a tap turns the loose bomb");
  said("a place beside a bomb means that bomb, never another than the one it stands on", before);
}
{
  const before = failed;
  // How long a board stays up when bombs are left, and when none are.
  for (const rev of [1, 2] as const)
    for (let i = 0; i < board.cells.length; i++) {
      if (!board.cells[i]) continue;
      const m = middle(i);
      const chain = omChain(board, i);
      let s = lead(rev, [[10, m.a, m.b, 1], [20, m.a, m.b, 0]], 20);
      let n = 0;
      while (s.i === 0) (s = oneMatchStep(s, null)), n++;
      const want = chain.beats * OM_BEAT + (rev === 2 && chain.count < omBombs(board) ? OM_REST_SHORT : OM_REST);
      ok(n === want, `rev ${rev}: bomb ${i} moves on after ${n} ticks, ${want} meant`);
    }
  said(`a board left with bombs standing stays up ${OM_REST_SHORT} ticks on rev 2, ${OM_REST} on rev 1`, before);
}

// 3. The round: dealt on rev 3, inside its clock, unknown stamps refused, 200 on every deal through the server.
{
  const before = failed;
  for (const level of ONE_MATCH_LEVELS) ok((Math.max(omRunTicks(level, 2), omRunTicks(level, 3)) * 1000) / 60 < ONEMATCH_TIME_MS, `${level}: the longest run fits the clock`);
  for (const rev of [0, 4, "2"]) {
    let threw = false;
    try {
      oneMatchRevOf({ oneMatchRev: rev } as never);
    } catch {
      threw = true;
    }
    ok(threw, `oneMatchRev ${JSON.stringify(rev)} is refused`);
  }
  ok(oneMatchRevOf({}) === 1 && oneMatchRevOf({ oneMatchRev: 1 }) === 1 && oneMatchRevOf({ oneMatchRev: 2 }) === 2, "1, 2 and no stamp are known");
  said("the longest run fits the clock and unknown stamps are refused", before);
}
{
  const before = failed;
  // Wild thumbs on rev 2: what the phone counted is what the server's replay gives.
  let rng = 77;
  const rand = (n: number) => ((rng = (Math.imul(rng, 1103515245) + 12345) >>> 0), (rng >>> 8) % n);
  let blown = 0;
  for (const level of ONE_MATCH_LEVELS)
    for (let i = 0; i < 6; i++) {
      const p = generateOneMatch(900 + i, level);
      const events: ArcadeInputEvent[] = [];
      for (let t = 3; t < 6000; t += 1 + rand(i % 2 ? 14 : 60)) events.push({ t, k: OM_INPUT, a: rand(32 * p.boards[0]!.w), b: rand(32 * p.boards[0]!.h), c: [1, 1, 1, 0, 2][rand(5)]!, d: 0 });
      const run = oneMatchPhoneRun(p, events);
      const g = gradeAnswer(p as PuzzleData, run.answer, 500);
      const extra = g.extra as { blown: number };
      ok(p.oneMatchRev === 3 && g.score === oneMatchScore(run.state) && extra.blown === oneMatchScoreParts(run.state).blown, `${level} ${i}: the server gives ${g.score}, the phone ${oneMatchScore(run.state)}`);
      blown += extra.blown;
    }
  ok(blown > 0, "some of the wild runs lit something");
  said("wild rev 2 runs score on the server as they did on the phone", before);
}
const SEEDS = process.env["CHECKS_FULL"] === "1" ? 150 : 12;
for (const level of ONE_MATCH_LEVELS) {
  const before = failed;
  let full = 0;
  for (let i = 0; i < SEEDS; i++) {
    const p = generatePuzzle("onematch", { bankSeed: 0x2b0d + i * 6007, ...(level !== "normal" ? { level } : {}) }) as OneMatchPuzzleData;
    ok(p.oneMatchRev === 3, `${level} ${i}: dealt on rev 3`);
    const pub = splitPuzzle(p as PuzzleData).pub as unknown as OneMatchPuzzleData;
    const g = gradeAnswer(p as PuzzleData, oneMatchPhoneRun(pub, oneMatchLog(pub)).answer, 500);
    ok(g.score === 200 && g.isCorrect === true, `${level} ${i}: ${g.score} of 200`);
    if (g.score === 200) full++;
  }
  said(`${level}: ${full}/${SEEDS} rev 2 deals reach 200 through gradeAnswer`, before);
}
console.log(`onematch-polish-check: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
