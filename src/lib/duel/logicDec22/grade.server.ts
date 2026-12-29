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
import { decodeBulbs, decodeLampDots, lampCell } from "../lightUp";
import { bridgesProgress, bridgesWrongKeys } from "../bridges";
import { REEF_SCORE } from "./bridgesRules";
import { acceptedRects, decodeShikaku, shikakuHeightOf } from "../shikaku";
import { SHIKAKU_SCORE } from "./shikakuRules";
import { decodeNonoCells, decodeNonoCrossed, nonoCellsOf, nonoSizeOf, replayNonogram } from "../nonogram";
import { decodeSudoku } from "../logic";
import { gradeSudokuGrid } from "../logic.server";
import { BOX_SCORE } from "./boxRules";
import { dialsCorrect } from "../safe";
import { SAFE_SLIPS_SCORE, codesLeft, replaySlips } from "./safeRules";
import { MOSAIC_SCORE } from "./mosaicRules";
import { TRAIL_SCORE } from "./trailRules";
import { TRAIL_PER_TURN, trTurnsBack } from "../puzzlesB/trail";
import { trCorrectPrefix, trCorrectTiles, trDecode, trSquaresTakenBack } from "../trail";
import { LAMP_SCORE } from "./lampRules";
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
  const p = input.puzzle as { fullByS?: number; killerFullByS?: number };
  const fullByS = p.fullByS ?? p.killerFullByS ?? 0;
  return speedPoints(max, input.msLeft, input.limitMs, fullByS * 1000);
}

