/**
 * The scoring standard's Number games (docs/scoring-standard.md, "Number decisions"), server only. Each grade starts
 * from the game's own grade (grade.ts) and re-derives what it needs from the answer with the game's own helpers;
 * history (wrong numbers entered, tiles undone) comes from the draft timeline. Tenfall scores in its sim (tenRev 5).
 */
import { equationVerdict } from "../operatorGaps";
import { CHECKOUT_BULL, gradeCheckoutStages, splitCheckoutRound, decodeCheckoutDarts, checkoutBigFinish } from "../checkout";
import { CHECKOUT_WEDGES_EARLY, CHECKOUT_WEDGES_SPEED, CHECKOUT_WEDGES_TARGET, checkoutBustPoints, checkoutFewestPoints, checkoutWedgesDealt, replayCheckoutLog } from "../checkoutWedges";
import { PYRAMID_PAIR_CHECKS, PYRAMID_PAIR_EACH, PYRAMID_PAIR_SHARE, PYRAMID_PAIR_SPEED, pyramidPairsDealt, pyramidPairsRight, replayPyramidPairs } from "../pyramidPairs";
import { BALANCE_SHARED_EARLY, BALANCE_SHARED_PAR, BALANCE_SHARED_SHARE, BALANCE_SHARED_SPEED, balanceSharedDealt, balanceSharedLevel, balanceSharedPar, replayBalanceShared } from "../balanceShared";
import { checkoutBust } from "../numberOverhaul";
import { decodeBalance, balanceScalesSolved } from "../balance";
import { gradeMeasureBoards } from "../measure";
import { measureBoardOut } from "../gameReviewNov15";
import { balancePlaceLimits, equationTryLimit, measureMoveLimits, splitCountSuffix } from "../moveLimits";
import { exactTilesUsed } from "../numberDepth.server";
import { npComplete, npCorrectCells, npDecode, npDecodeRound } from "../numberPyramid";
import { decodeNumline, gradeNumlineItems } from "../numline";
import { equationStageCorrect, splitStages } from "../stagedRounds";
import { decodeSteps, hasSolutionWithAtMostFourTiles, replayTargetSteps, solveTarget } from "../target";
import { TRAIL_UNDO_COST, trailUndoEach } from "../logicOverhaul2";
import { byStamp, trailCrossingsGame, trailTurnsGame } from "../logicDec22/grade.server";
import { TRAIL_REV_CROSSINGS } from "../logicDec22/trailRules";
import { usesPuzzlesB } from "../puzzlesB";
import { trCorrectPrefix, trCorrectTiles, trDecode } from "../trail";
import type {
  BalancePuzzleData,
  CheckoutPuzzleData,
  EquationPuzzleData,
  MeasurePuzzleData,
  NumberPyramidPuzzleData,
  NumlinePuzzleData,
  TargetNumberPuzzleData,
  TrailPuzzleData,
  PuzzleType,
} from "../types";
import { EXACT_ROUNDS_PAR, EXACT_ROUNDS_SPEED, exactRoundsDealt } from "../exactParRounds";
import type { StandardContext, StandardGame, StandardInput, StandardResult } from "./grade.server";
import { PARTIAL_SHARE_POINTS, usesPartialCredit } from "../partialCredit";
import { solverShare } from "../puzzleProgress";
import { pyramidPartialCredit, usesPyramidPartial } from "../pyramidPartial";
import { ballparkBullPoints } from "../ballparkBullseyes";
import { ballparkNamesDealt } from "../ballparkNames";
import { BALLPARK_LINES_BAND, BALLPARK_LINES_EARLY, BALLPARK_LINES_FULL_BY_S, BALLPARK_LINES_ITEM, BALLPARK_LINES_SPEED, ballparkLinesDealt } from "../ballparkLines";
import { roundFinishOnce } from "../numberGameplay";
import { splitTargetRounds, targetRoundPuzzle, targetRoundsDone, targetRoundsOf, usesTargetRounds } from "../targetRounds";
import {
  BALLPARK_STD_BULL_MAX,
  BALLPARK_STD_BULLSEYE,
  BALLPARK_STD_EARLY,
  BALLPARK_STD_FULL,
  BALLPARK_STD_ITEM,
  BALLPARK_STD_WILD,
  BALLPARK_STD_ZERO,
  CHECKOUT_STD_BIG,
  CHECKOUT_STD_BOARD,
  CHECKOUT_STD_EARLY,
  CHECKOUT_STD_FEWEST,
  EXACT_STD_ELEGANCE,
  EXACT_STD_ELEGANCE_PER,
  NUMBER_CLEAN_EACH,
  NUMBER_PART_EARLY,
  NUMBER_PART_POINTS,
  NUMBER_SHARE_EARLY,
  NUMBER_SHARE_POINTS,
  NUMBER_STANDARD,
  ballparkAccuracy,
  checkoutBigBoards,
  exactCloseCredit,
  isStdBullseye,
} from "./number";
import { STANDARD_FINISH, cleanPoints, earlyPoints, parPoints, speedPoints } from "./shape";
import { EXACT_PAR_BONUS, EXACT_PAR_SPEED, closestExactResult, ballparkBands, exactParDealt, exactParOf, exactStepsToHit } from "../numberRedesign";
import { storedLevelFullByS } from "./plLevelSpeed";
import { storedFullByS } from "./levelSpeed";

