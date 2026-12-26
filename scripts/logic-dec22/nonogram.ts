import assert from "node:assert/strict";

import { LOGIC_DEC22_LEVELS } from "../../src/lib/duel/logicDec22/live";
import { MOSAIC_PICTURES } from "../../src/lib/duel/logicDec22/mosaicPictures.server";
import { MOSAIC_LEVELS, MOSAIC_TRIALS_MAX } from "../../src/lib/duel/logicDec22/mosaicRules";
import { countNonoSolutions, decodeNonoCells, encodeNonoCells, encodeNonoDraft, nonoLogicSolve, sameClue, lineClue, type NonoMarks } from "../../src/lib/duel/nonogram";
import type { NonoPuzzleData } from "../../src/lib/duel/types";
import { fullByMs, paced, type Dec22Spec } from "./kit";

const P = (p: unknown) => p as NonoPuzzleData;
const draft = (cells: readonly number[]) => cells.join(",");
const inkOf = (p: NonoPuzzleData) => p.pattern!.flatMap((on, i) => (on ? [i] : []));
const fills = (cells: readonly number[]) => cells.map((_, i) => draft(cells.slice(0, i + 1)));
const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/** Readings of the whole board needed when each uses only what the last one settled, and the share the first settles. */
function readings(p: NonoPuzzleData): { waves: number; first: number } {
  const [w, h] = [p.cols.length, p.rows.length];
  const lines = [...p.rows.map((clue, r) => ({ clue, at: Array.from({ length: w }, (_, c) => r * w + c) })), ...p.cols.map((clue, c) => ({ clue, at: Array.from({ length: h }, (_, r) => r * w + c) }))];
  const fits = lines.map(({ clue, at }) => {
    const out: boolean[][] = [];
    for (let mask = 0; mask < 1 << at.length; mask++) {
      const cells = at.map((_, i) => (mask & (1 << i)) !== 0);
      if (sameClue(clue, lineClue(cells))) out.push(cells);
    }
    return out;
  });
  let known = new Array<boolean | null>(w * h).fill(null);
  let first = 0;
  for (let waves = 1; ; waves++) {
    const next = [...known];
    lines.forEach(({ at }, k) => {
      const ok = fits[k]!.filter((f) => at.every((cell, i) => known[cell] === null || known[cell] === f[i]));
      at.forEach((cell, i) => ok.every((f) => f[i] === ok[0]![i]) && (next[cell] = ok[0]![i]!));
    });
    if (waves === 1) first = next.filter((v) => v !== null).length / next.length;
    if (!next.includes(null) || next.every((v, i) => v === known[i])) return { waves, first };
    known = next;
  }
}

/** Pictures that fit the clues, up to two: row by row, each column's runs checked against its clue as they grow. */
function countPictures(p: Pick<NonoPuzzleData, "rows" | "cols">): number {
  const [w, h] = [p.cols.length, p.rows.length];
  const rowFits = p.rows.map((clue) =>
    Array.from({ length: 1 << w }, (_, mask) => Array.from({ length: w }, (_, c) => (mask & (1 << c)) !== 0)).filter((cells) => sameClue(clue, lineClue(cells))),
  );
  let found = 0;
  // Each column as [runs closed, length of the run in hand].
  const walk = (row: number, state: readonly (readonly [number, number])[]) => {
    if (found > 1) return;
    if (row === h) {
      if (state.every(([done, run], c) => (run ? run === p.cols[c]![done] && done + 1 === p.cols[c]!.length : done === p.cols[c]!.length))) found++;
      return;
    }
    next: for (const cells of rowFits[row]!) {
      const after: [number, number][] = [];
      for (let c = 0; c < w; c++) {
        const clue = p.cols[c]!;
        const [done, run] = state[c]!;
        if (cells[c]) {
          if (done >= clue.length || run + 1 > clue[done]!) continue next;
          after.push([done, run + 1]);
        } else if (run) {
          if (run !== clue[done]) continue next;
          after.push([done + 1, 0]);
        } else after.push([done, 0]);
        const [d, r] = after[c]!;
        const need = clue.slice(d).reduce((a, b) => a + b + 1, -1) - r;
        if (need > h - row - 1) continue next;
      }
      walk(row + 1, after);
    }
  };
  walk(0, p.cols.map(() => [0, 0] as const));
  return found;
}

