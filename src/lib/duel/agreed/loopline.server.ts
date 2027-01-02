/** Loopline's deal and grade on fencesRev 2 (agreed/loopline.ts), server only. */
import { edgeBetween, edgeDots, fencesProgress, fencesSolved } from "../fences";
import type { Graded } from "../grade";
import { seededRng } from "../seededRng";
import { cleanPoints, speedPoints } from "../standard/shape";
import type { FencesPuzzleData } from "../types";
import { FENCES_REV_AGREED, LOOPLINE_AGREED, LOOPLINE_PACE2_LOOP, looplineLevels, looplineViolationStrokes, type LooplineLevel } from "./loopline";
import { LOOPLINE_BANK } from "./looplineBank.data";
import { LOOPLINE_PACE_BANK } from "./looplinePaceBank.data";
import { levelPace2Live, levelPaceLive } from "../levelPace";
import type { LoopTie } from "./loopTies";
import { agreedFinish, agreedUnfinished, type AgreedRun } from "./shell.server";
import { turnSquare } from "./squareTurns";

/** The boards a level deals now. */
function boards(level: LooplineLevel): readonly string[] {
  const bank = (levelPaceLive() && LOOPLINE_PACE_BANK[level]) || LOOPLINE_BANK[level];
  const longest = levelPace2Live() ? LOOPLINE_PACE2_LOOP[level] : undefined;
  return longest ? bank.filter((b) => b.split("|")[2]!.length / 2 <= longest) : bank;
}

/** A board of the level's bank, turned or mirrored, both from the seed. */
export function dealLooplineAgreed(seed: number, level: LooplineLevel = "normal"): FencesPuzzleData {
  const rng = seededRng(seed);
  const L = looplineLevels()[level];
  const { size } = L;
  const [clueText = "", tieText = "", loopText = ""] = rng.pick(boards(level)).split("|");
  const turn = rng.below(8);
  const cellAt = turnSquare(size, turn);
  const dotAt = turnSquare(size + 1, turn);
  const edgeAt = (e: number) => {
    const [a, b] = edgeDots(size, e);
    return edgeBetween(size, dotAt(a), dotAt(b))!;
  };
  const clues = new Array<number>(size * size).fill(-1);
  [...clueText].forEach((ch, c) => (clues[cellAt(c)] = ch === "." ? -1 : Number(ch)));
  const ties = tieText.split(",").map((t): LoopTie => {
    const [a, b] = t.split(/[=!]/).map((e) => edgeAt(Number(e)));
    return t.includes("!") ? { a: a!, b: b!, opposite: true } : { a: a!, b: b! };
  });
  const solution = (loopText.match(/../g) ?? []).map((e) => edgeAt(parseInt(e, 36))).sort((a, b) => a - b);
  return { type: "fences", fencesRev: FENCES_REV_AGREED, size, clues, ties, solution, timeLimitMs: L.timeLimitMs, levelFullByS: L.fullByS };
}

export function gradeLooplineAgreed(run: AgreedRun<FencesPuzzleData>): Graded {
  const { puzzle: p, body, drafts } = run;
  const g = fencesProgress(p, body);
  const strokes = drafts ? looplineViolationStrokes(p, drafts) : null;
  const counts = { correctCount: g.right, errors: g.wrong, facts: { mistakes: strokes, right: g.right, wrong: g.wrong, total: g.total } };
  if (fencesSolved(p, body)) {
    return agreedFinish(run, {
      speed: speedPoints(LOOPLINE_AGREED.speed, run.msLeft, run.limitMs, (p.levelFullByS ?? LOOPLINE_AGREED.levels.normal.fullByS) * 1000),
      // Without the round's drafts the history is unknown: no clean bonus, as on the stamp before.
      bonus: strokes === null ? 0 : cleanPoints(LOOPLINE_AGREED.clean, LOOPLINE_AGREED.perStroke, strokes),
      measure: "clean",
      ...counts,
    });
  }
  return agreedUnfinished(run, { credit: g.total ? (LOOPLINE_AGREED.unfinished * Math.max(0, g.right - g.wrong)) / g.total : 0, ...counts });
}
