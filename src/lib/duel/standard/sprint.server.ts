/**
 * Hundred Metres on the scoring standard (Dec 2026, sprintRev 1), server only: the standard's game for gradeStandard
 * (games.server.ts) and `gradeSprintAnswer`, the whole grade as one Graded (checks). Both read the shared
 * `gradeSprintLog` (sprintGrade.ts), as grade.ts's own case does, so every path scores a log alike.
 */
import { latestTapMs, type Graded } from "../grade";
import { isSprintPuzzle, sprintSlips, sprintTimeLimitMs } from "../sprint";
import type { StandardGame } from "./grade.server";
import { gradeSprintLog, sprintFacts } from "./sprintGrade";

export { gradeSprintLog, type SprintGrade } from "./sprintGrade";

/** The answer as one Graded. `receivedMsRemaining` is the room's received-time claim (grade.ts `latestTapMs`), absent for practice. */
export function gradeSprintAnswer(puzzle: unknown, answer: string, receivedMsRemaining?: number): Graded {
  if (!isSprintPuzzle(puzzle)) throw new Error("not a Hundred Metres puzzle");
  const limit = sprintTimeLimitMs(puzzle);
  const g = gradeSprintLog(puzzle, answer, latestTapMs(limit, receivedMsRemaining));
  const r = g.replay;
  return {
    answer,
    isCorrect: g.finished,
    score: g.score,
    reactionAvgMs: null,
    correctCount: r.cleared,
    errors: sprintSlips(puzzle, r),
    extra: { parts: g.parts, standard: 1, ...sprintFacts(puzzle, g) },
    storedMs: r.raceMs !== null ? Math.max(0, limit - (puzzle.goMs + r.raceMs)) : 0,
  };
}

/** The standard's game: the log replayed to the answer's latest ms (the receipt), finish or credit from the replay. */
export const SPRINT_STANDARD_GAMES: Record<"sprint", StandardGame> = {
  sprint: {
    grade(input) {
      if (!isSprintPuzzle(input.puzzle)) return { finished: false, credit: 0 };
      const g = gradeSprintLog(input.puzzle, input.answer, input.latestMs);
      const facts = sprintFacts(input.puzzle, g);
      return g.finished ? { finished: true, speed: g.speed, bonus: g.bonus, measure: "clean", facts } : { finished: false, credit: g.credit, facts };
    },
  },
};