function speedFor(type: keyof typeof NUMBER_STANDARD, msLeft: number, limitMs: number, fullByS?: number): number {
  const g = NUMBER_STANDARD[type]!;
  return speedPoints(g.speed, msLeft, limitMs, (fullByS ?? g.fullByS) * 1000);
}

export { storedFullByS } from "./levelSpeed";

/* ------------------------------------------------------------------ Exact */

const minTilesCache = new Map<string, number>();

/** The fewest starting numbers any exact answer needs (6 when none is found with fewer). */
export function exactMinTiles(tiles: readonly number[], target: number): number {
  const key = `${tiles.join(",")}>${target}`;
  const hit = minTilesCache.get(key);
  if (hit !== undefined) return hit;
  let min = tiles.length;
  if (hasSolutionWithAtMostFourTiles([...tiles], target)) {
    outer: for (let k = 1; k <= 4; k++) for (const subset of subsets(tiles.length, k)) if (solveTarget(subset.map((i) => tiles[i]!), target)) { min = k; break outer; }
  } else {
    // No answer from four or fewer: any answer from five of the tiles uses all five.
    for (const subset of subsets(tiles.length, 5)) if (solveTarget(subset.map((i) => tiles[i]!), target)) { min = 5; break; }
  }
  if (minTilesCache.size > 512) minTilesCache.clear();
  minTilesCache.set(key, min);
  return min;
}

function subsets(n: number, k: number): number[][] {
  const out: number[][] = [];
  const pick: number[] = [];
  const rec = (start: number) => {
    if (pick.length === k) return void out.push([...pick]);
    for (let i = start; i < n; i++) {
      pick.push(i);
      rec(i + 1);
      pick.pop();
    }
  };
  rec(0);
  return out;
}

/** The closest any number the player made (any step's result, over every prefix of the steps) came to the target. */
export function exactBestDistance(puzzle: TargetNumberPuzzleData, answer: string): number | null {
  const replay = replayTargetSteps(puzzle.tiles, puzzle.target, decodeSteps(answer));
  const best = closestExactResult(replay.steps, puzzle.target);
  return best === null ? null : Math.abs(best - puzzle.target);
}

const neededCache = new Map<string, number>();

/** The fewest numbers of `pool` an exact answer needs (Infinity when none reaches the target). */
export function exactNumbersNeeded(pool: readonly number[], target: number): number {
  const key = `${[...pool].sort((a, b) => a - b).join(",")}>${target}`;
  const hit = neededCache.get(key);
  if (hit !== undefined) return hit;
  let need = Infinity;
  outer: for (let k = 1; k <= pool.length; k++) for (const subset of subsets(pool.length, k)) if (solveTarget(subset.map((i) => pool[i]!), target)) { need = k; break outer; }
  if (neededCache.size > 2048) neededCache.clear();
  neededCache.set(key, need);
  return need;
}

/**
 * Exact depthRev 4 (partial-credit fixes, partialCredit.ts): the share of a solution built, 0–1. Each step that merges
 * two numbers a solution needs brings the count of numbers still needed one closer to one; the share is the best of
 * the steps on the board (a later step that leaves the target out of reach never takes it back), against the start's
 * count, less one for each step on the board that brought it no closer (the solver games' waste). A solution of five
 * numbers is four steps, so each step down one is a quarter.
 */
export function exactBuildShare(puzzle: TargetNumberPuzzleData, answer: string): number {
  const steps = decodeSteps(answer);
  const start = exactNumbersNeeded(puzzle.tiles, puzzle.target);
  if (!Number.isFinite(start) || start < 2) return 0;
  let best = start;
  let made = 0;
  for (let k = 1; k <= steps.length; k++) {
    const replay = replayTargetSteps(puzzle.tiles, puzzle.target, steps.slice(0, k));
    if (replay.steps.length < k) break;
    made = k;
    best = Math.min(best, exactNumbersNeeded(replay.pool, puzzle.target));
  }
  // Each step on the board that brought the target no closer cancels one that did (random chains earn about 0).
  return solverShare(start - 1, start - best, made, 1);
}

/**
 * The Number redesign's Exact finish (numberRedesign.ts, exactParRev 1): speed up to EXACT_PAR_SPEED and the par bonus,
 * EXACT_PAR_BONUS at par or fewer steps falling evenly to 0 at twice par, averaged over the targets.
 */
