import assert from "node:assert/strict";

import { LOGIC_DEC22_LEVELS, type LogicDec22Level } from "../../src/lib/duel/logicDec22/live";
import { SAFE_SLIP_LEVELS, clueFact, codesLeft, countCodes, encodeSlipLog, replaySlips, slipFact, type SafeMove } from "../../src/lib/duel/logicDec22/safeRules";
import { allowedCodes, proveSafeCard, safePersonSeconds } from "../../src/lib/duel/logicDec22/safeSlips.server";
import { checkPuzzleMoves } from "../../src/lib/duel/moves.server";
import type { SafePuzzleData } from "../../src/lib/duel/types";
import { fullByMs, paced, type Dec22Spec } from "./kit";

const P = (p: unknown) => p as SafePuzzleData;
const levelOf = (p: SafePuzzleData) => LOGIC_DEC22_LEVELS.find((l) => SAFE_SLIP_LEVELS[l].slips === p.slips!.length)!;
const proofs = new Map<string, NonNullable<ReturnType<typeof proveSafeCard>>>();
/** The same for every turn of a card (its dials only change number), so a card is proved once whichever way it is dealt. */
function cardKey(p: SafePuzzleData): string {
  const n = p.dialCount!;
  return Array.from({ length: n }, (_, turn) => {
    const to = (d: number) => (d + turn) % n;
    const pair = (x: { a?: number; b?: number }) => [to(x.a!), to(x.b!)];
    return JSON.stringify([p.clues.map((c) => [c.kind, c.value, ...(c.kind === "sum2" ? pair(c).sort() : pair(c))]), p.slips!.map((s) => [s.kind, s.needs, ...pair(s).sort()])]);
  }).sort()[0]!;
}
function proofOf(p: SafePuzzleData, level: LogicDec22Level) {
  const key = cardKey(p);
  const known = proofs.get(key) ?? proveSafeCard(level, { clues: p.clues, slips: p.slips! })!;
  proofs.set(key, known);
  return known;
}
/** A set of slips in an order the link allows. */
const inOrder = (p: SafePuzzleData, set: readonly number[]) => {
  const free = set.filter((i) => p.slips![i]!.needs === undefined);
  return [...free, ...set.filter((i) => !free.includes(i))];
};
/** The log after each move, the dials turning to the code at the last. */
function logs(p: SafePuzzleData, moves: readonly SafeMove[]): string[] {
  const zeros = p.combination!.map(() => 0);
  return moves.map((m, i) => encodeSlipLog(moves.slice(0, i + 1), "code" in m ? m.code : zeros));
}

