/**
 * Untangle's grade (Dec 2026, untangleRev 1), server only: the move log replayed on the deal's beads, then the scoring
 * standard's shape (shape.ts). gradeAnswer reaches it through the standard (stamps.ts `untangleRev`, games.server.ts
 * UNTANGLE_STANDARD_GAMES): grade.ts's own "untangle" case reads the facts, this scores them on the same
 * `gradeUntangleLog` the checks use.
 *
 *  - The phone sends only its drops ("ut1:3>512.640@4100,u@5000,…"); the crossings are the server's own count.
 *  - Untangled: 150 + speed (time left at the drop that cleared the last crossing, full by the level's fullByMs) + moves
 *    (full at par or under, 0 at twice par).
 *  - Otherwise up to 120 by the best share of the starting crossings cleared plus up to 10 for how early it came.
 */
import { latestTapMs, type Graded } from "../grade";
import { decodeUntangleLog, isUntanglePuzzle, untangleLegalRules, replayUntangle, untangleCount, untangleTimeLimitMs, type UntanglePuzzleData, type UntangleReplay } from "../untangle";
import type { PuzzleType } from "../types";
import { UNTANGLE_FINAL_MAX, UNTANGLE_EARLY_MAX, UNTANGLE_MOVES_MAX, UNTANGLE_SHARE_MAX, UNTANGLE_SPEED_MAX } from "./untangleRules";
import type { StandardGame } from "./grade.server";
import { parPoints, speedPoints, standardFinish, standardUnfinished, type StandardScore } from "./shape";

export interface UntangleGrade {
  finished: boolean;
  score: number;
  parts: StandardScore["parts"];
  replay: UntangleReplay;
  /** Crossings at the start (counted here, never the stored number). */
  start: number;
  /** The best share (0 … 1) of the starting crossings cleared. */
  share: number;
  inputs: { received: number; clamped: number; dropped: number; first: string | null };
}

/** Grades a move log; `latestMs` is the last round-clock ms a move may carry (the round's end, or a receipt). */
export function gradeUntangleLog(p: UntanglePuzzleData, answer: string, latestMs = untangleTimeLimitMs(p)): UntangleGrade {
  const limit = untangleTimeLimitMs(p);
  const { events, diag } = decodeUntangleLog(answer, latestMs);
  const r = replayUntangle(p, events);
  const start = untangleCount(p.dots, p.edges);
  // untangleRev 2: the layout left standing counts, never the best one passed through.
  const final = untangleLegalRules(p);
  const share = start > 0 ? Math.max(0, Math.min(1, (start - (final ? r.crossings : r.least)) / start)) : 0;
  let s: StandardScore;
  if (r.finished) {
    const speed = Math.round(speedPoints(UNTANGLE_SPEED_MAX, limit - (r.finishMs ?? limit), limit, p.fullByMs));
    const bonus = Math.round(parPoints(UNTANGLE_MOVES_MAX, r.moves, p.par, 2 * p.par));
    s = standardFinish({ speed, bonus, measure: "par" });
  } else if (final) {
    s = standardUnfinished(UNTANGLE_FINAL_MAX * share);
  } else {
    const early = r.leastMs === null ? 0 : UNTANGLE_EARLY_MAX * Math.max(0, 1 - Math.min(limit, Math.max(0, r.leastMs)) / limit);
    s = standardUnfinished(share > 0 ? UNTANGLE_SHARE_MAX * share + early : 0);
  }
  return { finished: r.finished, score: s.score, parts: s.parts, replay: r, start, share, inputs: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped, first: diag.first } };
}

/** The reveal's facts: the moves, the crossings, the par. */
function untangleFacts(p: UntanglePuzzleData, g: UntangleGrade): Record<string, unknown> {
  const r = g.replay;
  return {
    untangleRev: p.untangleRev ?? 1,
    ...(p.level ? { level: p.level } : {}),
    untangled: r.finished,
    moves: r.moves,
    par: p.par,
    start: g.start,
    left: r.crossings,
    least: r.least,
    drops: r.drops,
    undos: r.undos,
    resets: r.resets,
    dots: r.dots.map((q) => `${q[0]}.${q[1]}`).join(" "),
    share: Math.round(g.share * 1000) / 1000,
    inputs: g.inputs,
  };
}

/** The answer as gradeAnswer returns it (Graded, with the standard's parts in `extra`), for the checks and tools. */
export function gradeUntangleAnswer(puzzle: unknown, answer: string, receivedMsRemaining?: number): Graded {
  if (!isUntanglePuzzle(puzzle)) throw new Error("not an Untangle puzzle");
  const limit = untangleTimeLimitMs(puzzle);
  const g = gradeUntangleLog(puzzle, answer, latestTapMs(limit, receivedMsRemaining));
  const r = g.replay;
  return {
    answer,
    isCorrect: g.finished,
    score: g.score,
    reactionAvgMs: null,
    correctCount: r.moves,
    errors: r.crossings,
    extra: { parts: g.parts, standard: 1, ...untangleFacts(puzzle, g) },
    storedMs: g.finished && r.finishMs !== null ? Math.max(0, limit - r.finishMs) : 0,
  };
}

/** Untangle on the scoring standard (born on it, untangleRev 1): imported by name from games.server.ts. */
export const UNTANGLE_STANDARD_GAMES: Partial<Record<PuzzleType, StandardGame>> = {
  untangle: {
    grade: (input) => {
      if (!isUntanglePuzzle(input.puzzle)) return { finished: false, credit: 0 };
      const p = input.puzzle;
      const g = gradeUntangleLog(p, input.answer, input.latestMs);
      const facts = untangleFacts(p, g);
      if (g.finished && g.parts.kind === "finish") return { finished: true, speed: g.parts.speed ?? 0, bonus: g.parts.efficiency ?? 0, measure: "par", facts };
      return { finished: false, credit: g.score, facts };
    },
  },
};
