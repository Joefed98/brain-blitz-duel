/** Ball Tracker's deal and grade on btRev 12 (agreed/ballTrack.ts), server only. */
import { paceFullByS } from "../levelPace";
import { generateBallTrackLogic } from "../ballTrack.server";
import { btlDealOf, replayBtl } from "../ballTrackLogic";
import type { Graded } from "../grade";
import type { Level } from "@/lib/levels/levels";
import { parPoints, speedPoints } from "../standard/shape";
import type { BallTrackLogicPuzzleData } from "../types";
import { BALLTRACK_AGREED, BT_REV_AGREED } from "./ballTrack";
import { agreedFinish, agreedUnfinished, type AgreedRun } from "./shell.server";

/** btRev 11's deal, on this stamp. */
export function dealBallTrackAgreed(level: Level | undefined): BallTrackLogicPuzzleData {
  return { ...generateBallTrackLogic(level), btRev: BT_REV_AGREED, timeLimitMs: BALLTRACK_AGREED.timeLimitMs };
}

export function gradeBallTrackAgreed(run: AgreedRun<BallTrackLogicPuzzleData>): Graded {
  const { puzzle: p, body, limitMs, latestMs } = run;
  const deal = btlDealOf(p)!;
  const r = replayBtl(deal, body, latestMs);
  const marbles = deal.colours.length;
  const go = r.solvedAt >= 0 ? r.goes[r.solvedAt] : undefined;
  const home = go ? marbles : r.bestHome;
  const facts = { btl: 1, goes: r.goes.length, solvedAt: go ? r.solvedAt + 1 : null, changes: r.changes, par: deal.par, home, bestHome: r.bestHome, bestAt: r.bestAt, dealHome: r.dealHome, marbles, goHomes: r.goes.map((g) => g.home) };
  const counts = { correctCount: home, errors: go ? r.solvedAt : r.goes.length, facts };
  if (go) {
    // The Go's own press is the finish: its marbles run on after it, past the buzzer too.
    const msLeft = limitMs - Math.min(limitMs, go.t);
    return agreedFinish(run, {
      speed: speedPoints(BALLTRACK_AGREED.speed, msLeft, limitMs, (paceFullByS(p) ?? BALLTRACK_AGREED.fullByMs / 1000) * 1000),
      bonus: parPoints(BALLTRACK_AGREED.changes, r.solveChanges ?? r.changes, deal.par),
      measure: "par",
      msLeft,
      ...counts,
    });
  }
  const left = marbles - r.dealHome;
  return agreedUnfinished(run, { credit: left > 0 ? (BALLTRACK_AGREED.unfinished * Math.max(0, r.bestHome - r.dealHome)) / left : 0, ...counts });
}