function exactParFinish(p: TargetNumberPuzzleData, parts: readonly string[], msLeft: number, limitMs: number) {
  const rounds = targetRoundsOf(p);
  const steps = rounds.map((r, i) => exactStepsToHit(r.tiles, r.target, parts[i] ?? ""));
  const pars = rounds.map((_, i) => exactParOf(p, i));
  if (exactRoundsDealt(p)) {
    // exactParRev 2 (exactParRounds.ts): the round's steps in total against its pars in total, rounded once.
    const used = steps.reduce<number>((sum, n) => sum + (n ?? Infinity), 0);
    const par = pars.reduce<number>((sum, n) => sum + (n ?? 0), 0);
    const time = speedPoints(EXACT_ROUNDS_SPEED, msLeft, limitMs, storedFullByS(p)! * 1000);
    const made = roundFinishOnce({ speed: time, bonus: parPoints(EXACT_ROUNDS_PAR, used, par) }, used <= par && time >= EXACT_ROUNDS_SPEED);
    return { finished: true as const, ...made, measure: "par", facts: { ...(rounds.length > 1 ? { targets: rounds.length } : {}), steps, pars, tilesUsed: used + rounds.length, minTiles: par + rounds.length } };
  }
  const bonus = steps.reduce<number>((sum, used, i) => sum + (used === null || pars[i] === null ? 0 : parPoints(EXACT_PAR_BONUS, used, pars[i]!)), 0) / rounds.length;
  const fullByS = storedFullByS(p) ?? NUMBER_STANDARD.target!.fullByS;
  const speed = speedPoints(EXACT_PAR_SPEED, msLeft, limitMs, fullByS * 1000);
  return { finished: true as const, speed, bonus, measure: "par", facts: { ...(rounds.length > 1 ? { targets: rounds.length } : {}), steps, pars } };
}

/**
 * D2 (22 Nov 2026, targetRounds.ts): a round of targets in a row. A finish is 150 + speed (the round's own "full by" time)
 * + elegance averaged over the targets (each target's 15, less 5 a number past its fewest); unfinished is 130 × (the
 * targets hit + the share of the current one) ÷ the targets, the current one's share the better of the solution built
 * and the closeness curve (each ÷ 130), so a later target never pays before the ones before it.
 */
function gradeTargetRounds(p: TargetNumberPuzzleData, answer: string, isCorrect: boolean, msLeft: number, limitMs: number) {
  const rounds = targetRoundsOf(p);
  const parts = splitTargetRounds(answer, rounds.length);
  const done = targetRoundsDone(p, answer);
  if (isCorrect && exactParDealt(p)) return exactParFinish(p, parts, msLeft, limitMs);
  if (isCorrect) {
    const used = rounds.map((_, i) => exactTilesUsed(targetRoundPuzzle(p, i), parts[i] ?? ""));
    const min = rounds.map((r) => exactMinTiles(r.tiles, r.target));
    const elegance = used.reduce<number>((sum, u, i) => sum + (u === null ? 0 : cleanPoints(EXACT_STD_ELEGANCE, EXACT_STD_ELEGANCE_PER, u - min[i]!)), 0) / rounds.length;
    return { finished: true as const, speed: speedFor("target", msLeft, limitMs, storedFullByS(p)), bonus: elegance, measure: "elegance", facts: { targets: rounds.length, tilesUsed: used, minTiles: min } };
  }
  const current = targetRoundPuzzle(p, done);
  const share = Math.min(0.99, Math.max(exactBuildShare(current, parts[done] ?? ""), exactCloseCredit(exactBestDistance(current, parts[done] ?? "")) / PARTIAL_SHARE_POINTS));
  return { finished: false as const, credit: (PARTIAL_SHARE_POINTS * (done + share)) / rounds.length, facts: { targets: rounds.length, targetsDone: done, bestDistance: exactBestDistance(current, parts[done] ?? "") } };
}

const exact: StandardGame = {
  grade({ puzzle, answer, graded, msLeft, limitMs }) {
    const p = puzzle as TargetNumberPuzzleData;
    if (usesTargetRounds(p)) return gradeTargetRounds(p, answer, graded.isCorrect, msLeft, limitMs);
    if (graded.isCorrect && exactParDealt(p)) return exactParFinish(p, [answer], msLeft, limitMs);
    if (graded.isCorrect) {
      const used = exactTilesUsed(p, answer);
      const min = exactMinTiles(p.tiles, p.target);
      const elegance = used === null ? 0 : cleanPoints(EXACT_STD_ELEGANCE, EXACT_STD_ELEGANCE_PER, used - min);
      return { finished: true, speed: speedFor("target", msLeft, limitMs, storedFullByS(puzzle)), bonus: elegance, measure: "elegance", facts: { tilesUsed: used, minTiles: min } };
    }
    const best = exactBestDistance(p, answer);
    if (usesPartialCredit(p)) {
      // The solution built so far or the closeness curve, whichever pays more.
      const share = exactBuildShare(p, answer);
      const close = exactCloseCredit(best);
      const built = PARTIAL_SHARE_POINTS * share;
      const paidBy = built <= 0 && close <= 0 ? null : built >= close ? "built" : "close";
      return { finished: false, credit: Math.max(close, built), facts: { bestDistance: best, built: Math.round(share * 100), ...(paidBy ? { paidBy } : {}) } };
    }
    return { finished: false, credit: exactCloseCredit(best), facts: { bestDistance: best } };
  },
};

/* ------------------------------------------------------------------ Operator */

