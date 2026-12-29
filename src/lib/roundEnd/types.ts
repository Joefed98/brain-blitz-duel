/**
 * The round's end, one way for every game (the December 2026 looks build; docs/build-dec-2026/README.md).
 *
 * Signed order: play ends, the game's own FINISH plays on the play screen, its PERFORMANCE BOX arrives, then today's
 * answer reveal. A game registers both in one place: the `roundEnd` field of its definition (src/puzzles/<game>.tsx), so
 * they load in the game's own chunk. A game without the field ends exactly as it did before this folder existed.
 *
 * Everything here observes. Nothing writes to a sim, an input log, an answer or a score, and nothing is stamped.
 */
import type { ComponentType } from "react";

import type { PuzzleData } from "@/lib/duel/types";
import type { StoredRun } from "@/lib/roundEnd/storedRun";

/**
 * Why a round was lost. "clock" is always the round's time running out; every other cause is the game's own word, and is
 * the name its signed picture carries ("rock" for finish/loss-rock-390x844.webp). The list per game is in outcomes.data.ts.
 */
export type LossCause = string;

/** What the round came to: the objective completed, or not and why. Never a new rule (outcomes.data.ts). */
export type RoundOutcome = { result: "win" } | { result: "loss"; cause: LossCause };

/** How a puzzle round ended, as the phone knows it. */
export interface PuzzleRoundEnd {
  puzzle: PuzzleData;
  /** The answer sent (at the buzzer, the round's draft). */
  answer: string;
  /** The player finished, or the clock ran out. */
  by: "submit" | "clock";
  /** The server's stored verdict; null until it has arrived (and always in offline practice). */
  correct: boolean | null;
  /** The server's stored score, beside the verdict; null until it has arrived. */
  score: number | null;
}

/** How long a game's finish runs, ms: 2,500 to 4,000 (timing.ts). `loss` may differ by cause; "clock" is the fallback. */
export interface FinishLengths {
  win: number;
  loss: number | ({ clock: number } & Record<LossCause, number>);
}

/**
 * One of the box's lines that stands for several stored parts: a plain name and the stored names it adds up. For a game that
 * stores more parts than its box has places, so what the box shows still adds up to the stored score (Pinball: eight in four).
 */
export interface BoxPartSum {
  name: string;
  of: readonly string[];
}

interface RoundEndCommon {
  /** The finish's length by outcome. The game's own stage or renderer draws it (`useRoundEnd` / `roundEndNow`). */
  finishMs: FinishLengths;
  /**
   * The performance box: the game's own object, drawn by the game, centred by the shared host. It takes no props and reads
   * everything from `usePerformanceBox()` (src/components/roundEnd/performanceBox.tsx). The same object for a win and a loss.
   */
  Box: ComponentType;
  /**
   * Which of the stored score parts the box shows, by their stored names, in order (two to five; five only for a signed
   * five-part box), or a sum of them (`BoxPartSum`). Left out: the first four as stored. Names only: a figure is never
   * written here.
   */
  boxParts?: readonly (string | BoxPartSum)[];
  /**
   * The box's result line in the game's own signed words ("All three sparks intact."), built only from what the server
   * stored (storedRun.ts): it is given no answer and no sim, so there is nothing to work a figure out from. Left out, or
   * null: the reveal's own line. A line with a figure the server did not store is not shown; the reveal's line is.
   */
  line?: (run: StoredRun) => string | null;
}

export interface ArcadeRoundEnd<S = unknown> extends RoundEndCommon {
  kind: "arcade";
  /** The outcome, read from the sim's ended state (read only). Null for an older deal the finish was not made for: today's end. */
  outcome: (state: Readonly<S>) => RoundOutcome | null;
  /** Retro: the RUN BANKED marquee plays after the finish, before the box (RETRO_PAYOFF_MS more). */
  marquee?: true;
}

export interface PuzzleRoundEndDefinition extends RoundEndCommon {
  kind: "puzzle";
  /**
   * The outcome, for a game that knows it before the server's verdict or whose loss has a cause besides the clock. Null:
   * not known yet, wait for the verdict. Left out: `verdictOutcome` below.
   */
  outcome?: (end: PuzzleRoundEnd) => RoundOutcome | null;
}

// `any`: a definition's sim state is its own business; the registry only hands it back to its own `outcome`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RoundEndDefinition = ArcadeRoundEnd<any> | PuzzleRoundEndDefinition;

/** An arcade game's round end, typed on its own sim state. */
export function arcadeRoundEnd<S>(definition: Omit<ArcadeRoundEnd<S>, "kind">): ArcadeRoundEnd<S> {
  return { kind: "arcade", ...definition };
}

/** A puzzle's round end. */
export function puzzleRoundEnd(
  definition: Omit<PuzzleRoundEndDefinition, "kind">,
): PuzzleRoundEndDefinition {
  return { kind: "puzzle", ...definition };
}

/**
 * The shared puzzle rule: the stored verdict is the outcome. Right is a win; wrong is a loss by the clock when the clock
 * ended the round, else by "answer". No verdict yet: null.
 */
export function verdictOutcome(end: PuzzleRoundEnd): RoundOutcome | null {
  if (end.correct === null) return null;
  if (end.correct) return { result: "win" };
  return { result: "loss", cause: end.by === "clock" ? "clock" : "answer" };
}

/** The win line of a game whose page names no win (Joe, 24 Dec 2026; `readFrom` in outcomes.data.ts). Display only. */
export const WIN_SCORE = 150;

/**
 * 150 or more is a win; below it a loss by `cause`, the ended state's own ("clock" when nothing ended the run early). An
 * arcade game passes its own `game.score(state)`: the figure the run is sent with.
 */
export function scoreOutcome(score: number, cause: LossCause = "clock"): RoundOutcome {
  return score >= WIN_SCORE ? { result: "win" } : { result: "loss", cause };
}

/** The same for a run played on a puzzle's screen (Bonk, Pull!): the phone's score is in the run it sent ("seed|score|..."). */
export function runScoreOutcome(end: PuzzleRoundEnd): RoundOutcome | null {
  const score = Number.parseInt(end.answer.split("|")[1] ?? "", 10);
  return Number.isFinite(score) ? scoreOutcome(score) : null;
}

/** The same where only the server knows the score (Number Line: its time part is the server's clock): waits for it. */
export function storedScoreOutcome(end: PuzzleRoundEnd): RoundOutcome | null {
  return end.score === null ? null : scoreOutcome(end.score);
}

/** A finish's length for an outcome. */
export function finishLength(lengths: FinishLengths, outcome: RoundOutcome): number {
  if (outcome.result === "win") return lengths.win;
  return typeof lengths.loss === "number"
    ? lengths.loss
    : (lengths.loss[outcome.cause] ?? lengths.loss.clock);
}
