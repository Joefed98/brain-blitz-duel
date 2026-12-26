import assert from "node:assert/strict";

import { facingForced, lampLevelHolds, numberedBeside } from "../../src/lib/duel/logicDec22/lamp.server";
import { LAMP_LEVELS } from "../../src/lib/duel/logicDec22/lampRules";
import { solveLikePerson } from "../../src/lib/duel/logicHuman.server";
import { cornerLamp, countLightUpSolutions, encodeLamps, lampCell, lampFacing, lightUpStatus, lightUpValid, LAMP_CODE, type LightUpBoard } from "../../src/lib/duel/lightUp";
import type { LightUpPuzzleData } from "../../src/lib/duel/types";
import { fullByMs, paced, type Dec22Spec } from "./kit";

const P = (p: unknown) => p as LightUpPuzzleData;
const enc = encodeLamps;
/** The drafts of tapping one lamp in: a bracket goes through each facing up to its own. */
function tapsTo(before: readonly number[], lamp: number): string[] {
  if (lamp < LAMP_CODE) return [enc([...before, lamp], [])];
  return Array.from({ length: lampFacing(lamp) + 1 }, (_, f) => enc([...before, cornerLamp(lampCell(lamp), f)], []));
}
const tapIn = (lamps: readonly number[]) => lamps.flatMap((lamp, i) => tapsTo(lamps.slice(0, i), lamp));

export const spec: Dec22Spec = {
  type: "lightup",
  stamp: { lampRev: 1, depthRev: 2, notesRev: 1 },
  secret: ["solution"],
  prove(puzzle, level) {
    const p = P(puzzle);
    const set = LAMP_LEVELS[level];
    assert.equal(p.size, 9);
    assert.equal(p.height, set.height);
    assert.ok(p.walls.length >= set.walls[0] && p.walls.length <= set.walls[1]);
    assert.ok(p.wallNumbers.filter((n) => n >= 0).length <= Math.round(p.walls.length * set.numbered));
    assert.ok(lampLevelHolds(level, p), "the level's bracket rule");
    if (level === "normal") for (const lamp of p.solution!.filter((l) => l >= LAMP_CODE)) assert.ok(facingForced(p, p.solution!, lamp));
    if (level === "expert") assert.ok(p.brackets!.some((b) => numberedBeside(p, b).length));
    assert.ok(lightUpValid(p, p.solution!));
    assert.equal(countLightUpSolutions(p, 2), 1, "one answer, facings included");
    const person = solveLikePerson(p);
    assert.ok(person.solved, "no guessing");
  },
  perfect: (p) => paced(tapIn(P(p).solution!), fullByMs(p)),
  cases(puzzle) {
    const p = P(puzzle);
    const sol = p.solution!;
    const end = fullByMs(p);
    const fin = enc(sol, []);
    const plain = sol.find((l) => l < LAMP_CODE)!;
    const corner = sol.find((l) => l >= LAMP_CODE)!;
    const taken = new Set([...p.walls, ...p.brackets!, ...sol.map(lampCell)]);
    const [w1, w2, w3, w4, w5] = [...Array(9 * p.height!).keys()].filter((c) => !taken.has(c)) as [number, number, number, number, number];
    const turned = cornerLamp(lampCell(corner), (lampFacing(corner) + 1) % 4);
    const n = sol.length;
    const emptyBracket = p.brackets!.find((b) => !sol.some((l) => lampCell(l) === b));
    const round = (b: number) => [0, 1, 2, 3].map((f) => enc([cornerLamp(b, f)], []));
    return [
      { name: "a wrong lamp tapped straight on to a dot is free", steps: paced([enc([w1], []), enc([], [w1]), fin], end), score: 200, finished: true },
      { name: "a wrong lamp undone costs 5", steps: paced([enc([w1], []), "", enc([plain], []), fin], end), score: 195, finished: true },
      { name: "a wrong lamp left while tapping elsewhere costs 5", steps: paced([enc([w1], []), enc([w1, plain], []), enc([plain], [w1]), fin], end), score: 195, finished: true },
      { name: "the same wrong square costs once", steps: paced([enc([w1], []), "", enc([w1], []), "", fin], end), score: 195, finished: true },
      { name: "five wrong squares cost no more than 20", steps: paced([...[w1, w2, w3, w4, w5].flatMap((w) => [enc([w], []), ""]), fin], end), score: 180, finished: true },
      { name: "turning the right corner lamp the wrong way costs nothing", steps: paced([enc([turned], []), enc([turned, plain], []), fin], end), score: 200, finished: true },
      ...(emptyBracket === undefined
        ? []
        : [
            { name: "a bracket tapped round all four facings to its dot is free", steps: paced([...round(emptyBracket), enc([], [emptyBracket]), fin], end), score: 200, finished: true },
            { name: "a bracket's taps interrupted by another square cost 5", steps: paced([enc([cornerLamp(emptyBracket, 0)], []), enc([cornerLamp(emptyBracket, 0), plain], []), enc([cornerLamp(emptyBracket, 1), plain], []), enc([plain], [emptyBracket]), fin], end), score: 195, finished: true },
          ]),
      { name: "a finish at the buzzer keeps the clean board only", steps: [{ answer: fin, atMs: p.timeLimitMs! }], score: 170, finished: true },
      { name: "unfinished: a corner lamp facing the wrong way is another lamp", steps: [{ answer: enc([...sol.filter((l) => l !== corner), turned], []), atMs: p.timeLimitMs! }], buzzer: true, score: Math.round((120 * (n - 1)) / n - 5), finished: false },
      { name: "unfinished: 5 off another lamp standing", steps: [{ answer: enc([...sol.slice(0, 3), w1], []), atMs: p.timeLimitMs! }], buzzer: true, score: Math.round(360 / n - 5), finished: false },
    ];
  },
  extra(banks, check) {
    // The page's example: a bracket, two open squares, then a lamp beside a wall marked 2 in the same row.
    const row: LightUpBoard = { size: 5, height: 1, walls: [4], wallNumbers: [-1], brackets: [1] };
    check("the page's example: up and right clashes with a lamp along the row; up and left does not, and lights the left", () => {
      const clash = lightUpStatus(row, [cornerLamp(1, 1), 3]);
      assert.deepEqual([...clash.clashing].sort(), [1, 3]);
      const hooded = lightUpStatus(row, [cornerLamp(1, 0), 3]);
      assert.equal(hooded.clashing.size, 0);
      assert.deepEqual([...hooded.lit].sort(), [0, 1, 2, 3]);
    });
    check("two corner lamps back to back stand; face to face they clash", () => {
      const pair = { ...row, brackets: [1, 2] };
      assert.equal(lightUpStatus(pair, [cornerLamp(1, 0), cornerLamp(2, 1)]).clashing.size, 0);
      assert.equal(lightUpStatus(pair, [cornerLamp(1, 1), cornerLamp(2, 0)]).clashing.size, 2);
      assert.equal(lightUpStatus(pair, [cornerLamp(1, 1), cornerLamp(2, 1)]).clashing.size, 0, "light on a hood is no clash");
    });
    check("read as ordinary squares, the brackets leave no answer or several", () => {
      for (const level of ["easy", "normal"] as const)
        for (const puzzle of banks[level].slice(0, 25)) {
          const { brackets: _b, ...plain } = P(puzzle);
          assert.notEqual(countLightUpSolutions(plain, 2), 1);
        }
    });
    check("a bracket's lamp needs its facing, and no other square takes one", () => {
      const p = P(banks.easy[0]);
      assert.equal(lightUpValid(p, p.solution!.map(lampCell)), false);
    });
  },
};
