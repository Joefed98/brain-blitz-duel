/**
 * The scores of the Logic gameplay build (22 Dec 2026), one module a game: the scoring standard's shape on each game's own
 * agreed split. logic.server.ts and its siblings hand a puzzle here by its new stamp; every older stamp keeps its own
 * module. Server only.
 */
import { decodeTents, decodeTentsGrass, tentsHeightOf } from "../tents";
import { leftWrongKeys, listLessOne } from "../notesFree";
import type { PuzzleData } from "../types";
import type { StandardGame, StandardInput, StandardResult } from "../standard/grade.server";
import { speedPoints } from "../standard/shape";
import { TENTS_CAMP_SCORE } from "./tentsRules";

type Of<T extends PuzzleData["type"]> = Extract<PuzzleData, { type: T }>;

/** `revised` grades a puzzle for which `is` holds, `older` every other one. */
export function byStamp(is: (puzzle: PuzzleData) => boolean, revised: StandardGame, older: StandardGame): StandardGame {
  return {
    parts: (p, draft) => (is(p) ? revised : older).parts?.(p, draft) ?? 0,
    grade: (input, ctx) => (is(input.puzzle) ? revised : older).grade(input, ctx),
  };
}

/** Speed on the deal's own stored full-speed time. */
function speed(max: number, input: StandardInput): number {
  const fullByS = (input.puzzle as { fullByS?: number }).fullByS ?? 0;
  return speedPoints(max, input.msLeft, input.limitMs, fullByS * 1000);
}

/** A clean finish: `max` less `per` a mistake; with no timeline the history is unknown and earns none. */
function clean(input: StandardInput, points: { speed: number; clean: number; per: number }, mistakes: number | null, facts: Record<string, unknown> = {}): StandardResult {
  const bonus = mistakes === null ? 0 : Math.max(0, points.clean - points.per * mistakes);
  return { finished: true, speed: speed(points.speed, input), bonus, measure: "clean", facts: { ...facts, mistakes } };
}

/* ------------------------------------------------------------------ Tents and Trees (tentsRev 1) */

function campTents(p: Of<"tents">, draft: string): number[] {
  const trees = new Set(p.trees);
  return decodeTents(draft, p.size, tentsHeightOf(p)).filter((c) => !trees.has(c));
}

export const tentsCampGame: StandardGame = {
  parts: (puzzle, draft) => {
    const p = puzzle as Of<"tents">;
    const solution = new Set(p.solution ?? []);
    return campTents(p, draft).filter((c) => solution.has(c)).length;
  },
  grade(input, ctx) {
    const p = input.puzzle as Of<"tents">;
    const s = TENTS_CAMP_SCORE;
    const solution = new Set(p.solution ?? []);
    if (input.graded.isCorrect) {
      // Free only when the very next tap turned that tent to grass (an undone or reset tent stays a mistake).
      const lessOne = listLessOne((d) => campTents(p, d));
      const toGrass = (cur: string, next: string, key: string) =>
        lessOne(cur, next, key) && decodeTentsGrass(next, p.size, tentsHeightOf(p)).includes(Number(key));
      const wrong = input.drafts ? leftWrongKeys(input.drafts, (d) => campTents(p, d).filter((c) => !solution.has(c)).map(String), toGrass) : null;
      return clean(input, { speed: s.speed, clean: s.clean, per: s.perWrong }, wrong);
    }
    const tents = campTents(p, input.answer);
    const right = tents.filter((c) => solution.has(c)).length;
    const wrong = tents.length - right;
    const total = p.trees.length;
    const credit = (s.share * right) / total + ctx.early(s.early / total, right) - s.wrongOff * wrong;
    return { finished: false, credit, facts: { correct: right, wrong } };
  },
};
