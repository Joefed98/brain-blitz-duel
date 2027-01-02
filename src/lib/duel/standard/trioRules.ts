/**
 * Trio's scoring numbers (Dec 2026, trioRev 1, on the puzzle scoring standard: 150 + speed + bonus, at most 200).
 * Joe's decisions of 11 Dec 2026, every figure a starting point: each number is one named constant here, read by the
 * server's grade (trio.server.ts), the deal, the help text and the checks. Pure, shared.
 *
 * A finish is reaching the goal before the buzzer; play carries on after it ("find as many as you can").
 */
import { levelPace2Live } from "../levelPace";
import type { TrioLevel } from "../trio";
import { prePatternDec22Pinned } from "../patternDec22";
import { scoreList } from "../scoreList";

export interface TrioLevelRule {
  /** Trios to find for a finish (150). */
  goal: number;
  /** The goal reached by this many ms of play earns all the speed points; later, evenly fewer, none at the buzzer. */
  speedFullByMs: number;
  /** Trios beyond the goal that earn all the extras points. */
  extrasFullAt: number;
}

/** Normal: 10 trios, speed full by 40 s (Joe's). */
export const TRIO_NORMAL: TrioLevelRule = { goal: 10, speedFullByMs: 40_000, extrasFullAt: 6 };
/** Easy: 6 trios (Joe's). The full-by time and the extras are mine, scaled from Normal, to be tuned. */
export const TRIO_EASY: TrioLevelRule = { goal: 6, speedFullByMs: 30_000, extrasFullAt: 3 };

/** Hard: 12 trios on the full deck (Joe's round 3 table, 18 Dec 2026); full-by and extras mine, to be tuned. */
export const TRIO_HARD: TrioLevelRule = { goal: 12, speedFullByMs: 50_000, extrasFullAt: 5 };
/** Expert: nine cards on the table, 10 trios (Joe's round 3 table); full-by and extras mine, to be tuned. */
export const TRIO_EXPERT: TrioLevelRule = { goal: 10, speedFullByMs: 55_000, extrasFullAt: 4 };

/** Easy's goal on the second lap of the level pace (paceRev 2, 2 Jan 2027), stored on the deal: a newcomer finishes. */
export const TRIO_PACE2_EASY_GOAL = 5;
/** What a level is dealt now. */
export const trioGoalNow = (level: TrioLevel | undefined): number => (level === "easy" && levelPace2Live() ? TRIO_PACE2_EASY_GOAL : trioRule(level).goal);
/** A deal's own rule: the level's, on the goal the deal stores. */
export const trioRuleOf = (puzzle: { level?: TrioLevel; goal: number }): TrioLevelRule => ({ ...trioRule(puzzle.level), goal: puzzle.goal });

export function trioRule(level: TrioLevel | undefined): TrioLevelRule {
  return level === "easy" ? TRIO_EASY : level === "hard" ? TRIO_HARD : level === "expert" ? TRIO_EXPERT : TRIO_NORMAL;
}

/** Speed points on a finish: how early the goal was reached. */
export const TRIO_SPEED_MAX = 30;
/** The bonus is 20: up to this many for trios beyond the goal… */
export const TRIO_EXTRAS_MAX = 16;
/** …and this many for a clean table, less TRIO_CLEAN_PER_WRONG for each wrong claim. */
export const TRIO_CLEAN_MAX = 4;
export const TRIO_CLEAN_PER_WRONG = 2;

/** trioRev 2: the whole bonus is for trios beyond the goal; a wrong claim costs only the time the table is locked. */
export const TRIO_EXTRAS_ONLY_MAX = 20;

/** Short of the goal: up to this many points by (trios found − wrong claims × TRIO_WRONG_COST) ÷ goal, at most 130. */
export const TRIO_UNFINISHED_MAX = 130;
/** What a wrong claim takes off the trios found, in trios (half a trio). */
export const TRIO_WRONG_COST = 0.5;

