/** Kakuro kakuroRev 4 (src/lib/duel/kakuroSupply.ts, kakuroSupply.server.ts). */
import { encodeKakuro, kakuroRunBroken, kakuroRuns, kakuroSolvedGrid } from "../../src/lib/duel/kakuro";
import { kakuroPersonSolve, kakuroSolutions } from "../../src/lib/duel/kakuro.server";
import { KAKURO_SUPPLY_LEVELS, kakuroCanEnter, kakuroCopiesLeft, kakuroSetUnsupplied } from "../../src/lib/duel/kakuroSupply";
import { kakuroForcedShare } from "../../src/lib/duel/kakuroSupply.server";
import { kakuroSets } from "../../src/lib/duel/numberRedesign";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { KakuroPuzzleData, PuzzleData } from "../../src/lib/duel/types";
import { deal, eq, FULL, gradePlay, LEVELS, ok, partsAdd, type Draft } from "./lib";

export function kakuroSection(): void {
  const forced: Record<string, number> = {};
  for (const level of LEVELS) {
    const seeds = FULL ? 200 : 24;
    const spec = KAKURO_SUPPLY_LEVELS[level];
    let reach = 0;
    let share = 0;
    for (let n = 0; n < seeds; n++) {
      const p = deal<KakuroPuzzleData>("kakuro", level, n);
      const q = p as unknown as PuzzleData;
      const at = `Kakuro ${level} ${n}`;
      const sol = p.solution!;
      const supply = p.supply!;
      eq([p.kakuroRev, p.size, p.rows ?? p.size, puzzleTimeLimitMs(q)], [4, spec.size, spec.rows, 120_000], `${at}: stamp, grid, clock`);
      const copies = supply.map((s) => s.copies).sort();
      ok(copies.length === spec.supply.length && copies.every((c, i) => c >= [...spec.supply].sort((a, b) => a[0] - b[0])[i]![0] && c <= [...spec.supply].sort((a, b) => a[0] - b[0])[i]![1]), `${at}: the level's restricted digits (${copies.join(", ")})`);
      // One answer with the supply, two or more without it (every answer listed).
      const all = kakuroSolutions(p, spec.most) ?? [];
      const fits = all.filter((v) => supply.every((s) => p.white.filter((c) => v[c] === s.digit).length === s.copies));
      ok(all.length >= 2 && fits.length === 1 && p.white.every((c) => fits[0]![c] === sol[c]), `${at}: ${all.length} answers from the clues, ${fits.length} with the supply`);
      ok(kakuroPersonSolve(p).solved && !kakuroPersonSolve({ size: p.size, white: p.white, clues: p.clues }).solved, `${at}: reasoned out from the supply, not without it`);
      const { pub } = splitPuzzle(q) as unknown as { pub: KakuroPuzzleData };
      ok(pub.solution === undefined && pub.supply?.length === supply.length, `${at}: the phone gets the supply, never the answer`);
      share += kakuroForcedShare(p) / seeds;
      // The solver's own order, evenly paced to end at the full-speed time: 200.
      const round = kakuroPersonSolve(p).round;
      const order = [...p.white].sort((a, b) => round[a]! - round[b]! || a - b);
      const grid = () => new Array<number>(p.size * p.size).fill(0);
      const pace = (spec.fullByS * 1000) / order.length;
      const play = (cells: readonly number[], fill: (c: number) => number = (c) => sol[c]!): Draft[] => {
        const v = grid();
        return cells.map((c, i) => ((v[c] = fill(c)), { answer: encodeKakuro(v), atMs: Math.round((i + 1) * pace) }));
      };
      if (gradePlay(q, play(order)).score === 200) reach++;
      if (n >= 8) continue;
      ok(pace >= 2200, `${at}: ${Math.round(pace)} ms a square is a human pace`);
      // A repeat in a run, put right: 5 points; the same again, 5 more; no more than 20.
      const run = kakuroRuns(p)[0]!;
      const [a, b] = run.cells as [number, number];
      const wrong = (times: number): Draft[] => {
        const v = grid();
        const out: Draft[] = [];
        v[a] = sol[a]!;
        out.push({ answer: encodeKakuro(v), atMs: 500 });
        // Clearing the first square and writing its digit in the second leaves its supply alone; then both hold it.
        for (let k = 0; k < times; k++) {
          v[b] = v[a]!;
          out.push({ answer: encodeKakuro(v), atMs: 1000 + k * 1000 });
          v[b] = 0;
          out.push({ answer: encodeKakuro(v), atMs: 1500 + k * 1000 });
        }
        for (const c of order) if (v[c] !== sol[c]) (v[c] = sol[c]!), out.push({ answer: encodeKakuro(v), atMs: Math.min(spec.fullByS * 1000, 7000 + out.length * 1500) });
        return out;
      };
      eq([1, 2, 5].map((k) => gradePlay(q, wrong(k)).score), [195, 190, 180], `${at}: 5 off a rule-breaking entry, corrected or not, 20 at most`);
      ok(partsAdd(gradePlay(q, wrong(1))), `${at}: the parts add up`);
      // A legal digit that proves wrong costs time only.
      const legal = p.white.flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => [c, d] as const)).find(([c, d]) => {
        const v = grid();
        v[c] = d;
        return d !== sol[c] && kakuroCanEnter(p, grid(), c, d) && kakuroRuns(p).every((r) => !r.cells.includes(c) || !kakuroRunBroken(r, v));
      });
      if (legal) {
        const v = grid();
        v[legal[0]] = legal[1];
        eq(gradePlay(q, [{ answer: encodeKakuro(v), atMs: 1000 }, { answer: encodeKakuro(grid()), atMs: 2000 }, ...play(order).filter((d) => d.atMs > 2000)]).score, 200, `${at}: a legal digit tried and cleared costs nothing`);
      }
      // The supply: spent, given back by clearing, never past its copies; an answer of the clues alone doesn't finish.
      const other = all.find((v) => v !== fits[0])!;
      ok(!kakuroSolvedGrid(p, other) && !gradePlay(q, [{ answer: encodeKakuro(other.map((v, c) => (p.white.includes(c) ? v : 0))), atMs: 50_000 }]).isCorrect, `${at}: a grid that keeps the clues but not the supply isn't finished`);
      for (const s of supply) {
        const v = grid();
        const spots = p.white.filter((c) => sol[c] === s.digit);
        spots.forEach((c) => (v[c] = s.digit));
        const free = p.white.find((c) => !v[c])!;
        ok(kakuroCopiesLeft(p, v, s.digit) === 0 && !kakuroCanEnter(p, v, free, s.digit), `${at}: no more ${s.digit}s once its ${s.copies} are in`);
        ok(kakuroSetUnsupplied(p, v, [s.digit, 9], []) && !kakuroSetUnsupplied(p, v, [s.digit], [s.digit]), `${at}: a set needing another ${s.digit} is out, one that has it stays`);
        if (spots.length) {
          v[spots[0]!] = 0;
          ok(kakuroCanEnter(p, v, free, s.digit) && kakuroCopiesLeft(p, v, s.digit) === 1, `${at}: clearing a ${s.digit} gives it back`);
        }
      }
      // At the buzzer: (right − wrong) ÷ squares × 120, and up to 10 early.
      const half = Math.floor(order.length / 2);
      const part = gradePlay(q, play(order).slice(0, half), false);
      const base = (120 * half) / order.length;
      ok(!part.isCorrect && part.score >= Math.floor(base) && part.score <= Math.min(130, base + 10), `${at}: half the squares at the buzzer (${part.score})`);
      eq(gradePlay(q, [{ answer: encodeKakuro(grid()), atMs: 0 }], false).score, 0, `${at}: an untouched round`);
    }
    forced[level] = share;
    ok(reach === seeds, `Kakuro ${level}: 200 at a human pace on every deal (${reach} of ${seeds})`);
    console.log(`  kakuro ${level}: 200 on ${reach}/${seeds}, ${Math.round(share * 100)} % of runs forced`);
  }
  ok(forced.hard! < forced.normal!, "Kakuro: fewer of Hard's runs are forced than Normal's");
  eq(kakuroSets(7, 2).length, 3, "Kakuro: 7 in two squares has three sets before the supply");
}
