import assert from "node:assert/strict";

import { isL } from "../../src/lib/duel/logicDec22/trail.server";
import { TRAIL_LEVELS } from "../../src/lib/duel/logicDec22/trailRules";
import { countPaths } from "../../src/lib/duel/logicDec22/trailCount.server";
import { pinPrePuzzlesB } from "../../src/lib/duel/puzzlesB";
import { personSeconds, solveLikePerson } from "../../src/lib/duel/logicHuman.server";
import { trComplete, trCountSolutions, trCrossingsUsed, trDragPath, trEncode, trRules, trSide, trSlots, trTapPath, trUndoPlayer } from "../../src/lib/duel/trail";
import type { TrailPuzzleData } from "../../src/lib/duel/types";
import { fullByMs, paced, type Dec22Spec } from "./kit";

pinPrePuzzlesB(true); // these boards are trailRev 1's; the smaller grids (2) are trail-excursion-check's

const P = (p: unknown) => p as TrailPuzzleData;
const enc = trEncode;
/** The drafts of tapping the path in, one of the player's squares at a time, as the stage does. */
function taps(p: TrailPuzzleData, from: readonly number[] = [p.solution![0]!]): string[] {
  const out: string[] = [];
  let path = [...from];
  const start = trDragPath(p.givens, path).length;
  for (let i = start; i < p.solution!.length; i++) {
    const next = trTapPath(p.givens, path, p.solution![i]!);
    if (!next) continue; // a fixed number the last tap already joined
    path = next;
    out.push(enc(path));
  }
  return out;
}

export const spec: Dec22Spec = {
  type: "trail",
  stamp: { trailRev: 1, depthRev: 3 },
  secret: ["solution"],
  prove(puzzle, level) {
    const p = P(puzzle);
    const set = TRAIL_LEVELS[level];
    const side = trSide(p.givens.length);
    const rules = trRules(p)!;
    assert.equal(side, set.size);
    assert.equal(p.givens.filter((g) => g !== null).length, set.givens);
    assert.equal(rules.crossings.length, set.regions);
    assert.deepEqual([...new Set(rules.regions)].sort(), [...Array(set.regions).keys()]);
    assert.equal(rules.crossings.filter((n) => n < 0).length, set.hidden);
    if (level === "normal") assert.ok(rules.crossings.includes(1), "a region with a single crossing");
    if (level === "expert") assert.ok([0, 1, 2, 3].some((r) => isL(rules.regions.flatMap((x, c) => (x === r ? [c] : [])), side)), "an L-shaped region");
    assert.ok(trComplete(p.givens, p.solution!, side, rules));
    // Two solvers: the shared one and the bank's own.
    assert.equal(trCountSolutions(p.givens, 2, side, undefined, undefined, rules), 1, "one path with the counts shown");
    assert.equal(countPaths(p.givens, side, rules, 2, 5_000_000).found, 1);
    assert.equal(countPaths(p.givens, side, null, 2, 5_000_000).found, 2, "more than one path without the counts");
    const person = solveLikePerson(p);
    assert.ok(person.solved && personSeconds(p, person) <= set.fullByS, "a person finishes inside the full-speed time");
  },
  perfect: (p) => paced(taps(P(p)), fullByMs(p)),
  cases(puzzle) {
    const p = P(puzzle);
    const end = fullByMs(p);
    const all = taps(p);
    const fin = all[all.length - 1]!;
    const pathOf = (s: string) => s.split(".").map(Number);
    /** The path after k taps, then n of the player's squares undone one by one. */
    const undone = (k: number, n: number) => {
      const out: string[] = [];
      let path = pathOf(all[k - 1]!);
      for (let i = 0; i < n; i++) out.push(enc((path = trUndoPlayer(p.givens, path))));
      return out;
    };
    const mid = 8;
    const toPlace = p.givens.filter((g) => g === null).length;
    const start = enc([p.solution![0]!]);
    return [
      { name: "one square taken back costs 2", steps: paced([...all.slice(0, mid), ...undone(mid, 1), ...all.slice(mid - 1)], end), score: 198, finished: true },
      { name: "three squares taken back in one drag cost 6", steps: paced([...all.slice(0, mid), undone(mid, 3)[2]!, ...all.slice(mid - 3)], end), score: 194, finished: true },
      { name: "the same three undone one by one cost the same", steps: paced([...all.slice(0, mid), ...undone(mid, 3), ...all.slice(mid - 3)], end), score: 194, finished: true },
      { name: "Reset charges every square it clears, and keeps what was charged before", steps: paced([...all.slice(0, mid), ...undone(mid, 1), start, ...all], end), score: 200 - 2 * mid, finished: true },
      { name: "ten taken back use up only the clean path", steps: paced([...all.slice(0, 14), start, ...all], end), score: 180, finished: true },
      { name: "a finish at the buzzer keeps the clean path only", steps: [{ answer: fin, atMs: p.timeLimitMs! }], score: 170, finished: true },
      { name: "unfinished: the share of squares right", steps: [{ answer: all[mid - 1]!, atMs: p.timeLimitMs! }], buzzer: true, score: Math.round((120 * mid) / toPlace), finished: false },
      { name: "nothing drawn scores 0", steps: [{ answer: start, atMs: p.timeLimitMs! }], buzzer: true, score: 0, finished: false },
    ];
  },
  extra(banks, check) {
    check("a crossing counts once for each side, diagonals too, and a step inside a region uses none", () => {
      const rules = { regions: [0, 0, 1, 0, 1, 1, 1, 1, 1], crossings: [1, 1] };
      assert.deepEqual(trCrossingsUsed(rules, [0, 1]), [0, 0]);
      assert.deepEqual(trCrossingsUsed(rules, [1, 2]), [1, 1]);
      assert.deepEqual(trCrossingsUsed(rules, [0, 4]), [1, 1], "a diagonal step");
      assert.deepEqual(trCrossingsUsed(rules, [0, 4, 3]), [2, 2], "and back");
      assert.deepEqual(trCrossingsUsed(rules, [0, -1, 4]), [0, 0], "a gap joins nothing");
    });
    check("another path through every number is no finish when a count is wrong", () => {
      let tried = 0;
      for (const puzzle of banks.normal.slice(0, 12)) {
        const p = P(puzzle);
        trCountSolutions(p.givens, 2, trSide(p.givens.length), (path) => {
          if (path.join() === p.solution!.join()) return;
          tried++;
          assert.equal(trComplete(p.givens, trSlots(p.givens, path), undefined, trRules(p)), false);
        });
      }
      assert.ok(tried > 5, `${tried} other paths`);
    });
    check("a drag and taps leave the same path", () => {
      const p = P(banks.normal[0]);
      const tapped = taps(p);
      assert.deepEqual(trDragPath(p.givens, p.solution!), trDragPath(p.givens, tapped[tapped.length - 1]!.split(".").map(Number)));
    });
  },
};
