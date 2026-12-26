import assert from "node:assert/strict";

import { bridgePairs, bridgesSolved, decodeBridges, encodeBridges, reefPlanks, reefsOver, reefTable } from "../../src/lib/duel/bridges";
import { countBridgesSolutions } from "../../src/lib/duel/bridges.server";
import { openingBridges } from "../../src/lib/duel/logicDec22/bridges.server";
import { REEF_LEVELS } from "../../src/lib/duel/logicDec22/bridgesRules";
import { personSeconds, solveLikePerson } from "../../src/lib/duel/logicHuman.server";
import type { BridgesPuzzleData } from "../../src/lib/duel/types";
import { fullByMs, paced, type Dec22Spec } from "./kit";

const P = (p: unknown) => p as BridgesPuzzleData;
const pairsOf = (p: BridgesPuzzleData) => bridgePairs(p.islands, p.size);
/** The drafts of building the answer a plank at a time; every one keeps inside every reef's total, as the phone demands. */
function builds(p: BridgesPuzzleData): string[] {
  const now = p.solution!.map(() => 0);
  const table = reefTable(pairsOf(p), p.islands, p.size, p.reefs ?? []);
  return p.solution!.flatMap((want, i) =>
    Array.from({ length: want }, (_, k) => {
      assert.deepEqual(reefsOver(table, p.reefs ?? [], now, i, k + 1), [], "no plank of the answer is refused");
      now[i] = k + 1;
      return encodeBridges(now);
    }));
}

export const spec: Dec22Spec = {
  type: "bridges",
  stamp: { bridgesRev: 2, notesRev: 1 },
  secret: ["solution"],
  prove(puzzle, level) {
    const p = P(puzzle);
    const set = REEF_LEVELS[level];
    const pairs = pairsOf(p);
    const reefs = p.reefs ?? [];
    assert.equal(p.size, set.size);
    assert.ok(p.islands.length >= set.islands[0] && p.islands.length <= set.islands[1]);
    const full = reefs.filter((r) => r.from === 0 && r.to === p.size - 1);
    assert.equal(full.length, set.full);
    assert.equal(reefs.length - full.length, set.partial);
    const table = reefTable(pairs, p.islands, p.size, reefs);
    if (level === "hard") {
      assert.equal(full[0]!.across, full[1]!.across, "two parallel reefs");
      assert.notEqual(full[0]!.line, full[1]!.line);
      assert.ok(table[0]!.some((i) => table[1]!.includes(i)), "a bridge that can cross both");
    }
    assert.ok(bridgesSolved(p, encodeBridges(p.solution!)));
    assert.deepEqual(reefPlanks(table, p.solution!), reefs.map((r) => r.need));
    assert.equal(countBridgesSolutions(p.size, p.islands, 2, reefs), 1, "one answer");
    if (reefs.length) assert.equal(countBridgesSolutions(p.size, p.islands, 2), 2, "more than one without the reefs");
    assert.ok(openingBridges(p.size, p.islands) >= set.openings, "opening bridges the numbers give");
    const person = solveLikePerson(p);
    assert.ok(person.solved && personSeconds(p, person) <= set.fullByS, "a person finishes inside the full-speed time");
  },
  perfect: (p) => paced(builds(P(p)), fullByMs(p)),
  cases(puzzle) {
    const p = P(puzzle);
    const sol = p.solution!;
    const end = fullByMs(p);
    const all = builds(p);
    const fin = all[all.length - 1]!;
    const none = sol.map(() => 0);
    const put = (i: number, k: number, on: readonly number[] = none) => encodeBridges(on.map((v, j) => (j === i ? k : v)));
    const empty = sol.flatMap((v, i) => (v === 0 ? [i] : []));
    const single = sol.indexOf(1);
    const double = sol.indexOf(2);
    const e = empty[0]!;
    const total = sol.reduce((a, b) => a + b, 0);
    return [
      ...(single < 0 ? [] : [
        { name: "a second plank on a single costs 5, and taking it off gives nothing back", steps: paced([put(single, 1), put(single, 2), put(single, 0), ...all], end), score: 195, finished: true },
        { name: "rebuilding the same wrong plank is charged once", steps: paced([put(single, 1), put(single, 2), put(single, 0), put(single, 1), put(single, 2), put(single, 0), ...all], end), score: 195, finished: true },
      ]),
      { name: "a wrong bridge taken back by Undo costs 5", steps: paced([put(e, 1), encodeBridges(none), ...all], end), score: 195, finished: true },
      { name: "a wrong double is two wrong planks", steps: paced([put(e, 1), put(e, 2), put(e, 0), ...all], end), score: 190, finished: true },
      { name: "wrong planks cost no more than the clean build", steps: paced([...empty.slice(0, 5).flatMap((i) => [put(i, 1), put(i, 2), put(i, 0)]), ...all], end), score: Math.max(180, 200 - 10 * Math.min(5, empty.length)), finished: true },
      { name: "a finish at the buzzer keeps the clean build only", steps: [{ answer: fin, atMs: p.timeLimitMs! }], score: 170, finished: true },
      { name: "unfinished: right bridges less wrong ones", steps: [{ answer: put(e, 1, sol.map((v, i) => (i === double ? v : 0))), atMs: p.timeLimitMs! }], buzzer: true, score: Math.round((120 * (2 - 1)) / total), finished: false },
    ];
  },
  extra(banks, check) {
    // Islands at the top and bottom of three columns (rows 0 and 4 of a 5 × 5).
    const islands = [0, 2, 4, 20, 22, 24].map((cell) => ({ cell, n: 1 }));
    const pairs = bridgePairs(islands, 5);
    const down = (c: number) => pairs.findIndex((x) => !x.horizontal && islands[x.a]!.cell === c);
    const reef = { across: true, line: 1, from: 0, to: 4, need: 2 };
    check("a long bridge spends planks on both parallel reefs; a double spends two on each", () => {
      const table = reefTable(pairs, islands, 5, [reef, { ...reef, line: 2 }]);
      const counts = pairs.map((_, i) => (i === down(0) ? 2 : 0));
      assert.deepEqual(reefPlanks(table, counts), [2, 2]);
    });
    check("a partial reef counts its end lanes and nothing past them", () => {
      const table = reefTable(pairs, islands, 5, [{ ...reef, from: 2, to: 4 }, { ...reef, from: 0, to: 1 }]);
      assert.deepEqual(table, [[down(2), down(4)].sort((a, b) => a - b), [down(0)]]);
    });
    check("a plank past a reef's total is refused; one inside it, or one taken away, is not", () => {
      const table = reefTable(pairs, islands, 5, [reef]);
      const full = pairs.map((_, i) => (i === down(0) ? 2 : 0));
      assert.deepEqual(reefsOver(table, [reef], full, down(2), 1), [0]);
      assert.deepEqual(reefsOver(table, [reef], full, down(0), 0), []);
      assert.deepEqual(reefsOver(table, [reef], pairs.map(() => 0), down(2), 1), []);
      assert.deepEqual(reefsOver(table, [reef], full, pairs.findIndex((x) => x.horizontal), 1), [], "a bridge that misses the reef");
    });
    check("a refused plank is no draft, so it costs nothing", () => assert.ok(banks.normal.length > 0 && decodeBridges("", 3).every((n) => n === 0)));
    check("the numbers and network alone don't finish a board with a reef total wrong", () => {
      const p = P(banks.normal[0]);
      const off = { ...p, reefs: p.reefs!.map((r) => ({ ...r, need: r.need + 1 })) };
      assert.equal(bridgesSolved(off, encodeBridges(p.solution!)), false);
    });
  },
};