/** A clean finish: `max` less `per` a mistake; with no timeline the history is unknown and earns none. */
function clean(input: StandardInput, points: { speed: number; clean: number; per: number }, mistakes: number | null, facts: Record<string, unknown> = {}): StandardResult {
  const bonus = mistakes === null ? 0 : Math.max(0, points.clean - points.per * mistakes);
  return { finished: true, speed: speed(points.speed, input), bonus, measure: "clean", facts: { ...facts, mistakes, speedOf: points.speed, cleanOf: points.clean } };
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

/* ------------------------------------------------------------------ Lamplighter (lampRev 1) */

/**
 * The distinct squares that wrongly held a lamp. Free: a lamp turned on through its facings to a dot with no other square
 * touched in between (so a bracket's tap cycle to a dot costs nothing, nor an ordinary bulb's next tap).
 */
export function lampMistakes(p: Of<"lightup">, drafts: readonly { draft: string }[]): number {
  const answer = new Set((p.solution ?? []).map(lampCell));
  const boards = ["", ...drafts.map((d) => d.draft)].map((d) => ({
    lamps: new Map(decodeBulbs(d, p).map((l) => [lampCell(l), l])),
    dots: new Set(decodeLampDots(d)),
  }));
  const mark = (b: (typeof boards)[number], cell: number) => (b.dots.has(cell) ? "dot" : (b.lamps.get(cell) ?? "none"));
  /** The step from board i - 1 to i touched only `cell`. */
  const only = (i: number, cell: number) => {
    const [a, b] = [boards[i - 1]!, boards[i]!];
    return [...new Set([...a.lamps.keys(), ...b.lamps.keys(), ...a.dots, ...b.dots])].every((c) => c === cell || mark(a, c) === mark(b, c));
  };
  const wrong = new Set<number>();
  for (let i = 1; i < boards.length; i++)
    for (const cell of boards[i]!.lamps.keys()) {
      if (answer.has(cell) || wrong.has(cell) || boards[i - 1]!.lamps.has(cell)) continue;
      let k = i;
      while (k + 1 < boards.length && boards[k + 1]!.lamps.has(cell) && only(k + 1, cell)) k++;
      const free = k + 1 < boards.length && only(i, cell) && only(k + 1, cell) && boards[k + 1]!.dots.has(cell);
      if (!free) wrong.add(cell);
    }
  return wrong.size;
}

export const lampGame: StandardGame = {
  parts: (puzzle, draft) => {
    const p = puzzle as Of<"lightup">;
    const answer = new Set(p.solution ?? []);
    return decodeBulbs(draft, p).filter((l) => answer.has(l)).length;
  },
  grade(input, ctx) {
    const p = input.puzzle as Of<"lightup">;
    const s = LAMP_SCORE;
    if (input.graded.isCorrect) return clean(input, { speed: s.speed, clean: s.clean, per: s.perWrong }, input.drafts ? lampMistakes(p, input.drafts) : null);
    const answer = new Set(p.solution ?? []);
    const lamps = decodeBulbs(input.answer, p);
    const right = lamps.filter((l) => answer.has(l)).length;
    const other = lamps.length - right;
    const credit = (s.share * right) / answer.size + ctx.early(s.early / answer.size, right) - s.wrongOff * other;
    return { finished: false, credit, facts: { right, other } };
  },
};

/* ------------------------------------------------------------------ Trail (trailRev 1 and 2) */

/** `per` off the clean path for each of `count`: every square taken back (trailRev 1) or every time the player turns back (2). */
const trailGame = (per: number, count: typeof trSquaresTakenBack): StandardGame => ({
  parts: (puzzle, draft) => {
    const p = puzzle as Of<"trail">;
    return trCorrectTiles(p.givens, trDecode(draft, p.givens.length), p.solution ?? []);
  },
  grade(input, ctx) {
    const p = input.puzzle as Of<"trail">;
    const s = TRAIL_SCORE;
    const read = (d: string) => trDecode(d, p.givens.length);
    if (input.graded.isCorrect) {
      const back = input.drafts ? count(p.givens, input.drafts.map((d) => read(d.draft))) : null;
      return clean(input, { speed: s.speed, clean: s.clean, per }, back, { cleanPath: back === 0 });
    }
    // Progress as today: squares right less the wrong ones, or the right run from the start, whichever is more.
    const path = read(input.answer);
    const solution = p.solution ?? [];
    const toPlace = p.givens.filter((g) => g === null).length;
    const mine = (cells: readonly number[]) => cells.filter((c) => c >= 0 && p.givens[c] === null).length;
    const right = trCorrectTiles(p.givens, path, solution);
    const run = mine(path.slice(0, trCorrectPrefix(path, solution)));
    const share = Math.max(run, right - (mine(path) - right)) / toPlace;
    return { finished: false, credit: s.share * share + ctx.early(s.early / toPlace, right), facts: { tilesRight: right } };
  },
});
export const trailCrossingsGame = trailGame(TRAIL_SCORE.perSquare, trSquaresTakenBack);
export const trailTurnsGame = trailGame(TRAIL_PER_TURN, trTurnsBack);

/* ------------------------------------------------------------------ Island Link (bridgesRev 2) */

export const reefsGame: StandardGame = {
  parts: (puzzle, draft) => bridgesProgress(puzzle as Of<"bridges">, draft).right,
  grade(input, ctx) {
    const p = input.puzzle as Of<"bridges">;
    const s = REEF_SCORE;
    // Each wrong plank (its pair and its number) counts once, however it went and however often it was built.
    if (input.graded.isCorrect) return clean(input, { speed: s.speed, clean: s.clean, per: s.perWrong }, input.drafts ? new Set(input.drafts.flatMap((d) => bridgesWrongKeys(p, d.draft))).size : null);
    const { right, wrong, total } = bridgesProgress(p, input.answer);
    const credit = (s.share * (right - wrong)) / total + ctx.early(s.early / total, right);
    return { finished: false, credit, facts: { right, wrong } };
  },
};

/* ------------------------------------------------------------------ Shikaku (shikakuRev 1) */

/** A finish on the 30 + 20 split; an unfinished grid keeps the live game's credit (the page leaves it open). */
export const shikakuDeeperGame = (live: StandardGame): StandardGame => ({
  ...(live.parts ? { parts: live.parts } : {}),
  grade(input, ctx) {
    if (!input.graded.isCorrect) return live.grade(input, ctx);
    const p = input.puzzle as Of<"shikaku">;
    const s = SHIKAKU_SCORE;
    const key = (r: { r0: number; c0: number; r1: number; c1: number }) => `${r.r0},${r.c0},${r.r1},${r.c1}`;
    const right = new Set((p.solution ?? []).map(key));
    // Each different wrong rectangle the board ever held, however it went.
    const drawn = (draft: string) => acceptedRects(decodeShikaku(draft, p.size, shikakuHeightOf(p)), p.clues, p.size).map(key);
    const wrong = input.drafts ? new Set(input.drafts.flatMap((d) => drawn(d.draft).filter((r) => !right.has(r)))).size : null;
    return clean(input, { speed: s.speed, clean: s.clean, per: s.perWrong }, wrong);
  },
});

/* ------------------------------------------------------------------ Mosaic (mosaicRev 1) */

const mosaicFilled = (p: Of<"nonogram">, draft: string) => decodeNonoCells(draft, nonoSizeOf(p), nonoCellsOf(p));

export const mosaicDrawnGame: StandardGame = {
  parts: (puzzle, draft) => {
    const p = puzzle as Of<"nonogram">;
    return replayNonogram(p.pattern ?? [], mosaicFilled(p, draft)).correct;
  },
  grade(input, ctx) {
    const p = input.puzzle as Of<"nonogram">;
    const s = MOSAIC_SCORE;
    const pattern = p.pattern ?? [];
    if (input.graded.isCorrect) {
      // Free only when the very next tap crossed that square (an undone, cleared or reset fill stays a mistake).
      const lessOne = listLessOne((d) => mosaicFilled(p, d));
      const toCross = (cur: string, next: string, key: string) => decodeNonoCrossed(next) === Number(key) && lessOne(cur, next, key);
      const wrong = input.drafts ? leftWrongKeys(input.drafts, (d) => mosaicFilled(p, d).filter((c) => !pattern[c]).map(String), toCross) : null;
      return clean(input, { speed: s.speed, clean: s.clean, per: s.perWrong }, wrong);
    }
    const r = replayNonogram(pattern, mosaicFilled(p, input.answer));
    const credit = (s.share * r.correct) / Math.max(1, r.total) + ctx.early(s.early / Math.max(1, r.total), r.correct) - s.wrongOff * r.wrong;
    return { finished: false, credit, facts: { correct: r.correct, wrong: r.wrong } };
  },
};

/* ------------------------------------------------------------------ Box Six (sudokuRev 3) */

export const boxVariedGame: StandardGame = {
  parts: (puzzle, draft) => {
    const p = puzzle as Of<"sudoku">;
    return gradeSudokuGrid(p.givens, p.solution ?? [], draft).correct;
  },
  grade(input, ctx) {
    const p = input.puzzle as Of<"sudoku">;
    const s = BOX_SCORE;
    const solution = p.solution ?? [];
    if (input.graded.isCorrect) {
      const wrong = new Set<string>();
      for (const { draft } of input.drafts ?? [])
        decodeSudoku(draft).forEach((digit, cell) => {
          if (digit && !p.givens[cell] && digit !== solution[cell]) wrong.add(`${cell}:${digit}`);
        });
      return clean(input, { speed: s.speed, clean: s.clean, per: s.perWrong }, input.drafts ? wrong.size : null);
    }
    const v = gradeSudokuGrid(p.givens, solution, input.answer);
    const total = Math.max(1, v.total);
    const credit = (s.share * v.correct) / total + ctx.early(s.early / total, v.correct) - s.wrongOff * v.wrong;
    return { finished: false, credit, facts: { correct: v.correct, wrong: v.wrong } };
  },
};

/* ------------------------------------------------------------------ Safe Cracker (safeRev 1) */

export const safeSlipsGame: StandardGame = {
  parts: (puzzle, draft) => replaySlips(puzzle as Of<"safe">, draft).opened.length,
  grade(input) {
    const p = input.puzzle as Of<"safe">;
    const s = SAFE_SLIPS_SCORE;
    const run = replaySlips(p, input.answer);
    if (input.graded.isCorrect) {
      const openedOn = run.tries.length;
      const extras = run.extraKeys + openedOn - 1;
      const bonus = Math.max(0, s.clean - s.perExtra * extras);
      return { finished: true, speed: speed(s.speed, input), bonus, measure: "clean", facts: { openedOn, extraKeys: run.extraKeys, mistakes: extras, speedOf: s.speed, cleanOf: s.clean } };
    }
    const values = p.slipValues ?? [];
    const before = codesLeft(p, [], values);
    const after = codesLeft(p, run.opened, values);
    const removed = before > 1 ? 1 - Math.log(Math.max(1, after)) / Math.log(before) : 0;
    const right = run.settled ? dialsCorrect(run.dials ?? run.tries.at(-1) ?? [], p.combination ?? []) : 0;
    const credit = s.evidence * removed + (s.dials * right) / p.dialCount!;
    return { finished: false, credit, facts: { dialsRight: right, cluesOpened: run.opened.length } };
  },
};
