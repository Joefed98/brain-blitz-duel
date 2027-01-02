/** Regions' deal and grade on fillominoRev 4 (agreed/regions.ts), server only. */
import { decodeFillomino, fillominoProgress, fillominoSolved } from "../fillomino";
import type { Graded } from "../grade";
import { seededRng } from "../seededRng";
import { cleanPoints, speedPoints } from "../standard/shape";
import type { FillominoPuzzleData } from "../types";
import { FILLOMINO_REV_AGREED, REGIONS_AGREED, regionsLevels, regionViolationStrokes, type RegionsLevel } from "./regions";
import { REGIONS_BANK } from "./regionsBank.data";
import { REGIONS_PACE_BANK } from "./regionsPaceBank.data";
import { levelPaceLive } from "../levelPace";
import { agreedFinish, agreedUnfinished, type AgreedRun } from "./shell.server";
import { turnSquare } from "./squareTurns";

/** A board of the level's bank, turned or mirrored, both from the seed. */
export function dealRegionsAgreed(seed: number, level: RegionsLevel = "normal"): FillominoPuzzleData {
  const rng = seededRng(seed);
  const L = regionsLevels()[level];
  const { size } = L;
  const [solution = "", given = "", linkText = ""] = rng.pick((levelPaceLive() && REGIONS_PACE_BANK[level]) || REGIONS_BANK[level]).split("|");
  const at = turnSquare(size, rng.below(8));
  const turned = (text: string) => {
    const out = new Array<number>(size * size).fill(0);
    for (let c = 0; c < size * size; c++) out[at(c)] = Number(text[c]);
    return out;
  };
  return {
    type: "fillomino",
    fillominoRev: FILLOMINO_REV_AGREED,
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
  const facts = { mistakes: strokes, right: g.right, wrong: g.wrong, total: g.total, filled: decodeFillomino(body, p).filter(Boolean).length };
  const counts = { correctCount: g.right, errors: g.wrong, facts };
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
