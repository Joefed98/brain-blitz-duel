/** Hanoi · compare shortest play, a detour at the same pace and slower play on the same deal. No pass bands. */
import { decodeTowerMoves, encodeTowerMoves, type TowerMove } from "../../src/lib/duel/tower";
import type { TowerPuzzleData } from "../../src/lib/duel/types";
import { LEVELS, deal, grade, roomSeeds, timed } from "../logic-agreed-b-kit";
import { scatterCode } from "../../src/lib/duel/towerScatterSolve";

const mean = (a: number[]) => +(a.reduce((s, b) => s + b, 0) / a.length).toFixed(2);
for (const level of LEVELS) {
  const samples: Record<"par" | "first" | "perfect" | "great" | "fastExtra" | "good" | "exact" | "prefix" | "code", number>[] = [];
  for (const seed of roomSeeds(48)) {
    const p = deal<TowerPuzzleData>("tower", level, seed);
    const path = decodeTowerMoves(p.solution!);
    const { from, to } = path[0]!;
    const extra = [{ from, to }, { from: to, to: from }, ...path];
    const score = (moves: TowerMove[], gap: number, start = gap) => {
      const run = timed(moves.map((_, i) => encodeTowerMoves(moves.slice(0, i + 1))), gap, start);
      const left = p.timeLimitMs - run.endMs;
      return grade(p, run.answer, left, left).score;
    };
    samples.push({
      par: path.length, first: p.start!.filter((stack) => stack.length).length,
      perfect: score(path, 400), great: score(path, 640), fastExtra: score(extra, 640),
      good: score(extra, 1050), exact: score(path, 1050), prefix: score(path.slice(0, Math.floor(path.length / 2)), 1050),
      code: scatterCode(p.start!, p.targetPeg, p.discs),
    });
  }
  const avg = (key: keyof (typeof samples)[number]) => mean(samples.map((s) => s[key]));
  console.log(level, JSON.stringify({
    deals: samples.length, layouts: new Set(samples.map((s) => s.code)).size, par: avg("par"), occupied: avg("first"),
    perfect: samples.filter((s) => s.perfect === 200).length, great: avg("great"), fastExtra: avg("fastExtra"),
    exact: avg("exact"), good: avg("good"), gap: mean(samples.map((s) => s.great - s.good)), half: avg("prefix"),
  }));
}

// The same stamped envelope for each layout at a level. Exhaust every position that the
// three independent room draws (gold post, entry, permutation) can put in that envelope.
if (process.argv.includes("--all")) {
  const { TOWER_CONTEST_BANK } = await import("../../src/lib/duel/agreed/towerContestBank.server");
  const { readScatterBankEntry, scatterOntoPosts, SCATTER_ORDERS } = await import("../../src/lib/duel/towerScatter.server");
  const { fullScatterTable } = await import("../tower-scatter-lib");
  for (const level of LEVELS) {
    const p = deal<TowerPuzzleData>("tower", level, 41);
    const table = fullScatterTable(p.discs);
    let all = 0;
    let exact = 0;
    let top = 0;
    let late = 0;
    let detour = 0;
    const layouts = new Set<string>();
    for (const row of TOWER_CONTEST_BANK[level]) {
      const { code, route, minMoves } = readScatterBankEntry(row);
      for (let targetPeg = 0; targetPeg < 4; targetPeg++) {
        for (const order of SCATTER_ORDERS) {
          const { start, solution } = scatterOntoPosts(code, p.discs, route, targetPeg, order);
          layouts.add(JSON.stringify([targetPeg, start]));
          all++;
          if (solution.length === table[scatterCode(start, targetPeg, p.discs)] && solution.length === minMoves) exact++;
          const full = p.levelFullByS! * 1000;
          const puzzle = { ...p, targetPeg, start, minMoves, solution: encodeTowerMoves(solution), stats: { ...p.stats!, minMoves } };
          const answer = (moves: TowerMove[], ms: number) => {
            const gap = Math.floor(ms / moves.length);
            const { answer } = timed(moves.map((_, i) => encodeTowerMoves(moves.slice(0, i + 1))), gap, ms - (moves.length - 1) * gap);
            const left = p.timeLimitMs - ms;
            return grade(puzzle, answer, left, left);
          };
          const g = answer(solution, full);
          if (g.isCorrect && g.score === 200) top++;
          if (answer(solution, full + 1).score === 199) late++;
          const { from, to } = solution[0]!;
          if (answer([{ from, to }, { from: to, to: from }, ...solution], full).score < 200) detour++;
        }
      }
    }
    console.log(level, { all, different: layouts.size, exact, top, late, detour });
  }
}
