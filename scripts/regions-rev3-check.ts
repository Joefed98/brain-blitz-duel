/**
 * regions-rev3-check (the Logic redesign, 14 Dec 2026; Joe's option A): Regions `fillominoRev 3`, every region size
 * used in the solution given as a starting number at least once (src/lib/duel/regionsSizes.ts).
 *
 *  1. Older stamps exactly as before: every deal in scripts/fixtures/regions-rev3-legacy.json.gz (recorded on f2d73cc2,
 *     the commit before, by scripts/regions-rev3-record.ts: Normal, Easy, Hard and Expert, on fillominoRev 2 and, with
 *     the Logic overhaul pinned off, fillominoRev 1) deals again byte for byte with `pinPreRegionsGiven(true)`, and
 *     every stored answer grades to the same score, verdict and stored extra, pinned or not.
 *  2. The new deal at every level: rooms deal fillominoRev 3; the board is the stamp before's board (same solution,
 *     its givens kept) with a given added only for a size the givens missed; the given sizes are exactly the
 *     solution's sizes; every added given agrees with the solution; exactly one solution, proved by the solver run to
 *     the end (no node budget); the legacy deals that missed a 2 (Normal 66, Easy 147) take exactly one more given.
 *  3. The banks (Regions Hard and Expert): every entry already gives every size, so fillominoRev 3 deals each entry's
 *     givens unchanged (no bank is rebuilt or rewritten).
 *  4. The bands re-measured: the person-style solver (logicHuman.server.ts) finishes every fillominoRev 3 level board
 *     inside its level's band of one-step trials and clock, as logic-levels-check asks of the level deals; Normal's
 *     boards stay inside the solver's grade band. A board given one more size is measured before and after.
 *  5. Grading on the new stamp: a clean finish with a timeline 200, a stroke of three wrong squares one mistake (198,
 *     the stroke rule kept), unfinished credit as fillominoRev 2's for the same squares.
 *  6. The pad and the texts: on fillominoRev 3 the pad holds exactly the deal's sizes; on fillominoRev 1 and 2 every
 *     number 1–9 as before; the help says every size is given, and with the pin it reads as before.
 *  7. The era plumbing: the pin and the layer come after every era and layer the base (f2d73cc2) dealt, so pinning
 *     any older era never undoes fillominoRev 3 (other Logic redesign stamps may follow them).
 *
 *   bun scripts/regions-rev3-check.ts [--seeds=12]
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { DEAL_LAYERS, generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { setDealPin, DEAL_PIN_NAMES } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeFillomino } from "../src/lib/duel/fillomino";
import { FILLOMINO_GRADE_BAND, solveFillomino } from "../src/lib/duel/fillomino.server";
import { solveLikePerson, personSeconds } from "../src/lib/duel/logicHuman.server";
import { LOGIC_LEVEL_BANK } from "../src/lib/duel/logicLevelBank.server";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { pinPreLogic2 } from "../src/lib/duel/logicOverhaul2";
import {
  FILLOMINO_REV_SIZES,
  fillominoGivenSizes,
  fillominoPadSizes,
  fillominoSolutionSizes,
  pinPreRegionsGiven,
  withEverySizeGiven,
} from "../src/lib/duel/regionsSizes";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import type { FillominoPuzzleData } from "../src/lib/duel/types";
import { sentAnswer } from "./standard-lib";

setDealPin("fillominoPreAgreed", true); // Regions fillominoRev 4 (22 Dec 2026) is regions-agreed-check's

const SEEDS = Number(process.argv.find((a) => a.startsWith("--seeds="))?.slice(8) ?? 12);
let passed = 0;
let failed = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
    passed++;
  } catch (error) {
    failed++;
    console.error(`FAIL ${name}: ${(error as Error).message.split("\n")[0]}`);
  }
}

interface Entry {
  level: string;
  pinned: boolean;
  seed: number;
  puzzle: FillominoPuzzleData;
  cases: { answer: string; msRemaining: number; score: number; isCorrect: boolean; extra: unknown }[];
}
const legacy = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/regions-rev3-legacy.json.gz", import.meta.url))).toString()) as Entry[];
const LEVELS = ["normal", "easy", "hard", "expert"] as const;
const dealAt = (level: string, seed: number) =>
  withSeededRandom(seed, () => generatePuzzle("fillomino", { bankSeed: seed, ...(level === "normal" ? {} : { level: level as "easy" }) })) as FillominoPuzzleData;
const plain = (v: unknown) => JSON.parse(JSON.stringify(v ?? null));

// 1. Older stamps exactly as before.
check("the legacy fixture covers every level, both older stamps, and the boards that missed a size", () => {
  for (const level of LEVELS) for (const pinned of [false, true]) assert.ok(legacy.some((e) => e.level === level && e.pinned === pinned), `${level} ${pinned}`);
  assert.ok(legacy.filter((e) => !e.pinned).every((e) => e.puzzle.fillominoRev === 2));
  assert.ok(legacy.filter((e) => e.pinned).every((e) => e.puzzle.fillominoRev === 1));
});
pinPreRegionsGiven(true);
for (const e of legacy) {
  check(`legacy ${e.pinned ? "fillominoRev 1" : "fillominoRev 2"} ${e.level} ${e.seed}: deals byte for byte`, () => {
    pinPreLogic2(e.pinned);
    try {
      assert.equal(JSON.stringify(dealAt(e.level, e.seed)), JSON.stringify(e.puzzle));
    } finally {
      pinPreLogic2(false);
    }
  });
}
pinPreRegionsGiven(false);
for (const e of legacy) {
  check(`legacy ${e.puzzle.fillominoRev} ${e.level} ${e.seed}: every stored answer grades as before`, () => {
    for (const c of e.cases) {
      const g = gradeAnswer(e.puzzle, c.answer, c.msRemaining) as { score: number; isCorrect: boolean; extra?: unknown };
      assert.equal(g.score, c.score, "score");
      assert.equal(g.isCorrect, c.isCorrect, "verdict");
      assert.deepEqual(plain(g.extra), plain(c.extra), "stored extra");
    }
  });
}

// 2. The new deal at every level.
function newRule(p: FillominoPuzzleData, before: FillominoPuzzleData | null, label: string) {
  check(`${label}: fillominoRev 3, every size given, one solution`, () => {
    assert.equal(p.fillominoRev, FILLOMINO_REV_SIZES);
    const sol = p.solution!;
    assert.deepEqual(fillominoGivenSizes(p.givens), fillominoSolutionSizes(sol), "the given sizes are the solution's");
    p.givens.forEach((g, c) => g && assert.equal(g, sol[c], `given ${c} agrees with the solution`));
    const proof = solveFillomino(p.size, p.givens, 2);
    assert.ok(!proof.exhausted && proof.count === 1, "exactly one solution (solver to the end)");
    assert.deepEqual(proof.solution, sol, "the stored solution");
    if (before) {
      assert.deepEqual(sol, before.solution, "the stamp before's board");
      before.givens.forEach((g, c) => g && assert.equal(p.givens[c], g, "its givens kept"));
      const added = p.givens.filter((g, c) => g && !before.givens[c]).length;
      const missed = fillominoSolutionSizes(sol).filter((n) => !before.givens.includes(n)).length;
      assert.equal(added, missed, "one given added for each size missed, and none else");
      assert.equal(JSON.stringify(p.givens), JSON.stringify(withEverySizeGiven(p.size, before.givens, sol)));
    }
  });
}
for (const e of legacy.filter((x) => !x.pinned)) newRule(dealAt(e.level, e.seed), e.puzzle, `${e.level} ${e.seed}`);
check("the legacy boards that missed a 2 (Normal 66, Easy 147) take exactly one more given", () => {
  for (const [level, seed] of [["normal", 66], ["easy", 147]] as const) {
    const before = legacy.find((x) => !x.pinned && x.level === level && x.seed === seed)!.puzzle;
    const after = dealAt(level, seed);
    assert.ok(!before.givens.includes(2), `${level} ${seed}: the 2 was missing`);
    assert.equal(after.givens.filter(Boolean).length, before.givens.filter(Boolean).length + 1, `${level} ${seed}`);
    assert.ok(after.givens.includes(2));
  }
});
const extra: Record<string, FillominoPuzzleData[]> = {};
for (const level of LEVELS) {
  extra[level] = [];
  for (let i = 0; i < SEEDS; i++) {
    const seed = 9100 + i * 37;
    const p = dealAt(level, seed);
    extra[level]!.push(p);
    newRule(p, null, `${level} fresh ${seed}`);
  }
}

// 3. The banks.
for (const level of ["hard", "expert"] as const) {
  check(`fillomino ${level}: every bank entry already gives every size (fillominoRev 3 deals its givens unchanged)`, () => {
    const bank = LOGIC_LEVEL_BANK[`fillomino:${level}`] as FillominoPuzzleData[];
    assert.ok(bank.length > 0);
    bank.forEach((p, i) => assert.deepEqual(fillominoGivenSizes(p.givens), fillominoSolutionSizes(p.solution!), `entry ${i}`));
  });
}

// 4. The bands re-measured.
const report: string[] = [];
for (const level of LEVELS) {
  const boards = [...legacy.filter((x) => !x.pinned && x.level === level).map((x) => dealAt(level, x.seed)), ...extra[level]!];
  const trials: number[] = [];
  for (const p of boards) {
    const s = solveLikePerson(p);
    trials.push(s.eliminations);
    if (level === "normal") {
      check(`normal ${p.givens.join("").slice(0, 12)}…: the solver's grade inside Normal's band`, () => {
        const grade = solveFillomino(p.size, p.givens, 2).branches;
        // A board given one more size can only be easier: its grade at most the band's top.
        assert.ok(grade <= FILLOMINO_GRADE_BAND[1], `grade ${grade}`);
      });
      continue;
    }
    const set = gameLevelSettings<{ person: readonly [number, number]; timeLimitMs: number }>("fillomino", level)!;
    check(`${level} board: finished by a person inside the level's band (${set.person.join("–")}) and clock`, () => {
      assert.ok(s.solved, "no guessing");
      assert.ok(s.eliminations >= set.person[0] && s.eliminations <= set.person[1], `${s.eliminations} trials`);
      assert.ok(personSeconds(p, s) <= set.timeLimitMs / 1000, "inside the clock");
    });
  }
  trials.sort((a, b) => a - b);
  // Normal has no person band (its boards are kept by the solver's grade); how many the person-style solver finishes.
  if (level === "normal") report.push(`normal: the person-style solver finishes ${boards.filter((p) => solveLikePerson(p).solved).length} of ${boards.length}`);
  report.push(`${level}: one-step trials median ${trials[trials.length >> 1]}, range ${trials[0]}–${trials[trials.length - 1]} (${trials.length} boards)`);
}
for (const [level, seed] of [["normal", 66], ["easy", 147]] as const) {
  const before = legacy.find((x) => !x.pinned && x.level === level && x.seed === seed)!.puzzle;
  report.push(`${level} ${seed} (a 2 added): trials ${solveLikePerson(before).eliminations} → ${solveLikePerson(dealAt(level, seed)).eliminations}`);
}

// 5. Grading on the new stamp.
check("fillominoRev 3 grades as fillominoRev 2: clean 200, a stroke one mistake, unfinished credit the same", () => {
  const p = dealAt("normal", 66);
  const sol = p.solution!;
  const limit = 90_000;
  const blanks = p.givens.flatMap((g, c) => (g ? [] : [c]));
  const enc = (f: (c: number) => number) => encodeFillomino(p.givens.map((g, c) => (g ? g : f(c))));
  const wrong = (c: number) => (sol[c] === 1 ? 2 : 1);
  const finished = enc((c) => sol[c]!);
  const three = new Set(blanks.slice(0, 3));
  assert.equal(gradeAnswer(p, sentAnswer(p, [{ answer: finished, atMs: 20_000 }]), limit - 20_000).score, 200);
  const drafts = [{ answer: enc((c) => (three.has(c) ? wrong(c) : 0)), atMs: 2_000 }, { answer: enc(() => 0), atMs: 3_000 }, { answer: finished, atMs: 20_000 }];
  assert.equal(gradeAnswer(p, sentAnswer(p, drafts), limit - 20_000).score, 198);
  const part = enc((c) => (blanks.indexOf(c) < blanks.length / 2 ? sol[c]! : 0));
  assert.equal(gradeAnswer(p, part, 0).score, gradeAnswer({ ...p, fillominoRev: 2 }, part, 0).score);
});

// 6. The pad and the texts.
check("the pad: the deal's sizes on fillominoRev 3, 1–9 on older stamps", () => {
  for (const level of LEVELS)
    for (const p of extra[level]!) assert.deepEqual(fillominoPadSizes(p), fillominoSolutionSizes(p.solution!), level);
  const old = legacy[0]!.puzzle;
  assert.deepEqual(fillominoPadSizes(old), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(fillominoPadSizes({ ...old, fillominoRev: 1 }), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});
check("the help says every size is given and the pad holds only the puzzle's sizes; with the pin, as before", () => {
  const text = () => PUZZLE_INSTRUCTIONS.fillomino.how.map((l) => `${l.action} ${l.detail}`).join(" ");
  assert.match(text(), /Every size is given at least once/);
  assert.match(text(), /holds only the sizes this puzzle uses/);
  pinPreRegionsGiven(true);
  try {
    assert.doesNotMatch(text(), /Every size is given/);
    assert.doesNotMatch(text(), /holds only the sizes/);
  } finally {
    pinPreRegionsGiven(false);
  }
});

// 7. The era plumbing.
check("the pin and the layer come after the base's last era (d6PreLevels) and layer (wordStar)", () => {
  const layers = DEAL_LAYERS.map((l) => l.name);
  assert.ok(DEAL_PIN_NAMES.indexOf("preRegionsGiven") > DEAL_PIN_NAMES.indexOf("d6PreLevels"));
  assert.ok(DEAL_PIN_NAMES.indexOf("d6PreLevels") >= 0);
  assert.ok(layers.indexOf("regionsGiven") > layers.indexOf("wordStar"));
  assert.ok(layers.indexOf("wordStar") >= 0);
});

for (const line of report) console.log(`  ${line}`);
console.log(`regions-rev3-check: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
