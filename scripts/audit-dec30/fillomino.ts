/** Regions · replay the same mistake, a real Undo and a deliberate repeat. --all visits every bank entry in all eight orientations. */
import assert from "node:assert/strict";
import { regionUndoDraft } from "../../src/lib/duel/agreed/regions";
import { REGIONS_BANK } from "../../src/lib/duel/agreed/regionsBank.data";
import { withDealOptions } from "../../src/lib/duel/dealEra";
import { encodeFillomino, fillominoNeighbours } from "../../src/lib/duel/fillomino";
import type { FillominoPuzzleData } from "../../src/lib/duel/types";
import { grade, LEVELS, publicHalf, roomSeeds, timed } from "../logic-agreed-b-kit";
import { is200, practiceGrade, roomDeal, roomGrade } from "../pattern-dec22-lib";

function replay(p: FillominoPuzzleData, drafts: string[], mistakes: number) {
  const run = timed(drafts, 300);
  const room = roomGrade(p, run.answer, run.endMs);
  const practice = practiceGrade(p, run.answer, run.endMs);
  for (const g of [room, practice]) {
    assert.equal(g.isCorrect, true);
    assert.equal(g.extra?.["mistakes"], mistakes);
    assert.equal(g.score, 200 - 5 * mistakes);
    if (!mistakes) assert.ok(is200(g));
  }
  return room.score;
}

const all = process.argv.includes("--all");
for (const level of LEVELS) {
  const seen = new Set<string>();
  const total = all ? 8 * REGIONS_BANK[level].length : 1;
  for (const seed of [41, ...roomSeeds(12_000)]) {
    const p = roomDeal("fillomino", level, seed);
    assert.ok(p.type === "fillomino" && p.solution && p.fillominoRev === 5);
    const start = encodeFillomino(p.givens);
    if (seen.has(start)) continue;
    seen.add(start);
    assert.deepEqual(roomDeal("fillomino", level, seed), p);
    assert.equal(publicHalf(p).solution, undefined);
    const old = withDealOptions({ pins: ["prePuzzlesB"] }, () => roomDeal("fillomino", level, seed));
    assert.ok(old.type === "fillomino" && old.fillominoRev === 4);
    assert.deepEqual({ ...p, fillominoRev: 4 }, old);

    // Tap the solution one cell at a time. Put a 1 beside a given 1 to make just one bad stroke.
    const cell = p.givens.findIndex((g, i) => !g && fillominoNeighbours(p.size, i).some((j) => p.givens[j] === 1));
    assert.ok(cell >= 0);
    const bad = encodeFillomino(p.givens.map((v, c) => c === cell ? 1 : v));
    const values = [...p.givens];
    const solve: string[] = [];
    for (const [i, g] of p.givens.entries()) {
      if (g) continue;
      values[i] = p.solution[i]!;
      solve.push(encodeFillomino(values));
    }
    const restore = regionUndoDraft(bad);
    const clear = regionUndoDraft(start);
    const perfect = replay(p, solve, 0);
    const once = replay(p, [bad, start, ...solve], 1);
    const undo = replay(p, [bad, start, restore, start, ...solve], 1);
    const repeat = replay(p, [bad, start, bad, start, ...solve], 2);
    const former = replay(old, [bad, start, bad, start, ...solve], 2);
    if (seed === 41) {
      console.log(level, { cell, perfect, once, undo, repeat, former });
      // Undo a second Reset, then the first stroke itself. Its charge survives both undos.
      replay(p, [bad, start, restore, start, restore, clear, ...solve], 1);
      replay(p, [bad, clear, bad, clear, ...solve], 2);
      // A tag cannot excuse a new error or skip back past the immediately preceding position.
      replay(p, [restore, start, ...solve], 1);
      replay(p, [bad, start, solve[0]!, restore, start, ...solve], 2);
      // The buzzer after Undo still stores a plain, unfinished board.
      const timeout = grade(p, timed([bad, start, restore], 300).answer, 0);
      assert.ok(!timeout.isCorrect && timeout.answer === bad && timeout.extra?.["mistakes"] === 1);
    }
    if (seen.size === total) break;
  }
  assert.equal(seen.size, total);
  console.log(level, seen.size, "distinct boards. Both graders agree.");
}
