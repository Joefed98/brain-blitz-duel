import assert from "node:assert/strict";

import { solveTentsCamp } from "../../src/lib/duel/logicHuman.server";
import { TENTS_CAMP_LEVELS } from "../../src/lib/duel/logicDec22/tentsRules";
import { countTentSolutions, encodeTentsCamp, orthNeighbours, tentsAllReach, tentsLit, tentsOpenGround } from "../../src/lib/duel/tents";
import type { TentsPuzzleData } from "../../src/lib/duel/types";
import { fullByMs, paced, type Dec22Spec } from "./kit";

const P = (p: unknown) => p as TentsPuzzleData;
const upTo = (list: readonly number[]) => list.map((_, i) => encodeTentsCamp(list.slice(0, i + 1), []));
/** Squares that are neither tree nor answer. */
const others = (p: TentsPuzzleData) => [...Array(p.size * p.height!).keys()].filter((c) => !p.trees.includes(c) && !p.solution!.includes(c));

export const spec: Dec22Spec = {
  type: "tents",
  stamp: { tentsRev: 1, depthRev: 2, notesRev: 1 },
  secret: ["solution"],
  prove(puzzle, level) {
    const p = P(puzzle);
    const set = TENTS_CAMP_LEVELS[level];
    assert.equal(p.size, 8);
    assert.equal(p.height, set.height);
    assert.equal(p.gates!.length, set.gates);
    assert.equal([...p.rowCounts, ...p.colCounts].filter((n) => n < 0).length, Math.round((8 + set.height) * set.hidden));
    assert.equal(Boolean(p.hedges?.length), level === "expert", "hedges on Expert only");
    for (const [a, b] of p.hedges ?? []) assert.ok(orthNeighbours(a, 8, set.height).includes(b) && !p.trees.includes(a) && !p.trees.includes(b));
    for (const g of p.gates!) {
      const r = Math.floor(g.cell / 8);
      const c = g.cell % 8;
      assert.ok(g.side === "n" ? r === 0 : g.side === "s" ? r === set.height - 1 : g.side === "w" ? c === 0 : c === 7, "a gate stands on the edge");
    }
    assert.equal(countTentSolutions(p, 2), 1, "one layout with the gate");
    const { gates: _g, hedges: _h, ...without } = p;
    assert.equal(countTentSolutions(without, 2), 2, "more than one without it");
    const person = solveTentsCamp(p);
    assert.ok(person.solved && person.access >= set.access && person.opening >= 1, JSON.stringify(person));
    if (set.gates === 2) {
      const [a, b] = p.gates!.map((g) => tentsOpenGround({ ...p, gates: [g] }, p.solution!));
      assert.ok(a!.size && b!.size && ![...a!].some((c) => b!.has(c)), "two camping areas");
    }
  },
  perfect: (p) => paced(upTo(P(p).solution!), fullByMs(p)),
  cases(puzzle) {
    const p = P(puzzle);
    const sol = p.solution!;
    const [w1, w2, w3, w4, w5] = others(p) as [number, number, number, number, number];
    const end = fullByMs(p);
    const fin = encodeTentsCamp(sol, []);
    const with_ = (cell: number) => encodeTentsCamp([cell], []);
    const undone = (cells: number[]) => cells.flatMap((c) => [with_(c), encodeTentsCamp([], [])]);
    const n = sol.length;
    return [
      { name: "a wrong tent turned to grass on the next tap is free", steps: paced([with_(w1), encodeTentsCamp([], [w1]), fin], end), score: 200, finished: true },
      { name: "a wrong tent undone costs 5", steps: paced([with_(w1), encodeTentsCamp([], []), encodeTentsCamp([sol[0]!], []), fin], end), score: 195, finished: true },
      { name: "the same wrong square costs once", steps: paced([with_(w1), "", with_(w1), encodeTentsCamp([sol[0]!], []), fin], end), score: 195, finished: true },
      { name: "a wrong tent left while tapping elsewhere costs 5", steps: paced([with_(w1), encodeTentsCamp([w1, sol[0]!], []), encodeTentsCamp([sol[0]!], [w1]), fin], end), score: 195, finished: true },
      { name: "five wrong squares cost no more than 20", steps: paced([...undone([w1, w2, w3, w4, w5]), fin], end), score: 180, finished: true },
      { name: "a finish at the buzzer keeps the clean camp only", steps: [{ answer: fin, atMs: p.timeLimitMs! }], score: 170, finished: true },
      { name: "unfinished: 120 by the share, nothing early at the buzzer", steps: [{ answer: encodeTentsCamp(sol.slice(0, n - 1), []), atMs: p.timeLimitMs! }], buzzer: true, score: Math.round((120 * (n - 1)) / n), finished: false },
      { name: "unfinished: 10 off a wrong tent standing", steps: [{ answer: encodeTentsCamp([...sol.slice(0, 3), w1], []), atMs: p.timeLimitMs! }], buzzer: true, score: Math.round(360 / n - 10), finished: false },
      { name: "grass alone scores nothing", steps: [{ answer: encodeTentsCamp([], [w1, w2]), atMs: 1000 }], buzzer: true, score: 0, finished: false },
    ];
  },
  extra(banks, check) {
    check("the page's example: a corner tent between two trees is shut in; grass there is open ground", () => {
      const board = { size: 3, height: 3, trees: [1, 3], rowCounts: [-1, -1, -1], colCounts: [-1, -1, -1], gates: [{ cell: 8, side: "e" as const }] };
      assert.deepEqual([...tentsLit(board, [0, 2])], [2]);
      assert.equal(tentsAllReach(board, [2]), true);
    });
    check("a hedge blocks the way but not the square", () => {
      const board = { size: 3, height: 1, trees: [], rowCounts: [-1], colCounts: [-1, -1, -1], gates: [{ cell: 2, side: "e" as const }] };
      assert.equal(tentsAllReach(board, [0]), true);
      assert.equal(tentsAllReach({ ...board, hedges: [[0, 1]] }, [0]), false);
      assert.equal(tentsAllReach({ ...board, hedges: [[1, 2]] }, [0]), false);
    });
    check("a layout legal by the older rules and shut in is refused", () => {
      for (const p of banks.normal.slice(0, 20).map(P)) {
        const { gates: _g, ...without } = p;
        const layouts: number[][] = [];
        countTentSolutions(without, 5, (t) => layouts.push(t));
        assert.ok(layouts.some((t) => !tentsAllReach(p, t)));
      }
    });
    check("the squares the gate rules out are spread over the field, not kept to the corners", () => {
      for (const level of ["normal", "hard", "expert"] as const) {
        const cells = banks[level].flatMap((p) => solveTentsCamp(P(p)).accessCells);
        const corner = cells.filter((c) => [0, 7].includes(c % 8) && (c < 8 || c >= 8 * (TENTS_CAMP_LEVELS[level].height - 1)));
        assert.ok(corner.length < cells.length / 2, `${corner.length} of ${cells.length} in corners`);
        assert.ok(new Set(cells).size >= 15, `${new Set(cells).size} squares`);
      }
    });
  },
};