function equationVerdicts(puzzle: EquationPuzzleData, answer: string): { correct: boolean[]; tries: number[] } {
  const tryLimit = equationTryLimit(puzzle);
  const { body, counts: tries } = tryLimit !== null ? splitCountSuffix(answer) : { body: answer, counts: [] as number[] };
  const parts = splitStages(body, puzzle.stages.length);
  // gapsRev 1 (operatorGaps.ts): any fill of the gaps that makes the equation true counts.
  const correct = puzzle.stages.map((_stage, i) => equationVerdict(puzzle, i, parts[i] ?? "") && (tryLimit === null || (tries[i] ?? 0) <= tryLimit));
  return { correct, tries };
}

const operator: StandardGame = {
  parts: (puzzle, draft) => equationVerdicts(puzzle as EquationPuzzleData, draft).correct.filter(Boolean).length,
  grade({ puzzle, answer, graded, msLeft, limitMs }, ctx) {
    const { correct, tries } = equationVerdicts(puzzle as EquationPuzzleData, answer);
    const right = correct.filter(Boolean).length;
    // Solved without a wrong attempt: the equation's one full set of signs was right (its only try).
    const clean = correct.filter((ok, i) => ok && (tries[i] ?? 0) <= 1).length;
    const cleanPts = Math.min(NUMBER_STANDARD.equation!.bonus, NUMBER_CLEAN_EACH * clean);
    const facts = { equationsRight: right, cleanEquations: clean };
    if (graded.isCorrect) return { finished: true, speed: speedFor("equation", msLeft, limitMs, storedFullByS(puzzle)), bonus: cleanPts, measure: "clean", facts };
    return { finished: false, credit: NUMBER_PART_POINTS * right + ctx.early(NUMBER_PART_EARLY, right) + cleanPts, facts };
  },
};

/* ------------------------------------------------------------------ Counterweight */

function balanceVerdicts(puzzle: BalancePuzzleData, answer: string): { balanced: boolean[]; hangs: number[] } {
  const placeLimits = balancePlaceLimits(puzzle);
  const { body, counts: hangs } = placeLimits ? splitCountSuffix(answer) : { body: answer, counts: [] as number[] };
  const placements = decodeBalance(body, puzzle.scales);
  const balanced = balanceScalesSolved(puzzle.scales, placements).map((ok, s) => ok && (!placeLimits || (hangs[s] ?? 0) <= (placeLimits[s] ?? 0)));
  return { balanced, hangs };
}

const counterweight: StandardGame = {
  parts: (puzzle, draft) => (balanceSharedDealt(puzzle) ? balanceSharedLevel(replayBalanceShared(puzzle, draft)) : balanceVerdicts(puzzle as BalancePuzzleData, draft).balanced.filter(Boolean).length),
  grade({ puzzle, answer, graded, msLeft, limitMs }, ctx) {
    if (balanceSharedDealt(puzzle)) {
      // balanceRev 6 (balanceShared.ts): 30 for speed, 20 for par hangs over every group, rounded once.
      const run = replayBalanceShared(puzzle, answer);
      const level = balanceSharedLevel(run);
      const used = run.hangs.reduce((a, b) => a + b, 0);
      const par = balanceSharedPar(puzzle);
      const total = puzzle.scales.length;
      if (!graded.isCorrect) return { finished: false, credit: (BALANCE_SHARED_SHARE * level) / total + ctx.early(BALANCE_SHARED_EARLY / total, level), facts: { scalesBalanced: level, groupsSecured: run.secured } };
      const time = speedPoints(BALANCE_SHARED_SPEED, msLeft, limitMs, storedFullByS(puzzle)! * 1000);
      return { finished: true, ...roundFinishOnce({ speed: time, bonus: parPoints(BALANCE_SHARED_PAR, used, par) }, time >= BALANCE_SHARED_SPEED && used <= par), measure: "par", facts: { hangsUsed: used, parHangs: par, groupsSecured: run.secured, speedMax: BALANCE_SHARED_SPEED } };
    }
    const p = puzzle as BalancePuzzleData;
    const { balanced, hangs } = balanceVerdicts(p, answer);
    const scales = balanced.filter(Boolean).length;
    if (graded.isCorrect) {
      // Par hangs: every tray weight hung once (the fewest hangs a scale can take), over the four scales together.
      const par = p.scales.reduce((sum, scale) => sum + scale.tray.length, 0);
      const used = p.scales.reduce((sum, scale, s) => sum + Math.max(scale.tray.length, hangs[s] ?? 0), 0);
      return { finished: true, speed: speedFor("balance", msLeft, limitMs, storedFullByS(puzzle)), bonus: parPoints(NUMBER_STANDARD.balance!.bonus, used, par), measure: "par", facts: { hangsUsed: used, parHangs: par } };
    }
    return { finished: false, credit: NUMBER_PART_POINTS * scales + ctx.early(NUMBER_PART_EARLY, scales), facts: { scalesBalanced: scales } };
  },
};

/* ------------------------------------------------------------------ Integer Pyramid */

interface PyramidBoard {
  complete: boolean;
  correct: number;
  empty: number;
}

