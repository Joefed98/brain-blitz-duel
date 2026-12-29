/** Exact exactParRev 2 (src/lib/duel/exactParRounds.ts, exactRounds.server.ts). */
import { EXACT_BANK_WAYS, EXACT_ROUNDS_LEVELS } from "../../src/lib/duel/exactParRounds";
import { exactMadeFactor, exactTargetFacts } from "../../src/lib/duel/exactRounds.server";
import { exactFewestSteps } from "../../src/lib/duel/numberRedesign";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { LARGE_TILES, applyOperation, encodeSteps, replayTargetSteps } from "../../src/lib/duel/target";
import { personSolveTarget } from "../../src/lib/duel/targetLevels.server";
import { joinTargetRounds, targetRoundsOf } from "../../src/lib/duel/targetRounds";
import type { PuzzleData, TargetNumberPuzzleData, TargetStep } from "../../src/lib/duel/types";
import { deal, eq, FULL, gradePlay, LEVELS, ok, partsAdd, type Draft } from "./lib";

type P = TargetNumberPuzzleData & { speedFullByS: number };

export function targetSection(): void {
  for (const level of LEVELS) {
    const seeds = FULL ? 400 : level === "hard" ? 40 : 60;
    const spec = EXACT_ROUNDS_LEVELS[level];
    let reach = 0;
    const steps: number[] = [];
    for (let n = 0; n < seeds; n++) {
      const p = deal<P>("target", level, n);
      const q = p as unknown as PuzzleData;
      const rounds = targetRoundsOf(p);
      const routes = p.solutions ?? [p.solution];
      const pars = p.pars ?? [p.par!];
      const at = `Exact ${level} ${n}`;
      eq([p.exactParRev, rounds.length, puzzleTimeLimitMs(q)], [2, spec.targets.length, spec.clockS * 1000], `${at}: stamp, targets, clock`);
      rounds.forEach((r, i) => {
        const rule = spec.targets[i]!;
        const facts = exactTargetFacts(r.tiles, r.target)!;
        const need = rule === "bank" ? { tiles: [6, 6], ways: EXACT_BANK_WAYS, factor: false, large: [0, 0] } : rule;
        ok(pars[i] === exactFewestSteps(r.tiles, r.target) && routes[i]!.length === pars[i] && replayTargetSteps(r.tiles, r.target, routes[i]!).distance === 0, `${at}/${i}: the par is the fewest steps and the stored sum makes the target in it`);
        ok(pars[i]! + 1 >= need.tiles[0]! && pars[i]! + 1 <= need.tiles[1]! && facts.ways >= need.ways && (!need.factor || exactMadeFactor(routes[i]!)), `${at}/${i}: obeys its rule (${pars[i]! + 1} numbers, ${facts.ways} ways)`);
        const large = r.tiles.filter((t) => LARGE_TILES.includes(t)).length;
        ok(r.tiles.length === 6 && large >= need.large[0]! && large <= need.large[1]!, `${at}/${i}: six numbers, ${large} large`);
        ok(personSolveTarget(r.tiles, r.target), `${at}/${i}: the person-like solver reaches it`);
      });
      const total = pars.reduce((a, b) => a + b, 0);
      steps.push(total);
      // Every step of every shortest sum in turn, evenly paced to end at the full-speed time.
      const play = (sums: readonly TargetStep[][], endMs = p.speedFullByS * 1000): Draft[] => {
        const count = sums.reduce((a, s) => a + s.length, 0);
        const drafts: Draft[] = [];
        let k = 0;
        sums.forEach((sum, i) => sum.forEach((_, j) => drafts.push({ answer: joinTargetRounds(rounds.map((_r, x) => (x < i ? encodeSteps(sums[x]!) : x === i ? encodeSteps(sum.slice(0, j + 1)) : ""))), atMs: Math.round((++k * endMs) / count) })));
        return drafts;
      };
      if (gradePlay(q, play(routes)).score === 200) reach++;
      if (n >= 12) continue;
      ok((p.speedFullByS * 1000) / total >= 5000, `${at}: ${Math.round((p.speedFullByS * 1000) / total)} ms a step is a human pace`);
      // One wasted step first (it must leave the route's numbers alone): 20 falls by 20 ÷ the summed par.
      const spare = spareStep(rounds[0]!.tiles, routes[0]!, rounds[0]!.target);
      if (spare) {
        const extra = gradePlay(q, play([[spare, ...routes[0]!], ...routes.slice(1)]));
        ok(extra.isCorrect && partsAdd(extra) && extra.score === Math.min(199, Math.round(180 + 20 * (1 - 1 / total))), `${at}: one step over the summed par (${extra.score})`);
      }
      // At the buzzer: every target but the last banked, and nothing for an untouched round.
      const cap = 130;
      const firstOnly = gradePlay(q, play(routes).slice(0, total - pars[pars.length - 1]!), false);
      if (rounds.length > 1) ok(!firstOnly.isCorrect && firstOnly.score >= Math.floor((cap * (rounds.length - 1)) / rounds.length) && firstOnly.score <= cap, `${at}: completed targets are banked (${firstOnly.score})`);
      eq(gradePlay(q, [{ answer: "", atMs: 0 }], false).score, 0, `${at}: an untouched round`);
      const nearly = gradePlay(q, play(routes).slice(0, total - 1), false);
      ok(!nearly.isCorrect && nearly.score > firstOnly.score - 1 && nearly.score <= cap, `${at}: a sum one step short earns construction credit, at most ${cap} (${nearly.score})`);
      // A made-up step (a number not on the rack) never counts.
      const cheat = gradePlay(q, [{ answer: joinTargetRounds(rounds.map((r) => encodeSteps([{ a: r.target - 1 || 2, b: 1, operator: "+", result: r.target }]))), atMs: 5000 }]);
      ok(!cheat.isCorrect || rounds.every((r) => r.tiles.includes(r.target - 1)), `${at}: a number that isn't on the rack can't be used`);
    }
    ok(reach === seeds, `Exact ${level}: 200 at a human pace on every deal (${reach} of ${seeds})`);
    console.log(`  target ${level}: 200 on ${reach}/${seeds}, ${Math.min(...steps)}–${Math.max(...steps)} steps`);
  }
  // Alternative shortest sums pay the same; repeated numbers are two numbers; whole numbers only.
  const base = deal<P>("target", "normal", 0);
  const made = { ...base, tiles: [25, 3, 3, 5, 5, 75], target: 80, par: 1, solution: [{ a: 75, b: 5, operator: "+", result: 80 }] } as unknown as PuzzleData;
  const one = (s: TargetStep[]) => gradePlay(made, [{ answer: encodeSteps(s), atMs: 10_000 }]);
  eq(one([{ a: 5, b: 75, operator: "+", result: 80 }]).score, 200, "Exact: either order of a shortest sum scores the same");
  eq(one([{ a: 3, b: 5, operator: "+", result: 8 }, { a: 3, b: 5, operator: "+", result: 8 }, { a: 75, b: 5, operator: "+", result: 80 }]).isCorrect, false, "Exact: two 5s are two numbers, not three");
  eq([applyOperation(5, 0, "÷"), applyOperation(5, 3, "÷"), applyOperation(3, 5, "-"), applyOperation(5, 5, "-")], [null, null, null, null], "Exact: no division by zero, no fraction, nothing at or below 0");
}

/** A legal step on two numbers the route never uses, or null. */
function spareStep(tiles: readonly number[], route: readonly TargetStep[], target: number): TargetStep | null {
  const left = [...tiles];
  const made: number[] = [];
  for (const s of route) {
    for (const v of [s.a, s.b]) {
      const m = made.indexOf(v);
      if (m >= 0) made.splice(m, 1);
      else left.splice(left.indexOf(v), 1);
    }
    made.push(s.result);
  }
  const [a, b] = left;
  return a !== undefined && b !== undefined && a + b !== target ? { a, b, operator: "+", result: a + b } : null;
}
