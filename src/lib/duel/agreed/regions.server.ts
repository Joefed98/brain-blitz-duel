/** Regions' deal and grade on fillominoRev 4 and 5 (agreed/regions.ts), server only. */
import { decodeFillomino, encodeFillomino, fillominoProgress, fillominoSolved } from "../fillomino";
import type { Graded } from "../grade";
import { perfectPuzzlesBLive } from "../perfectPuzzlesB";
import { seededRng } from "../seededRng";
import { cleanPoints, speedPoints } from "../standard/shape";
import type { FillominoPuzzleData } from "../types";
import { FILLOMINO_REV_AGREED, FILLOMINO_REV_UNDO, REGIONS_AGREED, regionUndoDraft, regionViolationStrokes, type RegionsLevel } from "./regions";
import { REGIONS_BANK } from "./regionsBank.data";
import { agreedFinish, agreedUnfinished, type AgreedRun } from "./shell.server";
import { turnSquare } from "./squareTurns";

/** A board of the level's bank, turned or mirrored, both from the seed. */
export function dealRegionsAgreed(seed: number, level: RegionsLevel = "normal"): FillominoPuzzleData {
  const rng = seededRng(seed);
  const L = REGIONS_AGREED.levels[level];
  const { size } = L;
  const [solution = "", given = "", linkText = ""] = rng.pick(REGIONS_BANK[level]).split("|");
  const at = turnSquare(size, rng.below(8));
  const turned = (text: string) => {
    const out = new Array<number>(size * size).fill(0);
    for (let c = 0; c < size * size; c++) out[at(c)] = Number(text[c]);
    return out;
  };
  return {
    type: "fillomino",
    fillominoRev: perfectPuzzlesBLive() ? FILLOMINO_REV_UNDO : FILLOMINO_REV_AGREED,
    size,
    givens: turned(given),
    links: linkText.split(",").map((l) => l.split(".").map((c) => at(Number(c)))),
    solution: turned(solution),
    timeLimitMs: L.timeLimitMs,
    levelFullByS: L.fullByS,
  };
}

export function gradeRegionsAgreed(run: AgreedRun<FillominoPuzzleData>): Graded {
  const { puzzle: p, body, drafts } = run;
  const g = fillominoProgress(p, body);
  const strokes = drafts ? regionViolationStrokes(p, drafts) : null;
  const values = decodeFillomino(body, p);
  // If time ran out immediately after Undo, keep the action in the timeline and the plain grid in the reveal.
  const undo = (p.fillominoRev ?? 0) >= FILLOMINO_REV_UNDO && body === regionUndoDraft(encodeFillomino(values));
  const answer = undo ? body.slice(0, values.length) : body;
  const facts = { mistakes: strokes, right: g.right, wrong: g.wrong, total: g.total, filled: values.filter(Boolean).length };
  const counts = { correctCount: g.right, errors: g.wrong, facts, answer };
  if (fillominoSolved(p, body)) {
    return agreedFinish(run, {
      speed: speedPoints(REGIONS_AGREED.speed, run.msLeft, run.limitMs, (p.levelFullByS ?? REGIONS_AGREED.levels.normal.fullByS) * 1000),
      // Without the round's drafts the history is unknown: no clean bonus, as on the stamps before.
      bonus: strokes === null ? 0 : cleanPoints(REGIONS_AGREED.clean, REGIONS_AGREED.perViolation, strokes),
      measure: "clean",
      ...counts,
    });
  }
  return agreedUnfinished(run, { credit: g.total ? (REGIONS_AGREED.unfinished * Math.max(0, g.right - g.wrong)) / g.total : 0, ...counts });
}