function pyramidBoards(puzzle: NumberPyramidPuzzleData, answer: string): PyramidBoard[] {
  const decoded = npDecodeRound(answer);
  return puzzle.pyramids.map((board, i) => {
    const placements = npDecode(decoded.boards[i] ?? "", board.givens, board.tray.length);
    return {
      complete: npComplete(board.givens, board.tray, placements, board.rows),
      correct: npCorrectCells(board.givens, board.tray, puzzle.solutions?.[i] ?? [], placements),
      empty: board.givens.filter((g) => g == null).length,
    };
  });
}

/** The pyramids that ever held a wrong number (a tile whose value is not the cell's), from the drafts. */
function pyramidsEverWrong(puzzle: NumberPyramidPuzzleData, drafts: readonly { draft: string }[]): boolean[] {
  const wrong = puzzle.pyramids.map(() => false);
  for (const { draft } of drafts) {
    const decoded = npDecodeRound(draft);
    puzzle.pyramids.forEach((board, i) => {
      if (wrong[i]) return;
      const solution = puzzle.solutions?.[i] ?? [];
      const placements = npDecode(decoded.boards[i] ?? "", board.givens, board.tray.length);
      for (const [cell, tray] of Object.entries(placements)) if (board.tray[tray] !== solution[Number(cell)]) wrong[i] = true;
    });
  }
  return wrong;
}

const pyramid: StandardGame = {
  parts: (puzzle, draft) => pyramidPairsDealt(puzzle) ? replayPyramidPairs(puzzle, draft).passed : pyramidBoards(puzzle as NumberPyramidPuzzleData, draft).filter((b) => b.complete).length,
  grade({ puzzle, answer, graded, msLeft, limitMs, drafts }, ctx) {
    if (pyramidPairsDealt(puzzle)) {
      // depthRev 4 (pyramidPairs.ts): 30 for speed, 20 less 5 a failed Check; unfinished, 130 x the stones standing right.
      const run = replayPyramidPairs(puzzle, answer);
      const { right, total } = pyramidPairsRight(puzzle, run);
      const failed = run.failed.reduce((a, b) => a + b, 0);
      const facts = { pyramidsDone: run.passed * 2, cleanPyramids: run.failed.filter((n, i) => i < run.passed && !n).length * 2, failedChecks: failed, speedMax: PYRAMID_PAIR_SPEED };
      if (!graded.isCorrect) return { finished: false, credit: total ? (PYRAMID_PAIR_SHARE * right) / total : 0, facts: { ...facts, stonesRight: right, stones: total } };
      const time = speedPoints(PYRAMID_PAIR_SPEED, msLeft, limitMs, storedFullByS(puzzle)! * 1000);
      return { finished: true, ...roundFinishOnce({ speed: time, bonus: Math.max(0, PYRAMID_PAIR_CHECKS - PYRAMID_PAIR_EACH * failed) }, time >= PYRAMID_PAIR_SPEED && !failed), measure: "clean", facts };
    }
    const p = puzzle as NumberPyramidPuzzleData;
    const boards = pyramidBoards(p, answer);
    const done = boards.filter((b) => b.complete).length;
    // No timeline, no history: the clean bonus needs it (0 without).
    const everWrong = drafts ? pyramidsEverWrong(p, drafts) : boards.map(() => true);
    const clean = boards.filter((b, i) => b.complete && !everWrong[i]).length;
    // The clean bonus's share a pyramid: 10 ÷ the pyramids (D2, 22 Nov 2026: Easy's and Expert's three pyramids can take
    // all 10); exactly NUMBER_CLEAN_EACH (2.5) on every four-pyramid round, as before.
    const cleanEach = p.pyramids.length === 4 ? NUMBER_CLEAN_EACH : NUMBER_STANDARD.numpyramid!.bonus / Math.max(1, p.pyramids.length);
    const cleanPts = Math.min(NUMBER_STANDARD.numpyramid!.bonus, cleanEach * clean);
    const facts = { pyramidsDone: done, cleanPyramids: clean };
    if (graded.isCorrect) return { finished: true, speed: speedFor("numpyramid", msLeft, limitMs, storedFullByS(puzzle)), bonus: cleanPts, measure: "clean", facts };
    // depthRev 3 (pyramidPartial.ts, D2): 130 × the stones placed correctly ÷ the round's stones, no extras.
    if (usesPyramidPartial(p)) {
      const partial = pyramidPartialCredit(boards);
      return { finished: false, credit: partial.credit, facts: { pyramidsDone: done, stonesRight: partial.right, stones: partial.stones } };
    }
    // The current pyramid is the first unfinished one (they are played in order), as rev 1 reads it.
    const current = boards.find((b) => !b.complete);
    const share = current && current.empty > 0 ? Math.min(0.99, Math.min(current.correct, current.empty) / current.empty) : 0;
    const credit = (NUMBER_SHARE_POINTS * (done + share)) / Math.max(1, p.pyramids.length) + ctx.early(NUMBER_SHARE_EARLY / Math.max(1, p.pyramids.length), done) + cleanPts;
    return { finished: false, credit, facts };
  },
};

/* ------------------------------------------------------------------ Trail */

