/**
 * Codebreaker's grade (Dec 2026, codebreakerRev 1), server only: the try log walked against the stored code, then the
 * scoring standard's shape (shape.ts). gradeAnswer reaches it through the standard (stamps.ts `codebreakerRev`,
 * games.server.ts CODEBREAKER_STANDARD_GAMES): grade.ts's own "codebreaker" case reads the facts, this scores them on the
 * same `gradeCodebreakerLog` the checks use.
 *
 *  - The phone sends only its tries ("cb1:0123@4100,…"); the marks are the server's (`replayCodebreaker`).
 *  - Cracked: 150 + speed (time left at the crack, full by the level's fullByMs) + tries (full at par, 0 at the limit).
 *  - Otherwise up to 120 by the best row's marks plus up to 10 for how early that row came.
 */
import { latestTapMs, type Graded } from "../grade";
import {
  codebreakerTimeLimitMs,
  decodeCodebreakerLog,
  isCodebreakerPuzzle,
  replayCodebreaker,
  type CodebreakerPuzzleData,
  type CodebreakerReplay,
} from "../codebreaker";
import type { PuzzleType } from "../types";
import type { StandardGame } from "./grade.server";
import { parPoints, speedPoints, standardFinish, standardUnfinished, type StandardScore } from "./shape";
import { CODEBREAKER_EARLY_MAX, CODEBREAKER_MARKS_MAX, CODEBREAKER_SPEED_MAX, CODEBREAKER_TRIES_MAX, codebreakerRowShare } from "./codebreakerRules";

export interface CodebreakerGrade {
  finished: boolean;
  score: number;
  parts: StandardScore["parts"];
  replay: CodebreakerReplay;
  /** The best row (index) for the unfinished credit, or null. */
  best: number | null;
  inputs: { received: number; clamped: number; dropped: number; first: string | null };
}

/** The unfinished credit: the best row's share of 120 plus up to 10 for how early it came. */
export function codebreakerUnfinishedCredit(r: CodebreakerReplay, pegs: number, limitMs: number): { credit: number; best: number | null } {
  let best: number | null = null;
  let share = -1;
  r.rows.forEach((row, i) => {
    const s = codebreakerRowShare(row.beads, row.rings, pegs);
    if (s > share) {
      share = s;
      best = i;
    }
  });
  if (best === null || share <= 0) return { credit: 0, best: null };
  const t = r.rows[best]!.t;
  const early = CODEBREAKER_EARLY_MAX * Math.max(0, 1 - Math.min(limitMs, Math.max(0, t)) / limitMs);
  return { credit: CODEBREAKER_MARKS_MAX * share + early, best };
}

/** Grades a try log; `latestMs` is the last round-clock ms a try may carry (the round's end, or a receipt). */
export function gradeCodebreakerLog(p: CodebreakerPuzzleData, answer: string, latestMs = codebreakerTimeLimitMs(p)): CodebreakerGrade {
  const limit = codebreakerTimeLimitMs(p);
  const { tries, diag } = decodeCodebreakerLog(answer, p, latestMs);
  const replay = replayCodebreaker(p.code ?? [], tries, p.tries);
  const finished = replay.cracked;
  let best: number | null = null;
  let s: StandardScore;
  if (finished) {
    s = standardFinish({
      speed: speedPoints(CODEBREAKER_SPEED_MAX, limit - (replay.crackMs ?? limit), limit, p.fullByMs),
      bonus: parPoints(CODEBREAKER_TRIES_MAX, replay.crackedOn ?? p.tries, p.par, p.tries),
      measure: "par",
    });
  } else {
    const u = codebreakerUnfinishedCredit(replay, p.pegs, limit);
    best = u.best;
    s = standardUnfinished(u.credit);
  }
  return { finished, score: s.score, parts: s.parts, replay, best, inputs: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped, first: diag.first } };
}

/** The reveal's facts: each row's pegs and marks, the crack, the par. */
function codebreakerFacts(p: CodebreakerPuzzleData, g: CodebreakerGrade): Record<string, unknown> {
  const r = g.replay;
  return {
    codebreakerRev: p.codebreakerRev ?? 1,
    ...(p.level ? { level: p.level } : {}),
    tries: r.rows.length,
    cracked: r.cracked,
    crackedOn: r.crackedOn,
    par: p.par,
    rows: r.rows.map((x) => ({ pegs: x.pegs.join(""), beads: x.beads, rings: x.rings })),
    ...(g.best !== null ? { best: g.best } : {}),
    inputs: g.inputs,
  };
}

/** The answer as gradeAnswer returns it (Graded, with the standard's parts in `extra`), for the checks and tools. */
export function gradeCodebreakerAnswer(puzzle: unknown, answer: string, receivedMsRemaining?: number): Graded {
  if (!isCodebreakerPuzzle(puzzle)) throw new Error("not a Codebreaker puzzle");
  const limit = codebreakerTimeLimitMs(puzzle);
  const g = gradeCodebreakerLog(puzzle, answer, latestTapMs(limit, receivedMsRemaining));
  const r = g.replay;
  return {
    answer,
    isCorrect: g.finished,
    score: g.score,
    reactionAvgMs: null,
    correctCount: r.rows.length ? Math.max(...r.rows.map((x) => x.beads)) : 0,
    errors: r.cracked ? (r.crackedOn ?? 1) - 1 : r.rows.length,
    extra: { parts: g.parts, standard: 1, ...codebreakerFacts(puzzle, g) },
    storedMs: g.finished && r.crackMs !== null ? Math.max(0, limit - r.crackMs) : 0,
  };
}

/** Codebreaker on the scoring standard (born on it, codebreakerRev 1): imported by name from games.server.ts. */
export const CODEBREAKER_STANDARD_GAMES: Partial<Record<PuzzleType, StandardGame>> = {
  codebreaker: {
    grade: (input) => {
      if (!isCodebreakerPuzzle(input.puzzle)) return { finished: false, credit: 0 };
      const p = input.puzzle;
      const g = gradeCodebreakerLog(p, input.answer, input.latestMs);
      const facts = codebreakerFacts(p, g);
      if (g.finished && g.parts.kind === "finish") return { finished: true, speed: g.parts.speed ?? 0, bonus: g.parts.efficiency ?? 0, measure: "par", facts };
      return { finished: false, credit: g.score, facts };
    },
  },
};