export const spec: Dec22Spec = {
  type: "safe",
  stamp: { safeRev: 1, depthRev: 3 },
  secret: ["combination", "slipValues"],
  prove(puzzle, level) {
    const p = P(puzzle);
    const set = SAFE_SLIP_LEVELS[level];
    assert.deepEqual([p.dialCount, p.dialMax, p.slips!.length, p.keys, p.timeLimitMs, p.fullByS], [set.dials, set.max, set.slips, set.keys, set.timeLimitMs, set.fullByS]);
    assert.ok(p.clues.length >= 1 && p.clues.every((c) => clueFact(c).holds(p.combination!)), "a clue shows from the start, and the code keeps them all");
    assert.equal(codesLeft(p, p.slips!.map((_, i) => i), p.slipValues!), 1, "every clue together leaves one code");
    const proof = proofOf(p, level);
    assert.ok(proof.sets.length >= set.sets[0] && proof.sets.length <= set.sets[1], "choices of the free keys that always settle the code");
    assert.equal(proof.fewer.length, 0, "no smaller choice always does");
    const links = p.slips!.filter((s) => s.needs !== undefined).length;
    assert.equal(links, set.link ? 1 : 0);
    if (set.link) assert.ok(proof.ruledOut.length > 0 && proof.sets.some((s) => s.some((i) => p.slips![i]!.needs !== undefined)), "the link matters");
    assert.ok(safePersonSeconds(set, p.combination!) <= set.fullByS, "a person can do it inside the full-speed time");
  },
  perfect(puzzle) {
    const p = P(puzzle);
    const set = inOrder(p, proofOf(p, levelOf(p)).sets[0]!);
    return paced(logs(p, [...set.map((open) => ({ open })), { code: p.combination! }]), fullByMs(p));
  },
  cases(puzzle) {
    const p = P(puzzle);
    const end = fullByMs(p);
    const code = p.combination!;
    const best = inOrder(p, proofOf(p, levelOf(p)).sets[0]!);
    const keys = best.map((open) => ({ open }));
    const every = [...best, ...inOrder(p, p.slips!.map((_, i) => i)).filter((i) => !best.includes(i))].map((open) => ({ open }));
    const wrong = code.map((d, i) => (i ? d : (d + 1) % (p.dialMax! + 1)));
    const early = codesLeft(p, [], p.slipValues!, 2) > 1;
    const spare = every.length - best.length;
    const atEnd = p.timeLimitMs!;
    const stopped = (moves: SafeMove[], dials: number[]) => [{ answer: encodeSlipLog(moves, dials), atMs: atEnd }];
    return [
      { name: "a wrong try costs 5", steps: paced(logs(p, [...keys, { code: wrong }, { code }]), end), score: 195, finished: true },
      { name: "an extra clue costs 5", steps: paced(logs(p, [...keys, every[best.length]!, { code }]), end), score: 195, finished: true },
      { name: "opening every clue still finishes, less 5 for each extra", steps: paced(logs(p, [...every, { code }]), end), score: 180 + Math.max(0, 20 - 5 * spare), finished: true },
      { name: "five wrong tries empty the bonus and no more", steps: paced(logs(p, [...keys, ...Array.from({ length: 5 }, () => ({ code: wrong })), { code }]), end), score: 180, finished: true },
      { name: "a finish at the buzzer keeps the clean crack only", steps: [{ answer: logs(p, [...keys, { code }]).at(-1)!, atMs: atEnd }], score: 170, finished: true },
      ...(early ? [{ name: "the right code before the clues leave one code opens nothing", steps: stopped([{ code }], code), score: 0, finished: false }] : []),
      { name: "unfinished: every bit of doubt removed, no dial right", steps: stopped(keys, code.map((d) => (d + 1) % (p.dialMax! + 1))), buzzer: true, score: 100, finished: false },
      { name: "unfinished: the dials standing right count once one code is left", steps: stopped(keys, code), buzzer: true, score: 130, finished: false },
      { name: "unfinished: one clue open counts what it removed, never the dials", steps: stopped([keys[0]!], code), buzzer: true, score: (n) => n >= 0 && n < 100, finished: false },
    ];
  },
  /** The live reply says only what the opened slips say. */
  async live(puzzle) {
    const p = P(puzzle);
    const locked = (i: number) => p.slips![i]!.needs !== undefined;
    for (const i of [0, p.slips!.length - 1]) {
      const view = await checkPuzzleMoves(puzzle, String.fromCharCode(97 + i), null);
      assert.deepEqual(view, { type: "safe", values: p.slipValues!.map((v, k) => (k === i && !locked(k) ? v : null)) });
    }
    assert.deepEqual(await checkPuzzleMoves(puzzle, "", null), { type: "safe", values: p.slipValues!.map(() => null) });
  },
  extra(banks, check) {
    check("the count of codes agrees with trying every one", () => {
      for (const x of [...banks.easy.slice(0, 8), ...banks.normal.slice(0, 8)]) {
        const p = P(x);
        const set = SAFE_SLIP_LEVELS[levelOf(p)];
        const facts = [...p.clues.map(clueFact), slipFact(p.slips![0]!, p.slipValues![0]!)];
        assert.equal(countCodes(set.dials, set.max, facts), allowedCodes(set, facts).length);
      }
    });
    check("a locked slip can't be opened first, and a slip opens once", () => {
      for (const x of banks.expert.slice(0, 20)) {
        const p = P(x);
        const j = p.slips!.findIndex((s) => s.needs !== undefined);
        const need = p.slips![j]!.needs!;
        const letter = (i: number) => String.fromCharCode(97 + i);
        assert.deepEqual(replaySlips(p, letter(j)).opened, []);
        assert.deepEqual(replaySlips(p, letter(need) + letter(j) + letter(j)).opened, [need, j]);
      }
    });
  },
};
