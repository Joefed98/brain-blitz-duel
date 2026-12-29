/** number-gameplay-check's shared parts: the tally, the live deal at a level, and a play graded as a phone sends it. */
import { gradeAnswer } from "../../src/lib/duel/generate.server";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import type { Level } from "../../src/lib/levels/levels";
import { dealAt } from "../level-tune";
import { sentAnswer } from "../standard-lib";

export const LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];
export const FULL = process.env["CHECKS_FULL"] === "1";

export const tally = { pass: 0, fail: 0 };
export function ok(cond: unknown, what: string): void {
  if (cond) tally.pass++;
  else {
    tally.fail++;
    console.log(`FAIL ${what}`);
  }
}
export const eq = (got: unknown, want: unknown, what: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

export function deal<T = PuzzleData>(type: PuzzleType, level: Level, n: number): T {
  return dealAt(type, level, n) as unknown as T;
}

export interface Draft {
  answer: string;
  atMs: number;
}

/** Grades drafts as the phone sends them: the last with its timeline, submitted at its own time (or left at the buzzer). */
export function gradePlay(puzzle: PuzzleData, drafts: readonly Draft[], submitted = true) {
  const limit = puzzleTimeLimitMs(puzzle);
  const last = drafts[drafts.length - 1];
  const g = gradeAnswer(puzzle, sentAnswer(puzzle, drafts), submitted && last ? Math.max(0, limit - last.atMs) : 0);
  return { score: g.score, isCorrect: g.isCorrect, extra: (g.extra ?? {}) as Record<string, any> };
}

/** The parts the reveal shows always add up to the score. */
export function partsAdd(run: { score: number; extra: Record<string, any> }): boolean {
  const p = run.extra["parts"];
  return !!p && (p.base ?? 0) + (p.efficiency ?? 0) + (p.speed ?? 0) === run.score;
}

/** Median and worst of a list, for the printed measures. */
export function spread(values: readonly number[]): string {
  const s = [...values].sort((a, b) => a - b);
  return `median ${s[Math.floor(s.length / 2)]}, worst ${s[s.length - 1]}`;
}
