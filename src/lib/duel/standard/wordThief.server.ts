/**
 * Word Thief's grade (Dec 2026, thiefRev 1), server only: the move list replayed against the stored feed with the
 * server's word list (wordThief.server.ts), then the scoring standard's shape. Standalone for now: Word Thief is not
 * registered, so generate.server.ts's gradeAnswer does not reach it; the second half adds one line there.
 */
import { latestTapMs, type Graded } from "../grade";
import { isWordThiefPuzzle, type WordThiefPuzzleData } from "../wordThief";
import { replayAnswer, thiefDealProof } from "../wordThief.server";
import { speedPoints, standardFinish, standardUnfinished, type StandardScore } from "./shape";
import { THIEF_SPEED_MAX, thiefBonusPoints, thiefUnfinishedCredit } from "./wordThiefRules";

export function gradeThiefLog(p: WordThiefPuzzleData, answer: string, latestMs = p.timeLimitMs) {
  const r = replayAnswer(p, answer, latestMs);
  const finished = r.reachedMs !== null;
  const s: StandardScore = finished
    ? standardFinish({
        speed: speedPoints(THIEF_SPEED_MAX, p.timeLimitMs - r.reachedMs!, p.timeLimitMs, p.fullByMs),
        bonus: thiefBonusPoints(r.net, p.goal, p.bonusSpan),
        measure: "bonus",
      })
    : standardUnfinished(thiefUnfinishedCredit(r.net, p.goal));
  return { finished, score: s.score, parts: s.parts, replay: r };
}

/** The answer as `gradeAnswer` returns it, for the second half's one-line dispatch. */
export function gradeWordThiefAnswer(puzzle: unknown, answer: string, receivedMsRemaining?: number): Graded {
  if (!isWordThiefPuzzle(puzzle)) throw new Error("not a Word Thief puzzle");
  const g = gradeThiefLog(puzzle, answer, latestTapMs(puzzle.timeLimitMs, receivedMsRemaining));
  const r = g.replay;
  const longest = r.bank.reduce((a, w) => (w.length > a.length ? w : a), "");
  // Words the deal held (the oracle's final bank, longest first): shown only after the round, on the reveal.
  const couldHave = (() => {
    const bank: string[] = [];
    for (const m of thiefDealProof(puzzle).moves) {
      if (m.slot === null) bank.push(m.word);
      else bank[m.slot] = m.word;
    }
    return bank.sort((a, b) => b.length - a.length || (a < b ? -1 : 1)).slice(0, 4);
  })();
  return {
    answer,
    isCorrect: g.finished,
    score: g.score,
    reactionAvgMs: null,
    correctCount: r.bank.length,
    errors: r.rejects,
    extra: {
      parts: g.parts,
      standard: 1,
      thiefRev: puzzle.thiefRev ?? 1,
      ...(puzzle.level ? { level: puzzle.level } : {}),
      words: r.bank,
      points: r.points,
      net: r.net,
      goal: puzzle.goal,
      rejects: r.rejects,
      freeRejects: puzzle.freeRejects,
      longest,
      reachedMs: r.reachedMs,
      grows: r.made.filter((m) => m.from !== null).length,
      couldHave,
      inputs: r.diag,
    },
    storedMs: g.finished ? Math.max(0, puzzle.timeLimitMs - r.reachedMs!) : 0,
  };
}