function trailPath(puzzle: TrailPuzzleData, draft: string): number[] {
  return trDecode(draft, puzzle.givens.length);
}

/** True when some placed tile was later taken back (a draft's tile not where the next draft has it). */
function trailEverUndone(puzzle: TrailPuzzleData, drafts: readonly { draft: string }[]): boolean {
  let prev: number[] = [];
  for (const { draft } of drafts) {
    const path = trailPath(puzzle, draft);
    for (let i = 0; i < prev.length; i++) {
      const cell = prev[i]!;
      if (cell >= 0 && puzzle.givens[cell] === null && path[i] !== cell) return true;
    }
    prev = path;
  }
  return false;
}

/**
 * Trail depthRev 3 (the Logic overhaul, 15 Nov 2026): how many changes took a placed tile back (an Undo, a step back,
 * a drag back over several tiles in one change, a Reset: each one undo).
 */
function trailUndos(puzzle: TrailPuzzleData, drafts: readonly { draft: string }[]): number {
  let prev: number[] = [];
  let undos = 0;
  for (const { draft } of drafts) {
    const path = trailPath(puzzle, draft);
    for (let i = 0; i < prev.length; i++) {
      const cell = prev[i]!;
      if (cell >= 0 && puzzle.givens[cell] === null && path[i] !== cell) {
        undos++;
        break;
      }
    }
    prev = path;
  }
  return undos;
}

const trail: StandardGame = {
  parts: (puzzle, draft) => {
    const p = puzzle as TrailPuzzleData;
    return trCorrectTiles(p.givens, trailPath(p, draft), p.solution ?? []);
  },
  grade({ puzzle, answer, graded, msLeft, limitMs, drafts }, ctx) {
    const p = puzzle as TrailPuzzleData;
    const path = trailPath(p, answer);
    const solution = p.solution ?? [];
    const right = trCorrectTiles(p.givens, path, solution);
    if (graded.isCorrect && trailUndoEach(p)) {
      // depthRev 3: 2.5 off the clean bonus an undo (no timeline, no clean bonus, as before).
      const undos = drafts ? trailUndos(p, drafts) : null;
      const bonus = undos === null ? 0 : cleanPoints(NUMBER_STANDARD.trail!.bonus, TRAIL_UNDO_COST, undos);
      return { finished: true, speed: speedFor("trail", msLeft, limitMs, storedLevelFullByS(p) ?? undefined), bonus, measure: "clean", facts: { cleanPath: undos === 0, undos } };
    }
    if (graded.isCorrect) {
      const undone = drafts ? trailEverUndone(p, drafts) : true;
      return { finished: true, speed: speedFor("trail", msLeft, limitMs, storedLevelFullByS(p) ?? undefined), bonus: undone ? 0 : NUMBER_STANDARD.trail!.bonus, measure: "clean", facts: { cleanPath: !undone } };
    }
    // Tiles in their right square, less the wrong ones (today's cost), or the right run from the start, whichever is more.
    const toPlace = p.givens.filter((g) => g === null).length;
    const prefix = trCorrectPrefix(path, solution);
    const inPrefix = path.slice(0, prefix).filter((cell) => cell >= 0 && p.givens[cell] === null).length;
    const placed = path.filter((cell, i) => cell >= 0 && p.givens[cell] === null && i < p.givens.length).length;
    const share = toPlace > 0 ? Math.max(inPrefix, right - (placed - right)) / toPlace : 0;
    const credit = NUMBER_SHARE_POINTS * share + ctx.early(NUMBER_SHARE_EARLY / Math.max(1, toPlace), right);
    return { finished: false, credit, facts: { tilesRight: right } };
  },
};

/* ------------------------------------------------------------------ Brimful */

function measureResults(puzzle: MeasurePuzzleData, answer: string) {
  return gradeMeasureBoards(puzzle.boards, puzzle.minMoves ?? [], answer, measureMoveLimits(puzzle), measureBoardOut(puzzle));
}

const brimful: StandardGame = {
  parts: (puzzle, draft) => measureResults(puzzle as MeasurePuzzleData, draft).filter((r) => r.solved).length,
  grade({ puzzle, answer, graded, msLeft, limitMs }, ctx) {
    const p = puzzle as MeasurePuzzleData;
    const results = measureResults(p, answer);
    const solved = results.filter((r) => r.solved).length;
    if (graded.isCorrect) {
      // Par pours over the four puzzles together: total actions against the total of their par (their fewest).
      const par = results.reduce((sum, r, i) => sum + (p.par?.[i] ?? r.minMoves), 0);
      const used = results.reduce((sum, r) => sum + r.moves, 0);
      return { finished: true, speed: speedFor("measure", msLeft, limitMs, storedFullByS(puzzle)), bonus: parPoints(NUMBER_STANDARD.measure!.bonus, used, par), measure: "par", facts: { pours: used, parPours: par } };
    }
    return { finished: false, credit: NUMBER_PART_POINTS * solved + ctx.early(NUMBER_PART_EARLY, solved), facts: { puzzlesSolved: solved } };
  },
};

/* ------------------------------------------------------------------ Checkout */

