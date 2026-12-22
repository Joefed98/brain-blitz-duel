/**
 * killer-sudoku-check (the Logic redesign, 14 Dec 2026; Joe confirmed Killer Sudoku for Box Six): `sudokuRev 2`, the
 * 6 × 6 grid with 2 × 3 boxes plus cages with sums (src/lib/duel/killerSudoku.ts, killerSudoku.server.ts,
 * killerSudokuLevels.ts).
 *
 *  1. Older stamps exactly as before: every deal in scripts/fixtures/killer-sudoku-legacy.json.gz (recorded on f2d73cc2,
 *     the commit before, by scripts/killer-sudoku-record.ts: Normal, Easy, Hard and Expert, live and with the Logic
 *     overhaul or the scoring standard pinned off) deals again byte for byte with `pinPreKiller(true)`, and every stored
 *     answer grades to the same score, verdict and stored extra, pinned or not.
 *  2. The new deal at every level: rooms deal sudokuRev 2 with the level's givens (8, 3, 1, 0), clock, speed time, clash
 *     and keypad rules; the same room seed deals the same board; the solution stays server-side.
 *  3. The bank: it rebuilds byte for byte; every entry and every one of its four mirrors has valid cages (joined, covering
 *     the grid once, no digit twice, sums right), givens that agree with the solution, exactly one solution (the exact
 *     solver run to the end) and a person-style solve inside its level's band that reaches the solution. The bands step
 *     up level by level (reported).
 *  4. The rules: clashes in rows, columns, boxes and cages; a cage over its sum, repeated or full on the wrong sum is
 *     broken; killerSolved only for the solution; the pad's counts.
 *  5. Grading: a clean finish with a timeline 200; wrong digits ever entered cost the clean bonus as today's game counts
 *     them; no timeline no clean bonus; unfinished credit by the share right less 5 a wrong digit left; guessing never
 *     pays (random fills average below an empty grid, and guessing the rest of a half-right grid scores less on average
 *     than leaving it).
 *  6. The texts: the help, intro and goal describe Killer Sudoku; with the pin they read as before.
 *  7. The era plumbing: the pin and the layer come after the Logic redesign's first ones (Regions').
 *
 *   bun scripts/killer-sudoku-check.ts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { DEAL_LAYERS, generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { DEAL_PIN_NAMES } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeSudoku } from "../src/lib/duel/logic";
import { splitPuzzle } from "../src/lib/duel/secrets";
import {
  SUDOKU_REV_KILLER,
  countKillerSolutions,
  isKillerSudoku,
  killerCageStates,
  killerCagesValid,
  killerClashes,
  killerDigitsLeft,
  killerPersonSolve,
  killerSolved,
  pinPreKiller,
  type KillerPuzzle,
} from "../src/lib/duel/killerSudoku";
import { KILLER_BANK, inKillerBand, unpackKiller } from "../src/lib/duel/killerSudoku.server";
import { KILLER_LEVELS, KILLER_LEVEL_NAMES } from "../src/lib/duel/killerSudokuLevels";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import type { SudokuPuzzleData } from "../src/lib/duel/types";
import { sentAnswer } from "./standard-lib";
import { buildKillerBank, serialiseKillerBank } from "./killer-sudoku-bank";
import { setDealPin } from "../src/lib/duel/dealEra";

// 22 Dec 2026: this check proves the deals before the Logic gameplay build, still replayed and graded the same; the new
// stamps are proved in logic-dec22-check.
setDealPin("preLogicDec22", true);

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
  era: "live" | "preLogicOverhaul1" | "preStandard";
  seed: number;
  puzzle: SudokuPuzzleData;
  cases: { answer: string; msRemaining: number; score: number; isCorrect: boolean; extra: unknown }[];
}
const legacy = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/killer-sudoku-legacy.json.gz", import.meta.url))).toString()) as Entry[];
const LEVELS = ["normal", "easy", "hard", "expert"] as const;
const dealAt = (level: string, seed: number, pins: string[] = []) =>
  withSeededRandom(seed, () =>
    generatePuzzle("sudoku", { bankSeed: seed, ...(level === "normal" ? {} : { level: level as "easy" }) }, pins.length ? { pins: pins as never } : undefined),
  ) as SudokuPuzzleData;
const plain = (v: unknown) => JSON.parse(JSON.stringify(v ?? null));

// ------------------------------------------------------------------ 1. older stamps exactly as before
check("the legacy fixture covers every level and all three eras", () => {
  for (const level of LEVELS) for (const era of ["live", "preLogicOverhaul1", "preStandard"]) assert.ok(legacy.some((e) => e.level === level && e.era === era), `${level} ${era}`);
  assert.ok(legacy.every((e) => e.puzzle.sudokuRev === 1 && !("cages" in e.puzzle)));
});
for (const e of legacy) {
  check(`legacy ${e.era} ${e.level} ${e.seed}: deals byte for byte with preKiller pinned`, () => {
    const pins = ["preKiller", ...(e.era === "live" ? [] : [e.era])];
    assert.equal(JSON.stringify(dealAt(e.level, e.seed, pins)), JSON.stringify(e.puzzle));
  });
  check(`legacy ${e.era} ${e.level} ${e.seed}: every stored answer grades as before, pinned or not`, () => {
    for (const pin of [false, true]) {
      pinPreKiller(pin);
      try {
        for (const c of e.cases) {
          const g = gradeAnswer(e.puzzle, c.answer, c.msRemaining) as { score: number; isCorrect: boolean; extra?: unknown };
          assert.equal(g.score, c.score, `score (${pin ? "pinned" : "live"})`);
          assert.equal(g.isCorrect, c.isCorrect);
          assert.deepEqual(plain(g.extra), plain(c.extra));
        }
      } finally {
        pinPreKiller(false);
      }
    }
  });
}

// ------------------------------------------------------------------ 2. the new deal
for (const level of LEVELS) {
  check(`${level}: rooms deal Killer Sudoku with the level's givens, clock and rules`, () => {
    const s = KILLER_LEVELS[level];
    for (const seed of [3, 41, 207, 5003, 66, 147, 9001]) {
      const p = dealAt(level, seed);
      assert.ok(isKillerSudoku(p), "killer");
      assert.equal(p.sudokuRev, SUDOKU_REV_KILLER);
      assert.equal(p.givens.filter(Boolean).length, s.givens, "givens");
      assert.equal(p.timeLimitMs, s.timeMs, "clock");
      assert.equal(p.killerFullByS, s.fullByS, "speed time");
      assert.equal(p.clashes === "check", s.clashes === "check", "clashes");
      assert.equal(Boolean(p.hideUsed), s.hideUsed, "keypad");
      assert.ok(killerCagesValid(p.cages!), "cages");
      assert.ok(killerSolved(p.solution!, p.givens, p.cages!), "the solution keeps every rule");
      assert.equal(countKillerSolutions(p.givens, p.cages!, 3), 1, "exactly one solution");
      assert.equal(JSON.stringify(dealAt(level, seed)), JSON.stringify(p), "the same room seed deals the same board");
      const pub = splitPuzzle(p).pub as SudokuPuzzleData;
      assert.ok(!("solution" in pub) && Array.isArray(pub.cages), "the solution stays on the server, the cages go to the phone");
      assert.equal(level === "normal" ? undefined : (p as { level?: string }).level, level === "normal" ? undefined : level);
    }
  });
}
check("rooms on different seeds deal different boards", () => {
  const boards = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((s) => JSON.stringify((dealAt("normal", s) as KillerPuzzle).cages)));
  assert.ok(boards.size >= 6, `${boards.size} distinct of 8`);
});

// ------------------------------------------------------------------ 3. the bank
check("the bank rebuilds byte for byte", () => {
  assert.equal(serialiseKillerBank(buildKillerBank()), readFileSync(new URL("../src/lib/duel/killerSudokuBank.server.json", import.meta.url), "utf8"));
});
const bands: Record<string, { advanced: number[]; trials: number[]; blanks: number; cages: number[] }> = {};
for (const level of KILLER_LEVEL_NAMES) {
  check(`${level}: every bank entry and mirror is proved (cages, givens, one solution, the person's band)`, () => {
    const s = KILLER_LEVELS[level];
    const pool = KILLER_BANK[level];
    assert.ok(pool.length >= 100, `${pool.length} entries`);
    bands[level] = { advanced: [], trials: [], blanks: 36 - s.givens, cages: [] };
    let bad = 0;
    for (const entry of pool)
      for (let mirror = 0; mirror < 4; mirror++) {
        const b = unpackKiller(entry, mirror);
        const person = killerPersonSolve(b.givens, b.cages);
        const ok =
          killerCagesValid(b.cages) &&
          killerSolved(b.solution, b.givens, b.cages) &&
          b.givens.filter(Boolean).length === s.givens &&
          b.givens.every((g, c) => !g || g === b.solution[c]) &&
          countKillerSolutions(b.givens, b.cages, 3) === 1 &&
          inKillerBand(person, s, b.givens) &&
          person.grid.join("") === b.solution.join("");
        if (!ok) bad++;
        if (mirror === 0) {
          bands[level]!.advanced.push(person.advanced);
          bands[level]!.trials.push(person.trials);
          bands[level]!.cages.push(b.cages.length);
        }
      }
    assert.equal(bad, 0, `${bad} of ${pool.length * 4} not proved`);
  });
}
check("the levels step up: fewer givens, and the advanced steps a person needs rise from Easy to Expert", () => {
  const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!;
  const report = KILLER_LEVEL_NAMES.map((l) => {
    const b = bands[l]!;
    const tr = b.trials.filter(Boolean).length;
    // A person's seconds (killerPersonSeconds): 1.8 s a square, 4 s an advanced step, 8 s a trial.
    const secs = b.advanced.map((a, i) => b.blanks * 1.8 + a * 4 + b.trials[i]! * 8);
    return { l, blanks: b.blanks, cages: med(b.cages), adv: [Math.min(...b.advanced), med(b.advanced), Math.max(...b.advanced)], trials: tr, secs: [Math.round(Math.min(...secs)), Math.round(med(secs)), Math.round(Math.max(...secs))] };
  });
  for (const r of report)
    console.log(`  band ${r.l}: ${r.blanks} blanks, ${r.cages} cages (median), advanced steps min/median/max ${r.adv.join("/")}, ${r.trials} boards needing a trial, person ~${r.secs.join("/")} s`);
  for (let i = 1; i < report.length; i++) {
    assert.ok(report[i]!.blanks > report[i - 1]!.blanks, "givens fall");
    assert.ok(report[i]!.adv[1]! >= report[i - 1]!.adv[1]!, `${report[i]!.l} median advanced ≥ ${report[i - 1]!.l}'s`);
    assert.ok(report[i]!.secs[1]! > report[i - 1]!.secs[1]!, `${report[i]!.l} takes a person longer`);
  }
  assert.ok(report.every((r) => r.secs[2]! <= KILLER_LEVELS[r.l].timeMs / 1000), "every board inside its clock at a person's pace");
});

// ------------------------------------------------------------------ 4. the rules
check("rules: clashes in rows, columns, boxes and cages; broken cages; solved only for the solution; the pad's counts", () => {
  const p = dealAt("normal", 77) as KillerPuzzle;
  const sol = p.solution!;
  assert.equal(killerClashes(sol, p.cages).size, 0);
  assert.ok(killerSolved(sol, p.givens, p.cages));
  assert.ok(killerCageStates(sol, p.cages).every((s) => s.right && !s.broken));
  // A cage of two or more: two of its squares given the same digit clash and break it.
  const cage = p.cages.find((c) => c.cells.length >= 2)!;
  const grid = new Array(36).fill(0);
  grid[cage.cells[0]!] = 1;
  grid[cage.cells[1]!] = 1;
  assert.ok(killerClashes(grid, p.cages).has(cage.cells[0]!) && killerClashes(grid, p.cages).has(cage.cells[1]!), "a repeat in a cage clashes");
  assert.ok(killerCageStates(grid, p.cages)[p.cages.indexOf(cage)]!.broken, "a repeat breaks the cage");
  // Over its sum.
  const over = new Array(36).fill(0);
  over[cage.cells[0]!] = Math.min(6, cage.sum);
  over[cage.cells[1]!] = 6 === over[cage.cells[0]!] ? 5 : 6;
  if (over[cage.cells[0]!] + over[cage.cells[1]!] > cage.sum) assert.ok(killerCageStates(over, p.cages)[p.cages.indexOf(cage)]!.broken, "over its sum breaks it");
  // Full on the wrong sum: swap two digits of the solution across cages so a row stays legal but a cage sum changes.
  const swapped = [...sol];
  const a = 0;
  const b = swapped.findIndex((v, c) => c > 0 && Math.floor(c / 6) === 0 && p.cages.findIndex((k) => k.cells.includes(c)) !== p.cages.findIndex((k) => k.cells.includes(a)));
  [swapped[a], swapped[b]] = [swapped[b]!, swapped[a]!];
  assert.ok(!killerSolved(swapped, p.givens, p.cages), "any other grid is not solved");
  assert.deepEqual(killerDigitsLeft(new Array(36).fill(0)), [0, 6, 6, 6, 6, 6, 6]);
  assert.deepEqual(killerDigitsLeft(sol), [0, 0, 0, 0, 0, 0, 0]);
  const one = new Array(36).fill(0);
  one[5] = 3;
  assert.equal(killerDigitsLeft(one)[3], 5, "a placed 3 leaves five");
  assert.ok(!killerCagesValid([{ cells: [0, 2], sum: 3 }]), "cages that don't cover the grid, or aren't joined, are refused");
});

// ------------------------------------------------------------------ 5. grading
check("grading: clean finish 200, wrong digits cost the clean bonus, no timeline no bonus, credit less wrong digits left", () => {
  for (const level of LEVELS) {
    const p = dealAt(level, 31);
    const sol = p.solution!;
    const limit = p.timeLimitMs!;
    const enc = (f: (c: number) => number) => encodeSudoku(p.givens.map((g, c) => (g ? g : f(c))));
    const blanks = p.givens.flatMap((g, c) => (g ? [] : [c]));
    const finished = enc((c) => sol[c]!);
    const wrong = (c: number) => (sol[c]! % 6) + 1;
    const fast = gradeAnswer(p, sentAnswer(p, [{ answer: finished, atMs: 20_000 }]), limit - 20_000);
    assert.ok(fast.isCorrect && fast.score === 200, `${level} clean fast finish ${fast.score}`);
    const two = new Set(blanks.slice(0, 2));
    const slip = gradeAnswer(p, sentAnswer(p, [{ answer: enc((c) => (two.has(c) ? wrong(c) : 0)), atMs: 2_000 }, { answer: enc(() => 0), atMs: 3_000 }, { answer: finished, atMs: 20_000 }]), limit - 20_000);
    assert.equal(slip.score, 195, `${level} two wrong digits ever entered: 2.5 off each`);
    const noTimeline = gradeAnswer(p, finished, limit - 20_000);
    assert.equal(noTimeline.score, 190, `${level} no timeline, no clean bonus`);
    // Speed: full at the level's own time, then less.
    const at = KILLER_LEVELS[level].fullByS * 1000;
    const onTime = gradeAnswer(p, sentAnswer(p, [{ answer: finished, atMs: at }]), limit - at);
    const late = gradeAnswer(p, sentAnswer(p, [{ answer: finished, atMs: at + 15_000 }]), limit - at - 15_000);
    assert.ok(onTime.score === 200 && late.score < 200 && late.score > 150, `${level} speed full by ${KILLER_LEVELS[level].fullByS} s (${onTime.score}, ${late.score})`);
    const half = new Set(blanks.slice(0, Math.floor(blanks.length / 2)));
    const halfRight = gradeAnswer(p, enc((c) => (half.has(c) ? sol[c]! : 0)), 0).score;
    const halfOneWrong = gradeAnswer(p, enc((c) => (half.has(c) ? sol[c]! : c === blanks[blanks.length - 1] ? wrong(c) : 0)), 0).score;
    assert.ok(halfRight > 50 && halfRight < 70 && Math.abs(halfRight - halfOneWrong - 5) <= 1, `${level} half right ${halfRight}, one wrong left ${halfOneWrong}`);
    assert.equal(gradeAnswer(p, enc(() => 0), 0).score, 0, "an empty grid scores 0");
  }
});
check("guessing never pays: random fills average below an empty grid, and guessing the rest of a half-right grid loses on average", () => {
  for (const level of LEVELS) {
    const p = dealAt(level, 59);
    const sol = p.solution!;
    const enc = (f: (c: number) => number) => encodeSudoku(p.givens.map((g, c) => (g ? g : f(c))));
    const blanks = p.givens.flatMap((g, c) => (g ? [] : [c]));
    const half = new Set(blanks.slice(0, Math.floor(blanks.length / 2)));
    const base = gradeAnswer(p, enc((c) => (half.has(c) ? sol[c]! : 0)), 0).score;
    let random = 0;
    let guessed = 0;
    const R = 200;
    withSeededRandom(level.length * 97, () => {
      for (let i = 0; i < R; i++) {
        random += gradeAnswer(p, enc(() => 1 + Math.floor(Math.random() * 6)), 0).score;
        guessed += gradeAnswer(p, enc((c) => (half.has(c) ? sol[c]! : 1 + Math.floor(Math.random() * 6))), 0).score;
      }
    });
    assert.ok(random / R <= 1, `${level} random fills average ${(random / R).toFixed(1)}`);
    assert.ok(guessed / R < base, `${level} guessing the rest ${(guessed / R).toFixed(1)} vs leaving it ${base}`);
  }
});

// ------------------------------------------------------------------ 6. texts
check("the texts describe Killer Sudoku; pinned, as before", () => {
  const live = PUZZLE_INSTRUCTIONS.sudoku;
  const text = JSON.stringify(live);
  assert.match(text, /cage/i);
  assert.match(live.goal, /cage|Killer/i);
  pinPreKiller(true);
  try {
    const old = PUZZLE_INSTRUCTIONS.sudoku;
    assert.equal(old.goal, "Fill the 6 × 6 sudoku grid.");
    assert.ok(!/cage/i.test(JSON.stringify(old)));
  } finally {
    pinPreKiller(false);
  }
});

// ------------------------------------------------------------------ 7. the era plumbing
check("the pin and the layer come after every one before the Logic redesign (other games' redesign eras may follow)", () => {
  const pins = [...DEAL_PIN_NAMES];
  assert.ok(pins.indexOf("preKiller") > pins.indexOf("preRegionsGiven") && pins.indexOf("preRegionsGiven") >= 0);
  const layers = DEAL_LAYERS.map((l) => l.name);
  assert.ok(layers.indexOf("killerSudoku") > layers.indexOf("regionsGiven") && layers.indexOf("regionsGiven") >= 0);
});

console.log(failed ? `FAIL killer-sudoku-check: ${failed} failed, ${passed} passed` : `PASS killer-sudoku-check: ${passed} checks`);
process.exit(failed ? 1 : 0);