export const spec: Dec22Spec = {
  type: "nonogram",
  stamp: { mosaicRev: 1, depthRev: 2, notesRev: 1 },
  secret: ["pattern", "picture"],
  prove(puzzle, level) {
    const p = P(puzzle);
    const set = MOSAIC_LEVELS[level];
    assert.deepEqual([p.cols.length, p.rows.length, p.timeLimitMs, p.lockLines ?? false], [set.cols, set.rows, set.timeLimitMs, set.lockLines]);
    assert.ok([...p.rows, ...p.cols].every((clue) => clue.length > 0), "every line is used");
    assert.equal(countPictures(p), 1, "one answer");
    const solve = nonoLogicSolve(p.rows, p.cols, true);
    assert.ok(solve.solved && solve.probes <= MOSAIC_TRIALS_MAX, "deduction alone reaches the picture");
    // At the human limits (logicHuman.server.ts): a drag for each run along the rows.
    assert.ok(p.rows.flat().length * 0.55 + solve.probes * 1.5 <= set.fullByS, "a person can enter it inside the full-speed time");
  },
  perfect: (p) => paced(fills(inkOf(P(p))), fullByMs(p)),
  cases(puzzle) {
    const p = P(puzzle);
    const ink = inkOf(p);
    const gaps = p.pattern!.flatMap((on, i) => (on ? [] : [i]));
    const end = fullByMs(p);
    const all = fills(ink);
    const [g, g2, g3] = gaps as [number, number, number];
    const crossed = encodeNonoDraft(p.pattern!.map((_, i) => (i === g ? 2 : 0)) as NonoMarks, g);
    return [
      { name: "a wrong square taken back by Undo costs 2", steps: paced([draft([g]), "", ...all], end), score: 198, finished: true },
      { name: "a wrong fill turned straight into a cross is free", steps: paced([draft([g]), crossed, ...all], end), score: 200, finished: true },
      { name: "one crossed only after another move costs 2", steps: paced([draft([g]), draft([g, ink[0]!]), draft([ink[0]!]) + `,x${g}`, ...all.slice(1)], end), score: 198, finished: true },
      { name: "the same wrong square twice is charged once", steps: paced([draft([g]), "", draft([g]), "", ...all], end), score: 198, finished: true },
      { name: "a drag over three wrong squares then Reset costs 6", steps: paced([draft([g]), draft([g, g2]), draft([g, g2, g3]), "", ...all], end), score: 194, finished: true },
      ...(gaps.length >= 10 ? [{ name: "ten wrong squares empty the bonus and no more", steps: paced([...fills(gaps.slice(0, 10)), "", ...all], end), score: 180, finished: true }] : []),
      { name: "a finish at the buzzer keeps the clean picture only", steps: [{ answer: draft(ink), atMs: p.timeLimitMs! }], score: 170, finished: true },
      { name: "unfinished: the share filled, at the buzzer", steps: [{ answer: draft(ink.slice(1)), atMs: p.timeLimitMs! }], buzzer: true, score: (n) => n <= 130 && Math.abs(n - (120 * (ink.length - 1)) / ink.length) <= 1, finished: false },
      { name: "filling every square never pays", steps: [{ answer: draft(p.pattern!.map((_, i) => i)), atMs: 3_000 }], buzzer: true, score: (n) => n <= 130 - 5 * gaps.length + 1 || n === 0, finished: false },
    ];
  },
  extra(banks, check) {
    check("16 different drawn pictures a level, each named once", () => {
      for (const level of LOGIC_DEC22_LEVELS) {
        assert.equal(MOSAIC_PICTURES[level].length, 16);
        assert.equal(new Set(MOSAIC_PICTURES[level].map((p) => p.name)).size, 16);
      }
    });
    check("each level needs more readings, and Normal up settles less at the first", () => {
      const r = LOGIC_DEC22_LEVELS.map((l) => banks[l].map((p) => readings(P(p))));
      const waves = r.map((x) => mean(x.map((y) => y.waves)));
      const first = r.map((x) => mean(x.map((y) => y.first)));
      for (let i = 1; i < 4; i++) assert.ok(waves[i]! > waves[i - 1]! && (i === 3 || first[i]! < first[i - 1]!), `readings ${waves.map((n) => n.toFixed(2)).join(" ")}, first ${first.map((n) => n.toFixed(2)).join(" ")}`);
    });
    check("this file's fast count agrees with the game's own", () => {
      for (const p of [...banks.easy, ...banks.normal].map(P)) assert.equal(countPictures(p), countNonoSolutions(p.rows, p.cols, 2));
      const two = { rows: [[1], [1]], cols: [[1], [1]] };
      assert.equal(countPictures(two), 2);
      assert.equal(countNonoSolutions(two.rows, two.cols, 2), 2);
    });
    check("a draft's cross never counts as a filled square", () => {
      const marks = [1, 2, 0, 1] as NonoMarks;
      assert.equal(encodeNonoDraft(marks, 1), "0,3,x1");
      assert.equal(encodeNonoDraft(marks, 2), encodeNonoCells(marks));
      assert.deepEqual(decodeNonoCells("0,3,x1", 2, 4), [0, 3]);
    });
  },
};
