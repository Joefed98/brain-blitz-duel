/**
 * An arcade round sent with no run is a plain 0 (Joe, 25 Dec 2026), in every game on the arcade engine, as the six
 * Sports games have done since 15 Nov 2026 (sportsKit.ts isEmptyRunAnswer: no inputs, no checkpoints, no end tick, no
 * claim). Before it, the server replayed the empty log, found no checkpoints to match and flagged the player.
 *
 * - Only a puzzle dealt with `noRunZero: 1` reads this rule; every older round grades exactly as it did. generatePuzzle
 *   stamps it, so rooms, rated, the Daily, challenges, tournaments, hills and Practice all carry it.
 * - The stamp isn't named `…Rev`: that names a game's own version, which keys practice bests and recorded runs
 *   (dealSignature.ts), and no game's rules changed. It is kept with the private half (secrets.ts), off the phone.
 * - The grade says nothing was played: 0, not won, no finish, no race time and no counts. The replay's own details are
 *   dropped, because some games win, finish or score by themselves (Downhill rolls over the line, High Rise stands).
 * - The grade says so too (`extra.noRun`): a round nobody played is never a recorded opponent's run, as a flagged one
 *   never was (rated/practiceDeals.server.ts gradeFlagged).
 * - Anything with an input, a checkpoint, an end tick or a claim is a run: judged as before, a real mismatch flagged.
 */
import type { ArcadeRevealData } from "@/lib/arcade/reveal";
import { isEmptyRunAnswer } from "@/lib/arcade/sportsKit";

import { usesArcadeClock } from "./catalogue";
import { activeDealPins } from "./dealEra";
import type { Graded } from "./resultShape";
import type { PuzzleData } from "./types";

export const NO_RUN_ZERO = 1;

/** Stamps a new arcade-engine deal; with an older era pinned (checks) a game deals as it did (Puzzles A and B changed no arcade game). */
export function stampNoRun<T extends PuzzleData>(puzzle: T): T {
  if (!usesArcadeClock(puzzle.type) || activeDealPins().some((pin) => pin !== "prePuzzlesA" && pin !== "prePuzzlesB" && pin !== "preLevelPace" && pin !== "preLevelPace2")) return puzzle;
  return { ...puzzle, noRunZero: NO_RUN_ZERO };
}

/** Whether this answer to this puzzle is graded as "no run was sent". */
export function isNoRun(puzzle: PuzzleData, sent: string): boolean {
  return (puzzle as { noRunZero?: unknown }).noRunZero === NO_RUN_ZERO && isEmptyRunAnswer(sent);
}

/** The grade of a round nobody played, from what the grader made of the empty log. */
export function noRunGrade(graded: Graded): Graded {
  const reveal = graded.extra?.["reveal"] as ArcadeRevealData | undefined;
  return {
    ...graded,
    isCorrect: false,
    score: 0,
    reactionAvgMs: null,
    correctCount: graded.correctCount === null ? null : 0,
    errors: graded.errors === null ? null : 0,
    extra: {
      flagged: false,
      noRun: NO_RUN_ZERO,
      // The Storm's places read the survival (roundRank.ts): this one survived nothing.
      ...(typeof graded.extra?.["stormRev"] === "number" ? { stormRev: graded.extra["stormRev"], survived: 0 } : {}),
      ...(reveal ? { reveal: { axis: { ...reveal.axis, value: 0 }, lines: ["no input → 0"], tiles: [], outcome: "time" } satisfies ArcadeRevealData } : {}),
    },
  };
}
