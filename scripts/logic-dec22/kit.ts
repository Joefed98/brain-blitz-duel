/** What a game's file gives logic-dec22-check.ts. Script-only. */
import type { LogicDec22Level } from "../../src/lib/duel/logicDec22/live";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";

export interface Dec22Step {
  answer: string;
  atMs: number;
}
export interface Dec22Case {
  name: string;
  steps: Dec22Step[];
  /** Stopped at the buzzer (unfinished) rather than sent at its last step. */
  buzzer?: boolean;
  score: number | ((score: number) => boolean);
  finished?: boolean;
}
export interface Dec22Spec {
  type: PuzzleType;
  /** The new stamp on every deal. */
  stamp: Readonly<Record<string, number>> | ((level: LogicDec22Level) => Readonly<Record<string, number>>);
  /** Fields only the server may see. */
  secret: readonly string[];
  /** A game dealt from the room seed rather than a bank: how many seeds a level proves. */
  seeds?: number;
  /** Throws unless the board keeps the page's rules for its level (one solution with the new rule, and so on). */
  prove(puzzle: PuzzleData, level: LogicDec22Level): void;
  /** A clean, legal play the phone could send, finishing inside the full-speed time: must score exactly 200. */
  perfect(puzzle: PuzzleData): Dec22Step[];
  /** The page's scoring lines on one board. */
  cases(puzzle: PuzzleData): Dec22Case[];
  /** A game that asks the server during play: throws unless the reply shows only what it may. */
  live?(puzzle: PuzzleData): Promise<void>;
  /** Anything about the whole bank or the shared rules. */
  extra?(banks: Readonly<Record<LogicDec22Level, PuzzleData[]>>, check: (name: string, fn: () => void) => void): void;
}
/** Steps spread evenly from 0.5 s to `endMs`. */
export function paced(answers: readonly string[], endMs: number): Dec22Step[] {
  return answers.map((answer, i) => ({ answer, atMs: Math.round(500 + ((endMs - 500) * (i + 1)) / answers.length) }));
}
export const fullByMs = (p: PuzzleData): number => {
  const { fullByS, killerFullByS } = p as { fullByS?: number; killerFullByS?: number };
  return (fullByS ?? killerFullByS)! * 1000;
};
