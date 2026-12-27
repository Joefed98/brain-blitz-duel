/**
 * Blueprint's grade (Dec 2026, blueprintRev 1), server only: the move log replayed on the deal's shadows, then the
 * scoring standard's shape (shape.ts). gradeAnswer reaches it through the standard (stamps.ts `blueprintRev`,
 * games.server.ts BLUEPRINT_STANDARD_GAMES): grade.ts's own "blueprint" case reads the facts, this scores them on the
 * same `gradeBlueprintLog` the checks use.
 *
 *  - The phone sends only its moves ("bp1:+5@1200,c@4100,…"); the shadows and the Checks' verdicts are the server's.
 *  - Matched: 150 + speed (time left at the matching Check, full by the level's fullByMs) + cubes (full at par, 0 at twice
 *    par), less 5 for each missed Check before it from Normal up (off the speed first, never below 150).
 *  - Otherwise up to 120 by the best share of the shadows' squares plus up to 10 for how early it came.
 */
import { latestTapMs, type Graded } from "../grade";
import {
  BLUEPRINT_MISSED_CHECK,
  blueprintCheckedRules,
  blueprintTimeLimitMs,
  blueprintViewShare,
  decodeBlueprintLog,
  isBlueprintPuzzle,
  replayBlueprint,
  type BlueprintPuzzleData,
  type BlueprintReplay,
} from "../blueprint";
import { blueprintKeepsRules, blueprintNoCubePoints, type BlueprintKept } from "../puzzlesB/blueprint";
import type { PuzzleType } from "../types";
import { BLUEPRINT_CHECKED_MAX, BLUEPRINT_CUBES_MAX, BLUEPRINT_EARLY_MAX, BLUEPRINT_SHARE_MAX, BLUEPRINT_SPEED_MAX } from "./blueprintRules";
import type { StandardGame } from "./grade.server";
import { parPoints, speedPoints, standardFinish, standardUnfinished, type StandardScore } from "./shape";

export interface BlueprintGrade {
  finished: boolean;
  score: number;
  parts: StandardScore["parts"];
  replay: BlueprintReplay;
  cubes: number;
  /** Points the missed Checks took off the finish. */
  penalty: number;
  inputs: { received: number; clamped: number; dropped: number; first: string | null };
}

/** An unfinished round's share: the last checked build's; from blueprintRev 3 what stands at the end too, whichever is better. */
function unfinishedShare(p: BlueprintPuzzleData, r: BlueprintReplay): number {
  const last = r.checks[r.checks.length - 1];
  const checked = last ? blueprintViewShare(last.heights, p) : 0;
  return blueprintKeepsRules(p) ? Math.max(checked, blueprintViewShare(r.heights, p)) : checked;
}

/** Grades a move log; `latestMs` is the last round-clock ms a move may carry (the round's end, or a receipt). */
export function gradeBlueprintLog(p: BlueprintPuzzleData, answer: string, latestMs = blueprintTimeLimitMs(p)): BlueprintGrade {
  const limit = blueprintTimeLimitMs(p);
  const { events, diag } = decodeBlueprintLog(answer, p, latestMs);
  const r = replayBlueprint(p, events);
  const cubes = r.heights.reduce((a, b) => a + b, 0);
  let s: StandardScore;
  let penalty = 0;
  const checked = blueprintCheckedRules(p);
  if (r.finished) {
    let speed = speedPoints(BLUEPRINT_SPEED_MAX, limit - (r.finishMs ?? limit), limit, p.fullByMs);
    let bonus = parPoints(BLUEPRINT_CUBES_MAX, cubes, p.par, blueprintKeepsRules(p) ? blueprintNoCubePoints(p) : 2 * p.par);
    speed = Math.round(speed);
    bonus = Math.round(bonus);
    let owed = p.live || checked ? 0 : r.missed * BLUEPRINT_MISSED_CHECK;
    const fromSpeed = Math.min(owed, speed);
    speed -= fromSpeed;
    owed -= fromSpeed;
    const fromBonus = Math.min(owed, bonus);
    bonus -= fromBonus;
    penalty = fromSpeed + fromBonus;
    s = standardFinish({ speed, bonus, measure: "par" });
  } else if (checked) {
    s = standardUnfinished(BLUEPRINT_CHECKED_MAX * unfinishedShare(p, r));
  } else {
    const early = r.bestMs === null ? 0 : BLUEPRINT_EARLY_MAX * Math.max(0, 1 - Math.min(limit, Math.max(0, r.bestMs)) / limit);
    s = standardUnfinished(r.bestShare > 0 ? BLUEPRINT_SHARE_MAX * r.bestShare + early : 0);
  }
  return { finished: r.finished, score: s.score, parts: s.parts, replay: r, cubes, penalty, inputs: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped, first: diag.first } };
}

/** The kept match of a blueprintRev 3 round (null: none, or older rules). */
const keptOf = (r: BlueprintReplay): BlueprintKept | null => (r as { kept?: BlueprintKept | null }).kept ?? null;

/** The reveal's facts: the stack, the Checks, the lamp, the par. */
function blueprintFacts(p: BlueprintPuzzleData, g: BlueprintGrade): Record<string, unknown> {
  const r = g.replay;
  const kept = keptOf(r);
  return {
    blueprintRev: p.blueprintRev ?? 1,
    ...(p.level ? { level: p.level } : {}),
    matched: r.finished,
    cubes: g.cubes,
    par: p.par,
    checks: r.checks.length,
    missed: r.missed,
    penalty: g.penalty,
    lamp: r.lamp,
    heights: r.heights.join(""),
    ...(kept ? { firstMs: kept.firstMs, keptMs: kept.t, matches: kept.matches } : {}),
    share: Math.round((blueprintCheckedRules(p) && !r.finished ? unfinishedShare(p, r) : r.bestShare) * 1000) / 1000,
    inputs: g.inputs,
  };
}

/** The answer as gradeAnswer returns it (Graded, with the standard's parts in `extra`), for the checks and tools. */
export function gradeBlueprintAnswer(puzzle: unknown, answer: string, receivedMsRemaining?: number): Graded {
  if (!isBlueprintPuzzle(puzzle)) throw new Error("not a Blueprint puzzle");
  const limit = blueprintTimeLimitMs(puzzle);
  const g = gradeBlueprintLog(puzzle, answer, latestTapMs(limit, receivedMsRemaining));
  const r = g.replay;
  return {
    answer,
    isCorrect: g.finished,
    score: g.score,
    reactionAvgMs: null,
    correctCount: g.cubes,
    errors: r.missed,
    extra: { parts: g.parts, standard: 1, ...blueprintFacts(puzzle, g) },
    storedMs: g.finished && r.finishMs !== null ? Math.max(0, limit - (keptOf(r)?.t ?? r.finishMs)) : 0,
  };
}

/** Blueprint on the scoring standard (born on it, blueprintRev 1): imported by name from games.server.ts. */
export const BLUEPRINT_STANDARD_GAMES: Partial<Record<PuzzleType, StandardGame>> = {
  blueprint: {
    grade: (input) => {
      if (!isBlueprintPuzzle(input.puzzle)) return { finished: false, credit: 0 };
      const p = input.puzzle;
      const g = gradeBlueprintLog(p, input.answer, input.latestMs);
      const facts = blueprintFacts(p, g);
      if (g.finished && g.parts.kind === "finish") return { finished: true, speed: g.parts.speed ?? 0, bonus: g.parts.efficiency ?? 0, measure: "par", facts };
      return { finished: false, credit: g.score, facts };
    },
  },
};