/** Big-finish points: the boards that pay share CHECKOUT_STD_BIG evenly; each solved on a big finish earns its share. */
export function checkoutBigPoints(puzzle: CheckoutPuzzleData, answer: string, solved: readonly boolean[]): { points: number; big: number; boards: number } {
  const eligible = checkoutBigBoards(puzzle.stages);
  const boards = eligible.filter(Boolean).length;
  if (!boards) return { points: 0, big: 0, boards: 0 };
  const parts = splitCheckoutRound(answer);
  let big = 0;
  puzzle.stages.forEach((stage, i) => {
    if (!eligible[i] || !solved[i]) return;
    const darts = decodeCheckoutDarts(parts[i] ?? "", stage.maxDarts);
    if (checkoutBigFinish(stage, darts[darts.length - 1])) big++;
  });
  return { points: (CHECKOUT_STD_BIG * big) / boards, big, boards };
}

const checkout: StandardGame = {
  parts: (puzzle, draft) => {
    const p = puzzle as CheckoutPuzzleData;
    if (checkoutWedgesDealt(p)) return replayCheckoutLog(p, draft).best;
    return gradeCheckoutStages(p.stages, p.minDarts ?? [], draft, checkoutBust(p)).filter((r) => r.solved).length;
  },
  grade({ puzzle, answer, graded, msLeft, limitMs }, ctx) {
    const p = puzzle as CheckoutPuzzleData;
    if (checkoutWedgesDealt(p)) {
      // checkoutRev 5 (checkoutWedges.ts): 30 for speed, 15 for the round's fewest darts, 5 less 2½ a bust, rounded once.
      const run = replayCheckoutLog(p, answer);
      const min = (p.minDarts ?? []).reduce((a, b) => a + b, 0);
      // A big finish is one on the inner bull; the "Big fish" challenge asks for one.
      const facts = { boardsSolved: run.best, darts: run.thrown, fewestDarts: min, busts: run.busts, bigBoards: 1, bigFinishes: run.outs.filter((o) => o[o.length - 1]!.wedge === CHECKOUT_BULL).length };
      if (!graded.isCorrect) return { finished: false, credit: CHECKOUT_WEDGES_TARGET * run.best + ctx.early(CHECKOUT_WEDGES_EARLY, run.best), facts };
      const time = speedPoints(CHECKOUT_WEDGES_SPEED, msLeft, limitMs, storedFullByS(puzzle)! * 1000);
      const bonus = checkoutFewestPoints(run.thrown, min) + checkoutBustPoints(run.busts);
      return { finished: true, ...roundFinishOnce({ speed: time, bonus }, time >= CHECKOUT_WEDGES_SPEED && run.thrown <= min && run.busts === 0), measure: "bonus", facts };
    }
    const results = gradeCheckoutStages(p.stages, p.minDarts ?? [], answer, checkoutBust(p));
    const solved = results.map((r) => r.solved);
    const count = solved.filter(Boolean).length;
    // A big finish is earned board by board, so it counts towards an unfinished score too.
    const big = checkoutBigPoints(p, answer, solved);
    const facts = { boardsSolved: count, bigFinishes: big.big, bigBoards: big.boards };
    if (graded.isCorrect) {
      const min = results.reduce((sum, r) => sum + r.minDarts, 0);
      const darts = results.reduce((sum, r) => sum + r.darts, 0);
      const fewest = parPoints(CHECKOUT_STD_FEWEST, darts, min);
      return { finished: true, speed: speedFor("checkout", msLeft, limitMs, storedFullByS(puzzle)), bonus: fewest + big.points, measure: "bonus", facts: { ...facts, darts, fewestDarts: min } };
    }
    return { finished: false, credit: CHECKOUT_STD_BOARD * count + ctx.early(CHECKOUT_STD_EARLY, count) + big.points, facts };
  },
};

/* ------------------------------------------------------------------ Ballpark */

/**
 * ballparkRev 2 (ballparkLines.ts): 150 and the speed points times the mean accuracy, and the share of the numbers
 * inside the full-credit band. No bullseyes and no cost for a wild guess (still counted, for the practice challenges).
 */
