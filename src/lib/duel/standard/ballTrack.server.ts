/**
 * Ball Tracker on the puzzle scoring standard (btRev 11, comebacks build 2, 18 Dec 2026; docs/scoring-standard.md and the
 * signed-off design page docs/mockups/retired-return-dec-2026/balltrack/design.md). Server only.
 *
 *   finished   = 150 + par 25 (full at par, 0 at twice par) + first Go 10 (solved on the first Go, else 0)
 *                + speed 15 (full if solved by 30 s, 0 at the buzzer, timed from the solving Go's own press)
 *   unfinished = up to 120 by the share of marbles home on the best Go, + up to 10 for how early that Go was, at most 130.
 *                Marbles the dealt start already sends home count for nothing (a Go on the dealt start scores 0, so
 *                blank and random play stay near 0, the standard's rule); no Go scores 0.
 *
 * The facts come from grade.ts's replay (ballTrackLogic.ts replayBtl), the one place a round is worked out.
 */
import { BTL_FULL_BY_MS, BTL_STD } from "../ballTrackLogic";
import { parPoints, speedPoints } from "./shape";
import type { StandardGame } from "./grade.server";

const num = (extra: Record<string, unknown> | null | undefined, key: string): number | null => {
  const v = extra?.[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
};

/** The unfinished credit from the best Go's gain over the dealt start (shared with the reveal and the checks). */
export function btlUnfinishedCredit(best: number, dealHome: number, marbles: number, bestAt: number | null, limitMs: number): number {
  const room = marbles - dealHome;
  if (!(room > 0) || bestAt === null) return 0;
  const share = Math.max(0, Math.min(1, (best - dealHome) / room));
  if (share <= 0) return 0;
  const early = BTL_STD.early * share * Math.max(0, 1 - Math.max(0, Math.min(limitMs, bestAt)) / limitMs);
  return BTL_STD.unfinished * share + early;
}

const ballTrack: StandardGame = {
  grade(input) {
    const extra = input.graded.extra;
    const par = num(extra, "par") ?? 1;
    if (input.graded.isCorrect) {
      const changes = num(extra, "changes") ?? Number.POSITIVE_INFINITY;
      const firstGo = num(extra, "solvedAt") === 1 ? BTL_STD.firstGo : 0;
      const bonus = parPoints(BTL_STD.par, changes, par) + firstGo;
      const speed = speedPoints(BTL_STD.speed, input.msLeft, input.limitMs, BTL_FULL_BY_MS);
      return { finished: true, speed, bonus, measure: "par", facts: { parPoints: Math.round(parPoints(BTL_STD.par, changes, par)), firstGoPoints: firstGo } };
    }
    const credit = btlUnfinishedCredit(num(extra, "bestHome") ?? 0, num(extra, "dealHome") ?? 0, num(extra, "marbles") ?? 0, num(extra, "bestAt"), input.limitMs);
    return { finished: false, credit };
  },
};

export const BALLTRACK_STANDARD_GAMES = { balltrack: ballTrack } as const;
