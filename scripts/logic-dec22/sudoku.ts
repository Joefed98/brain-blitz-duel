import assert from "node:assert/strict";

import { countKillerSolutions, killerCagesValid, killerPersonSolve, killerSolved } from "../../src/lib/duel/killerSudoku";
import { boxBoardHolds, cageShapes } from "../../src/lib/duel/logicDec22/box.server";
import { BOX_LEVELS } from "../../src/lib/duel/logicDec22/boxRules";
import { LOGIC_DEC22_LEVELS } from "../../src/lib/duel/logicDec22/live";
import type { SudokuPuzzleData } from "../../src/lib/duel/types";
import { fullByMs, paced, type Dec22Spec } from "./kit";

const P = (p: unknown) => p as SudokuPuzzleData & { cages: { cells: number[]; sum: number }[]; solution: number[] };
const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const blanksOf = (p: SudokuPuzzleData) => p.givens.flatMap((g, c) => (g ? [] : [c]));
const withDigit = (grid: readonly number[], cell: number, d: number) => grid.map((v, c) => (c === cell ? d : v));
/** The grid after each right digit, from the givens. */
function fills(p: ReturnType<typeof P>): string[] {
  let grid: readonly number[] = p.givens;
  return blanksOf(p).map((c) => (grid = withDigit(grid, c, p.solution[c]!)).join(""));
}

export const spec: Dec22Spec = {
  type: "sudoku",
  stamp: { sudokuRev: 3, depthRev: 3 },
  secret: ["solution"],
  prove(puzzle, level) {
    const p = P(puzzle);
    const set = BOX_LEVELS[level];
    assert.equal(p.givens.filter(Boolean).length, set.givens);
    assert.deepEqual([p.timeLimitMs, p.clashes ?? "live", p.hideUsed ?? false, p.killerFullByS], [120_000, set.clashes, set.hideUsed, set.fullByS]);
    assert.ok(killerCagesValid(p.cages) && killerSolved(p.solution, p.givens, p.cages));
    assert.equal(countKillerSolutions(p.givens, p.cages, 2), 1, "one answer");
    assert.ok(boxBoardHolds(level, p), "openings, cage variety, reasoning band and a person's time");
  },
  perfect: (p) => paced(fills(P(p)), fullByMs(p)),
  cases(puzzle) {
    const p = P(puzzle);
    const start = p.givens.join("");
    const all = fills(p);
    const end = fullByMs(p);
    const blanks = blanksOf(p);
    const bad = (k: number, by = 1) => withDigit(p.givens, blanks[k]!, ((p.solution[blanks[k]!]! - 1 + by) % 6) + 1).join("");
    const share = (right: number, wrong: number) => (120 * right) / blanks.length - 5 * wrong;
    const last = blanks.at(-1)!;
    return [
      { name: "a wrong digit cleared costs 5", steps: paced([bad(0), start, ...all], end), score: 195, finished: true },
      { name: "the same wrong digit again costs nothing more", steps: paced([bad(0), start, bad(0), start, ...all], end), score: 195, finished: true },
      { name: "two different wrong digits in one square cost 10", steps: paced([bad(0), bad(0, 2), ...all], end), score: 190, finished: true },
      { name: "five wrong digits empty the bonus and no more", steps: paced([0, 1, 2, 3, 4].map((k) => bad(k)).concat(all), end), score: 180, finished: true },
      { name: "a finish at the buzzer keeps the clean grid only", steps: [{ answer: all.at(-1)!, atMs: p.timeLimitMs! }], score: 170, finished: true },
      { name: "unfinished: the share filled, at the buzzer", steps: [{ answer: all.at(-2)!, atMs: p.timeLimitMs! }], buzzer: true, score: (n) => n <= 130 && Math.abs(n - share(blanks.length - 1, 0)) <= 1, finished: false },
      { name: "unfinished: a wrong digit left costs 5", steps: [{ answer: withDigit(p.solution, last, (p.solution[last]! % 6) + 1).join(""), atMs: p.timeLimitMs! }], score: (n) => Math.abs(n - share(blanks.length - 1, 1)) <= 1, finished: false },
    ];
  },
  extra(banks, check) {
    check("each level needs more reasoning than the last, on varied cages", () => {
      const rows = LOGIC_DEC22_LEVELS.map((l) => banks[l].map((x) => P(x)));
      const steps = rows.map((list) => mean(list.map((p) => killerPersonSolve(p.givens, p.cages).advanced + killerPersonSolve(p.givens, p.cages).trials)));
      for (let i = 1; i < 4; i++) assert.ok(steps[i]! > steps[i - 1]! + 1, `steps past the basics ${steps.map((n) => n.toFixed(1)).join(" ")}`);
      rows.forEach((list, i) => assert.ok(mean(list.map((p) => cageShapes(p.cages))) >= BOX_LEVELS[LOGIC_DEC22_LEVELS[i]!].shapes));
    });
  },
};