function gradeBallparkLines({ puzzle, answer, graded, msLeft, limitMs }: StandardInput, ctx: StandardContext): StandardResult {
  const p = puzzle as NumlinePuzzleData;
  const results = gradeNumlineItems(p.stages, p.values ?? [], answer, p.numlineRev, p.numberClockRev);
  const total = Math.max(1, results.length);
  const bands = ballparkBands(p, { full: BALLPARK_STD_FULL, zero: BALLPARK_STD_ZERO, bullseye: BALLPARK_STD_BULLSEYE });
  const acc = results.map((r) => (r.placed ? ballparkAccuracy(r.error, bands) : 0));
  const sum = acc.reduce((a, b) => a + b, 0);
  const average = sum / total;
  const within = acc.filter((a) => a === 1).length;
  // ballparkRev 3's names are right or wrong, so only the numbers placed have a distance.
  const errors = results.flatMap((r) => (r.placed && r.error !== null && !r.named ? [r.error] : []));
  const names = results.filter((r) => r.named);
  const facts = {
    accuracy: Math.round(average * 1000) / 1000,
    withinFull: within,
    fullBand: bands.full,
    ...(ballparkNamesDealt(p) ? { named: names.filter((r) => r.error === 0).length, wrongNames: names.filter((r) => r.error !== 0).length } : {}),
    wild: results.filter((r) => r.placed && !r.named && r.error !== null && r.error >= BALLPARK_STD_WILD).length,
    averageError: errors.length ? Math.round((errors.reduce((a, b) => a + b, 0) / errors.length) * 10_000) / 10_000 : null,
  };
  if (graded.isCorrect) {
    const speed = speedPoints(BALLPARK_LINES_SPEED, msLeft, limitMs, (storedFullByS(p) ?? BALLPARK_LINES_FULL_BY_S) * 1000);
    const full = within === total && speed >= BALLPARK_LINES_SPEED;
    const parts = roundFinishOnce({ base: STANDARD_FINISH * average, speed: speed * average, bonus: (BALLPARK_LINES_BAND * within) / total }, full);
    return { finished: true, ...parts, measure: "consistency", facts };
  }
  const placed = results.filter((r) => r.placed).length;
  const early = ctx.partTimes(placed).reduce<number>((e, t, k) => e + earlyPoints((BALLPARK_LINES_EARLY / total) * (acc[k] ?? 0), [t], limitMs), 0);
  return { finished: false, credit: BALLPARK_LINES_ITEM * sum + early, facts };
}

const ballpark: StandardGame = {
  parts: (_puzzle, draft) => decodeNumline(draft).length,
  grade(input, ctx) {
    const { puzzle, answer, graded, msLeft, limitMs } = input;
    if (ballparkLinesDealt(puzzle)) return gradeBallparkLines(input, ctx);
    const p = puzzle as NumlinePuzzleData;
    const results = gradeNumlineItems(p.stages, p.values ?? [], answer, p.numlineRev, p.numberClockRev);
    const total = Math.max(1, results.length);
    // The Number redesign (ballparkRev 1): wider bands, full within 3 %, nothing at 20 %, a bullseye within 1.5 %.
    const bands = ballparkBands(p, { full: BALLPARK_STD_FULL, zero: BALLPARK_STD_ZERO, bullseye: BALLPARK_STD_BULLSEYE });
    const acc = results.map((r) => (r.placed ? ballparkAccuracy(r.error, bands) : 0));
    const average = acc.reduce((sum, a) => sum + a, 0) / total;
    const bulls = results.filter((r) => r.placed && isStdBullseye(r.error, bands)).length;
    // depthRev 3 (ballparkBullseyes.ts, D2): 3 a bullseye, still up to 30; earlier rounds 2.
    const bullPts = Math.min(BALLPARK_STD_BULL_MAX, ballparkBullPoints(p) * bulls);
    // A wild number (25 % or more of the line off) costs 1, finished or not, as today (numlineRev 2's −1 item).
    const wild = results.filter((r) => r.placed && r.error !== null && r.error >= BALLPARK_STD_WILD).length;
    const facts = {
      accuracy: Math.round(average * 1000) / 1000, bullseyes: bulls, wild,
      // Override the legacy tape's 1% count only on the new clock.
      ...(p.numberClockRev ? { withinFull: acc.filter((a) => a === 1).length } : {}),
    };
    if (graded.isCorrect) {
      // Finished (every number placed): up to 150 by average accuracy; the speed points scale with it too. It never
      // scores below the same answer's unfinished credit: 150·A + speed·A + bullseyes − wild against 120·A + early
      // (at most 10·A, each number's share scaled by its accuracy) + bullseyes − wild leaves at least 20·A ≥ 0.
      return {
        finished: true,
        base: STANDARD_FINISH * average - wild,
        speed: speedFor("numline", msLeft, limitMs, storedFullByS(puzzle)) * average,
        bonus: bullPts,
        measure: "bullseyes",
        facts,
      };
    }
    // Unfinished: up to 8 per number by accuracy, each number's early extra (10 ÷ 15) scaled by its accuracy too, so
    // quick random taps earn none.
    const placed = results.filter((r) => r.placed).length;
    const times = ctx.partTimes(placed);
    let early = 0;
    times.forEach((t, k) => {
      early += earlyPoints((BALLPARK_STD_EARLY / total) * (acc[k] ?? 0), [t], limitMs);
    });
    const credit = BALLPARK_STD_ITEM * acc.reduce((sum, a) => sum + a, 0) + early + bullPts - wild;
    return { finished: false, credit, facts };
  },
};

/** This category's standard games, read by the grader (games.server.ts). */
export const NUMBER_STANDARD_GAMES: Partial<Record<PuzzleType, StandardGame>> = {
  target: exact,
  equation: operator,
  balance: counterweight,
  numpyramid: pyramid,
  trail: byStamp((p) => usesPuzzlesB(p, "trail"), trailTurnsGame, byStamp((p) => (p as TrailPuzzleData).trailRev === TRAIL_REV_CROSSINGS, trailCrossingsGame, trail)),
  measure: brimful,
  checkout,
  numline: ballpark,
};
