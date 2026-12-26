import assert from "node:assert/strict";

import { shikakuOptions, shikakuPuzzle, shikakuWaves } from "../../src/lib/duel/logicDec22/shikaku.server";
import { LOGIC_DEC22_LEVELS } from "../../src/lib/duel/logicDec22/live";
import { SHIKAKU_LEVELS } from "../../src/lib/duel/logicDec22/shikakuRules";
import { personSeconds, solveLikePerson } from "../../src/lib/duel/logicHuman.server";
import { countShikakuSolutions, decodeShikaku, encodeShikaku, rectArea, rectHas, shikakuSolved, type ShikakuRect } from "../../src/lib/duel/shikaku";
import type { ShikakuPuzzleData } from "../../src/lib/duel/types";
import { fullByMs, paced, type Dec22Spec } from "./kit";

const P = (p: unknown) => p as ShikakuPuzzleData;
const same = (a: ShikakuRect, b: ShikakuRect) => a.r0 === b.r0 && a.c0 === b.c0 && a.r1 === b.r1 && a.c1 === b.c1;
const lays = (rects: readonly ShikakuRect[]) => rects.map((_, i) => encodeShikaku(rects.slice(0, i + 1)));
const within = (n: number, [lo, hi]: readonly [number, number]) => n >= lo && n <= hi;
const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/** The board and its three mirrors, as a deal may show them. */
function mirrors(p: ShikakuPuzzleData): ShikakuPuzzleData[] {
  const level = LOGIC_DEC22_LEVELS.find((l) => SHIKAKU_LEVELS[l].height === p.height)!;
  const b = p.solution!.map((r) => [r.r0, r.c0, r.r1, r.c1, p.clues.find((k) => rectHas(r, k.cell, 10))!.cell] as [number, number, number, number, number]);
  return [0, 1, 2, 3].map((k) => shikakuPuzzle(level, { b }, (k & 1) > 0, (k & 2) > 0));
}

export const spec: Dec22Spec = {
  type: "shikaku",
  stamp: { shikakuRev: 1, depthRev: 3 },
  secret: ["solution"],
  prove(puzzle, level) {
    const p = P(puzzle);
    const set = SHIKAKU_LEVELS[level];
    assert.equal(p.size, 10);
    assert.equal(p.height, set.height);
    assert.ok(within(p.clues.length, set.rects));
    assert.deepEqual(decodeShikaku(encodeShikaku(p.solution!), 10, set.height), p.solution, "every corner survives the answer's text");
    assert.ok(shikakuSolved(p.solution!, p.clues, 10, set.height));
    assert.equal(countShikakuSolutions(p.clues, 2, 10, set.height), 1, "one answer");
    const fits = shikakuOptions(p).map((list) => list.length);
    assert.ok(within(fits.filter((n) => n === 1).length, set.openings), "starting moves");
    assert.ok(within(mean(fits), set.options), "choices");
    assert.ok(within(shikakuWaves(p)!, set.waves), "depth");
    const person = solveLikePerson(p);
    assert.ok(person.solved, "deduction reaches the answer");
    // The solver's trial count depends on the corner it reads from, so the band is the board's in one of its four mirrors.
    assert.ok(mirrors(p).some((m) => within(solveLikePerson(m).eliminations, set.person)), "trials");
    assert.ok(personSeconds(p, person) <= set.fullByS, "a person finishes inside the full-speed time");
  },
  perfect: (p) => paced(lays(P(p).solution!), fullByMs(p)),
  cases(puzzle) {
    const p = P(puzzle);
    const sol = p.solution!;
    const end = fullByMs(p);
    const all = lays(sol);
    // Rectangles that fit their number but not the answer.
    const wrong = shikakuOptions(p).flat().filter((r) => !sol.some((s) => same(r, s)));
    const one = (r: ShikakuRect) => encodeShikaku([r]);
    const w = wrong[0]!;
    const cells = 10 * p.height!;
    return [
      { name: "a wrong rectangle taken off costs 5", steps: paced([one(w), "", ...all], end), score: 195, finished: true },
      { name: "the same wrong rectangle again costs nothing more", steps: paced([one(w), "", one(w), "", ...all], end), score: 195, finished: true },
      { name: "two different ones cost 10", steps: paced([one(w), "", one(wrong[1]!), "", ...all], end), score: 190, finished: true },
      { name: "wrong rectangles cost no more than the bonus", steps: paced([...wrong.slice(0, 6).flatMap((r) => [one(r), ""]), ...all], end), score: 180, finished: true },
      { name: "a finish at the buzzer keeps the clean cuts only", steps: [{ answer: all[all.length - 1]!, atMs: p.timeLimitMs! }], score: 170, finished: true },
      { name: "unfinished: the share covered by right rectangles, as today", steps: [{ answer: encodeShikaku(sol.slice(0, -1)), atMs: p.timeLimitMs! }], buzzer: true, score: (n) => n <= 130 && Math.abs(n - (120 * (cells - rectArea(sol[sol.length - 1]!))) / cells) <= 1, finished: false },
      { name: "unfinished: a wrong rectangle's squares count against it", steps: [{ answer: one(w), atMs: p.timeLimitMs! }], buzzer: true, score: 0, finished: false },
    ];
  },
  extra(banks, check) {
    check("each level needs deeper deduction than the one below", () => {
      const depth = (["easy", "normal", "hard", "expert"] as const).map((l) => banks[l].map((p) => [shikakuWaves(P(p))!, solveLikePerson(p).eliminations]));
      const waves = depth.map((d) => mean(d.map((x) => x[0]!)));
      const trials = depth.map((d) => mean(d.map((x) => x[1]!)));
      for (let i = 1; i < 4; i++) assert.ok(waves[i]! > waves[i - 1]!, `waves ${waves.map((n) => n.toFixed(1)).join(" ")}`);
      assert.ok(trials[2]! > trials[1]! && trials[3]! > trials[2]!, `trials ${trials.map((n) => n.toFixed(1)).join(" ")}`);
    });
    check("a mirrored board is the same puzzle", () => {
      for (const p of mirrors(P(banks.easy[0]))) {
        assert.ok(shikakuSolved(p.solution!, p.clues, 10, p.height));
        assert.equal(countShikakuSolutions(p.clues, 2, 10, p.height), 1);
      }
    });
  },
};
