/** Shared by the checks of the Pattern gameplay build of 22 Dec 2026 (src/lib/duel/patternDec22.ts). */
import { setDealPin } from "../src/lib/duel/dealEra";
import { dealRounds, gradeAnswer } from "../src/lib/duel/generate.server";
import { gradeRound } from "../src/lib/duel/roomGrade.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { legacyProblems } from "./pattern-dec22-legacy-lib";

export const DEC22_LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type Dec22Level = (typeof DEC22_LEVELS)[number];
export const FULL = process.env["CHECKS_FULL"] === "1";
const T0 = Date.UTC(2026, 11, 22, 12);

export interface Graded200 { score: number; isCorrect: boolean; extra: Record<string, unknown> | null }

export function checker(name: string) {
  let assertions = 0;
  const failures: string[] = [];
  return {
    ok(cond: boolean, label: string): void {
      assertions++;
      if (!cond) failures.push(label);
      console.log(`${cond ? "PASS" : "FAIL"} ${label}`);
    },
    /** The older stamps deal and grade exactly as before this build. */
    legacy(type: PuzzleType): void {
      const l = legacyProblems(type);
      this.ok(l.problems.length === 0 && l.deals > 0, `the stamp before is untouched: ${l.deals} pinned deals identical and ${l.answers} recorded answers graded identically${l.problems.length ? `: ${l.problems.slice(0, 3).join("; ")}` : ""}`);
    },
    done(): void {
      if (failures.length) {
        console.log(`\n${name}: FAIL (${failures.length} of ${assertions} assertions)`);
        process.exit(1);
      }
      console.log(`\n${name}: PASS (${assertions} assertions)`);
    },
  };
}

/**
 * A room's deal, by the round engine, as these games were dealt from 22 Dec 2026 (their checks prove those boards and clocks).
 * Since 2 Jan 2027 rooms add the level pace, which wide-boards-check and level-pace-check prove (`livePace`).
 */
export function roomDeal(type: PuzzleType, level: Dec22Level, seed: number, livePace = false): PuzzleData {
  const was = setDealPin("preLevelPace", !livePace); // beside any pin the check set
  try {
    return dealRounds([type], { seed, unblockRow: null, ...(level === "normal" ? {} : { level }) })[0]!;
  } finally {
    setDealPin("preLevelPace", was);
  }
}

/** The room's grade of an answer whose last action came at `lastMs`. */
export function roomGrade(p: PuzzleData, answer: string, lastMs: number, lagMs = 150): Graded200 {
  const limit = puzzleTimeLimitMs(p);
  return gradeRound(p, { mode: "phase", phase: "puzzle", phaseStartedAt: new Date(T0).toISOString(), nowMs: T0 + lastMs + lagMs }, answer, limit - lastMs).graded as Graded200;
}

/** Practice's grade of an answer whose last action came at `lastMs`. */
export function practiceGrade(p: PuzzleData, answer: string, lastMs = puzzleTimeLimitMs(p)): Graded200 {
  return gradeAnswer(p, answer, puzzleTimeLimitMs(p) - lastMs) as Graded200;
}

export interface Parts { kind?: string; base?: number; speed?: number; efficiency?: number }
export const partsOf = (g: Graded200): Parts => (g.extra?.["parts"] ?? {}) as Parts;

/** 200 as 150 + 30 + 20 on the scoring standard. */
export function is200(g: Graded200): boolean {
  const q = partsOf(g);
  return g.score === 200 && g.isCorrect && q.kind === "finish" && q.base === 150 && q.speed === 30 && q.efficiency === 20 && g.extra?.["standard"] === 1;
}
