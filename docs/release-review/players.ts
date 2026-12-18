import assert from "node:assert/strict";
import { dealAt } from "../../scripts/level-tune";
import { limitSteps, puzzleRun, TUNE_LEVELS } from "../../scripts/logic-1-tune";
import { KITS } from "../../scripts/puzzle-fairness/kits";
import { SKILLS, makeRng, hashText, thinkMs } from "../../scripts/puzzle-fairness/kit";
import { asPhoneSends, gradeSteps } from "../../scripts/standard-lib";
import { killerPersonSolve } from "../../src/lib/duel/killerSudoku";
import { sudokuLogicSolve } from "../../src/lib/duel/sudokuLogic";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import {
  floodApply,
  floodSolved,
  regionCells,
  floodColsOf,
  floodColoursOf,
  encodeFloodMoves,
} from "../../src/lib/duel/flood";
import { floodMoveLimit } from "../../src/lib/duel/moveLimits";

function bounded(p, rng, skill) {
  const size = floodColsOf(p),
    colours = floodColoursOf(p),
    cap = floodMoveLimit(p);
  assert(cap > 0);
  const choices = Array.from({ length: colours }, (_, i) => i);
  const base = 3 * (1 + Math.max(0, colours - 5) * 0.2) * Math.sqrt(p.grid.length / 196);
  const steps = [],
    moves = [];
  let grid = p.grid,
    atMs = 0;
  while (!floodSolved(grid) && moves.length < cap) {
    const options = choices
      .filter((c) => c !== grid[0])
      .map((c) => {
        const next = floodApply(grid, c, size, colours);
        const now = regionCells(next, size).length;
        let best = now;
        if (moves.length + 1 < cap && !floodSolved(next)) {
          for (const d of choices)
            if (d !== c)
              best = Math.max(best, regionCells(floodApply(next, d, size, colours), size).length);
        }
        return { c, next, now, best };
      })
      .sort((a, b) => b.best - a.best || b.now - a.now || a.c - b.c);
    const tap =
      options.length > 1 && rng.chance(skill.err) ? rng.pick(options.slice(1)) : options[0];
    grid = tap.next;
    moves.push(tap.c);
    atMs += thinkMs(rng, base, skill);
    steps.push({ answer: encodeFloodMoves(moves), atMs });
  }
  return steps;
}
for (const game of ["sudoku", "flood"])
  for (const level of TUNE_LEVELS) {
    const rows = [];
    for (let n = 0; n < 140; n++) {
      const p = dealAt(game, level, n),
        key = game + ":" + level + ":" + n,
        limit = puzzleTimeLimitMs(p);
      const row = [];
      const solved = game === "sudoku" ? killerPersonSolve(p.givens, p.cages) : null;
      if (solved) {
        assert(solved.solved);
        assert.deepEqual(solved.grid, p.solution);
      }
      for (const bot of ["great", "near"]) {
        const old = puzzleRun(game, p, bot, key);
        const rng = makeRng(hashText("logic-1-tune:" + key + ":" + bot)),
          skill = SKILLS[bot];
        let steps;
        if (solved) {
          // Cancel the old uncaged surcharge and charge the same nine seconds per advanced deduction or trial.
          const time = 3.5 * p.givens.filter((x) => !x).length;
          const ratio =
            (time +
              (process.argv.includes("--sensitivity")
                ? 4 * solved.advanced + 8 * solved.trials
                : 9 * (solved.advanced + solved.trials))) /
            (time + 9 * sudokuLogicSolve(p.givens).advanced);
          steps = KITS.sudoku.play(
            { givens: p.givens, solution: solved.grid },
            rng,
            { ...skill, pace: skill.pace * ratio },
            limit,
          ).steps;
        } else {
          const visible = { ...p };
          delete visible.solution;
          steps = bounded(visible, rng, skill);
        }
        const sent = limitSteps(steps).filter((s) => s.atMs <= limit);
        const result = gradeSteps(p, asPhoneSends(p, sent));
        assert(result.score >= 0 && result.score <= 200);
        row.push(old.score, result.score, +old.finished, +result.isCorrect);
      }
      rows.push(row);
    }
    for (const sample of [rows.slice(0, 20), rows.slice(20)])
      console.log(
        game,
        level,
        sample.length,
        sample[0]
          .map((_, i) =>
            (sample.reduce((s, r) => s + r[i], 0) / (i % 4 < 2 ? sample.length : 1)).toFixed(2),
          )
          .join(" "),
      );
  }
