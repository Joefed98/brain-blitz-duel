/**
 * Who Blows First's grade (blowRev 1, 27 Dec 2026), server only: the tap log walked against the stored deal, then the
 * scoring standard's shape (shape.ts). The phone sends only which socket was tapped and when; what was next to blow, every
 * wrong tap and every blast are the server's (`replayBlow`).
 */
import { BLOW_NERVE_TOP, blowDealOf, blowSlips, blowTimeLimitMs, blowWon, decodeBlowTaps, replayBlow, type BlowFirstPuzzleData } from "../blowFirst";
import { latestTapMs, type Graded } from "../grade";
import { blowNervePoints, blowUnfinishedCredit } from "./blowFirstRules";
import { standardFinish, standardUnfinished } from "./shape";

export function gradeBlowLog(deal: BlowFirstPuzzleData, answer: string, latestMs = blowTimeLimitMs(deal)) {
  const { taps, diag } = decodeBlowTaps(answer, latestMs);
  const run = replayBlow(deal, taps);
  const bombs = deal.bombs.length;
  const finished = blowWon(deal, run);
  const s = finished
    ? standardFinish({ speed: 0, bonus: blowNervePoints(run.nerve, bombs, run.called, deal.calls.length, blowSlips(run)), measure: "nerve" })
    : standardUnfinished(blowUnfinishedCredit(run.safe, run.wrong + run.miscalled, bombs));
  // No speed points, so no speed row (blowFirstRules.ts).
  const { speed: _none, ...parts } = s.parts;
  return { finished, score: s.score, parts, run, bombs, taps: diag };
}

export function gradeBlowAnswer(puzzle: unknown, answer: string, receivedMsRemaining?: number): Graded {
  const deal = blowDealOf(puzzle);
  if (!deal) throw new Error("not a Who Blows First puzzle");
  const limit = blowTimeLimitMs(deal);
  const g = gradeBlowLog(deal, answer, latestTapMs(limit, receivedMsRemaining));
  const { run } = g;
  return {
    answer,
    isCorrect: g.finished,
    score: g.score,
    reactionAvgMs: null,
    correctCount: run.safe,
    errors: run.wrong,
    extra: {
      parts: g.parts,
      standard: 1,
      blowRev: deal.blowRev ?? 1,
      safe: run.safe,
      last: run.last,
      nerve: run.nerve,
      nerveMax: g.bombs * BLOW_NERVE_TOP,
      wrong: run.wrong,
      blasts: run.blasts,
      called: run.called,
      miscalled: run.miscalled,
      calls: deal.calls.length,
      total: g.bombs,
      taps: g.taps,
    },
    storedMs: Math.max(0, limit - run.t),
  };
}
