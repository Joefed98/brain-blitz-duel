/**
 * Normalised comparison for docs/audit-dec30/perfect/tightfit.md. Descriptive, with no score assertions.
 * Run with bun scripts/audit-dec30/tightfit.ts. Both revisions use the same stored walls on every trial.
 */
import { TF_CHARGE, TF_INPUT, TF_NEXT, TIGHT_FIT_LEVELS, tfPlan, tfSolve } from "../../src/lib/arcade/tightfit";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { gradeAnswer } from "../../src/lib/duel/gradeAnswer.server";
import type { TightFitPuzzleData } from "../../src/lib/duel/tightfit";
import { tightFitLog, tightFitPhoneRun } from "../tightfit-run";

const players = {
  good: { readTicks: 90, pairs: false },
  great: { readTicks: 60, pairs: true },
  lookAhead: { readTicks: 90, pairs: true },
  faster: { readTicks: 60, pairs: false },
};

function play(deal: TightFitPuzzleData, policy: (typeof players)[keyof typeof players]) {
  const plan = tfPlan(deal.walls);
  let way = 0;
  const log = tightFitLog(deal, policy.readTicks, (start, i) => {
    const wall = deal.walls[i]!;
    if (wall.pair !== 2) way = 0;
    const turns = policy.pairs ? plan[i]! : tfSolve(wall.cubes, wall.hole, way)!;
    for (const turn of turns) way = TF_NEXT[way]![turn]!;
    return [...turns, TF_CHARGE].map((a, n) => ({
      t: start + n * 12, k: TF_INPUT, a, b: 0, c: 0, d: 0,
    }));
  });
  const { state, answer } = tightFitPhoneRun(deal, log);
  const grade = gradeAnswer(deal, answer, 500);
  return { score: grade.score, win: grade.isCorrect, ticks: state.tick };
}

for (const level of TIGHT_FIT_LEVELS) {
  const deals = Array.from({ length: 40 }, (_, i) =>
    generatePuzzle("tightfit", { bankSeed: 0x7166 + i * 7919, level }) as TightFitPuzzleData,
  );
  for (const tightFitRev of [1, 2]) {
    for (const [player, policy] of Object.entries(players)) {
      const runs = deals.map((deal) => play({ ...deal, tightFitRev }, policy));
      const mean = (key: "score" | "ticks") => runs.reduce((n, r) => n + r[key], 0) / runs.length;
      console.log(JSON.stringify({
        level, tightFitRev, player, wins: runs.filter((r) => r.win).length,
        score: mean("score"), seconds: Number((mean("ticks") / 60).toFixed(2)),
      }));
    }
  }
}