/** The unfinished credit (before rounding): `found` trios short of the goal, `wrong` wrong claims. */
export function trioUnfinishedCredit(found: number, wrong: number, goal: number): number {
  if (!(goal > 0)) return 0;
  const net = Math.max(0, found - TRIO_WRONG_COST * wrong);
  return Math.min(TRIO_UNFINISHED_MAX, (TRIO_UNFINISHED_MAX * net) / goal);
}

/** trioRev 2's unfinished credit: trios found ÷ goal of 130. */
export function trioFoundCredit(found: number, goal: number): number {
  return goal > 0 ? Math.min(TRIO_UNFINISHED_MAX, (TRIO_UNFINISHED_MAX * found) / goal) : 0;
}

/** trioRev 2: nothing more can be won (the goal inside the full-speed time and every extra found), so the run ends. */
export function trioFull(puzzle: { level?: TrioLevel; goal: number }, foundAt: readonly number[]): boolean {
  const r = trioRuleOf(puzzle);
  return foundAt.length >= r.goal + r.extrasFullAt && foundAt[r.goal - 1]! <= r.speedFullByMs;
}

/** The help's SCORE lines, in plain words from the numbers above (Normal's). */
export function trioScoreLines(level?: TrioLevel): string[] {
  const r = trioRule(level);
  return [
    `Finish: find ${r.goal} trios for 150. Keep going after that.`,
    `Speed: up to ${TRIO_SPEED_MAX} for reaching ${r.goal} by ${Math.round(r.speedFullByMs / 1000)} s, fewer the later you do.`,
    `Extra trios: up to ${TRIO_EXTRAS_MAX} for trios beyond ${r.goal} (all of it at ${r.extrasFullAt} more).`,
    `Clean table: up to ${TRIO_CLEAN_MAX}, ${TRIO_CLEAN_PER_WRONG} off for each wrong claim.`,
    `Short of ${r.goal}: up to ${TRIO_UNFINISHED_MAX} by trios found, less half a trio for each wrong claim.`,
  ];
}

/** The help's score line in the standard form (Normal's numbers; the goal per level is in the help's own lines). */
export function trioScoreHelp(total: number): string {
  const r = TRIO_NORMAL;
  if (!prePatternDec22Pinned())
    return scoreList(
      [
        { label: "Finish", how: `find ${r.goal} trios before the clock runs out (Easy ${trioGoalNow("easy")}, Hard ${TRIO_HARD.goal}, Expert ${TRIO_EXPERT.goal})`, fixed: 150 },
        { label: "Speed", how: `reach the goal sooner, all of it by ${Math.round(r.speedFullByMs / 1000)} s (Easy ${Math.round(TRIO_EASY.speedFullByMs / 1000)}, Hard ${Math.round(TRIO_HARD.speedFullByMs / 1000)}, Expert ${Math.round(TRIO_EXPERT.speedFullByMs / 1000)})`, max: TRIO_SPEED_MAX },
        { label: "Extra trios", how: `trios beyond the goal, all of it at ${r.extrasFullAt} more (Easy ${TRIO_EASY.extrasFullAt}, Hard ${TRIO_HARD.extrasFullAt}, Expert ${TRIO_EXPERT.extrasFullAt})`, max: TRIO_EXTRAS_ONLY_MAX },
        { label: "Not finished", how: "the trios you found", max: TRIO_UNFINISHED_MAX },
      ],
      { total },
    );
  return scoreList(
    [
      { label: "Finish", how: `find ${r.goal} trios before the clock runs out (Easy ${trioGoalNow("easy")}, Hard ${TRIO_HARD.goal}, Expert ${TRIO_EXPERT.goal})`, fixed: 150 },
      { label: "Speed", how: `reach the goal sooner, all of it by ${Math.round(r.speedFullByMs / 1000)} s`, max: TRIO_SPEED_MAX },
      { label: "Extra trios", how: `trios beyond the goal, ${TRIO_CLEAN_PER_WRONG} less for each wrong claim`, max: TRIO_EXTRAS_MAX + TRIO_CLEAN_MAX },
      { label: "Not finished", how: "the trios you found, less half a trio for each wrong claim", max: TRIO_UNFINISHED_MAX },
    ],
    { total },
  );
}
