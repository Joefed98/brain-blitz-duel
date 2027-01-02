/**
 * The scoring standard's Pattern and Logic games, first half (docs/scoring-standard.md, "Pattern and Logic (first half)
 * decisions"): Gridlock, Tessellate, Skid, Topsy-Turvy, Gradient, Turntable, Lightbender, Chroma Lines, Pipeline and
 * Heave. Each turns the game's own grade (grade.ts) and a replay of the answer with the game's own rules into the one
 * shape (shape.ts); the numbers are patternRules.ts's (the help texts quote the same). Server-only.
 */
import type { StandardContext, StandardGame, StandardInput } from "./grade.server";
import { cleanPoints, parPoints, speedPoints } from "./shape";
import { wasteFactor } from "../puzzleScoreRev";
import type { TimedDraft } from "./timeline";
import { patternLevelFullByS } from "./plLevelSpeed";
import { BLOCK_STD, FLOW_LANES_STD, FLOW_STD, LASER_GLASS_STD, BLOCK_JOIN_STD, PIPES_VALVE_STD, ICE_STD, LASER_STD, PATTERN_STD, PUSH_PLATE_STD, PUSH_STD, SHARE_CREDIT, SHARE_EARLY, TOPSY_STD, patternFullByS, type PatternStdType } from "./patternRules";
import type { PuzzleData, UnblockVehicle, PuzzleType } from "../types";
import { PAR_MOVES_STD, PAR_STRICT_FULL_BY_S, PAR_STRICT_ZERO_AT, usesParMoves, usesParStrict } from "../parMoves";
import { UNBLOCK_COLS, lotOf, unblockLot, type UnblockLotArg } from "../types";
import { applyMove, decodeMoves, isSolved as unblockSolved, vehicleCells } from "../unblock";
import { joinState, poseFits } from "../blockJoins";
import { decodePipesLog, runPipes, sealedPipes } from "../pipesValve";
import { blockGeometry, blockIllegalDrops, decodePlacements, verifyPlacements } from "../blockParty";
import { PUSH_PLATE_FULL_BY_S } from "@/lib/levels/pattern/push.levels";
import { paceFullByS } from "../levelPace";
import { usesPatternDec22 } from "../patternDec22";
import { usesPatternNov15 } from "../patternNov15";
import { blockPartyCounts, flowRouteCounts } from "../progressFigures";
import { decodeSlideMoves, replaySlide, slideBoard, slideDistance, type SlideBoard, type SlideState } from "../slide";
import { replayGems } from "../depth4/iceGems";
import { decodeGravityTilts } from "../gravity";
import { isTopsy, replayTopsyPuzzle, topsyLevelSettings } from "../topsy";
import { TOPSY_NORMAL_FULL_BY_S, usesTopsyLine } from "../topsyLine";
import { JUMBLED_MOVABLE, jumbledInPlace, replayGradientAnswer } from "../jumbled";
import { decodeRingTaps, freshOffsets, replayRings, ringColour, ringsApply } from "../rings";
import { GEAR_FULL_BY_MS, GEAR_STD, GEAR_STD_TURNS, gearDealOf, gearOnMarks, gearPar, gearTrainOf, gearTurnsCredit, gearTurnsRules, gearUnfinishedCredit, replayGear } from "../ringsGear";
import { decodeFlowPaths, flowCellCount, flowFillTotal, flowGrid, flowSquares, verifyFlow } from "../flow";
import { decodeSides, pipesDims, rotateMask, tileOpenings } from "../logic";
import { usesPipesPlaced } from "../speedPipesNov7";
import { gradePipesBoard } from "../logic.server";
import { decodePipesTurns, pipesAfterTurns } from "../depth4/pipesTaps";
import { cratesOnTargets, decodePushMoves, replayPush } from "../push";
import { pushUndoCosts, replayPushAnswer } from "../pushAnswer";
import { FLOW_PAIRS, RINGS_SEGMENTS } from "../types";
import { laserShotsOf } from "../laser";
import { GRADIENT_WASTE_WEIGHT, PARTIAL_SHARE_POINTS, usesPartialCredit } from "../partialCredit";
import { rev3Progress, solverShare } from "../puzzleProgress";
import { decodeGradient, gradientMinimum, gradientSwapLimit, replayGradient } from "../jumbled";

type Of<T extends PuzzleData["type"]> = Extract<PuzzleData, { type: T }>;

function num(extra: Record<string, unknown> | null | undefined, key: string): number | null {
  const v = extra?.[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Speed points on the game's own rules (patternRules.ts). */
function speed(type: PatternStdType, input: StandardInput): number {
  const r = PATTERN_STD[type];
  return speedPoints(r.speed, input.msLeft, input.limitMs, patternFullByS(type, input.puzzle as { tilesRev?: number }) * 1000);
}

/** Speed points on the par-moves stamps (parMoves.ts): up to 30, full by the game's own "full by" time. */
function parMovesSpeed(type: PatternStdType, input: StandardInput): number {
  // slideRev 4 / gravityRev 7 (puzzle polish, 3 Nov 2026): full a little earlier.
  // Topsy-Turvy's difficulty levels (16 Nov 2026): a round dealt at a level is full speed by its level's time
  // (gravity.levels.ts `speedFullByS`); Normal and every round dealt before levels keep the stamp's.
  // gravityRev 10 (22 Dec 2026): every level's own time is on its trial table.
  if (usesPatternDec22(input.puzzle, "gravity")) return speedPoints(PAR_MOVES_STD.speed, input.msLeft, input.limitMs, (paceFullByS(input.puzzle) ?? TOPSY_SWITCH_LEVELS[puzzleLevel(input.puzzle)].fullByS) * 1000);
  const level = type === "gravity" ? topsyLevelSettings(input.puzzle) : null;
  if (level && usesParStrict(input.puzzle)) return speedPoints(PAR_MOVES_STD.speed, input.msLeft, input.limitMs, (patternLevelFullByS("gravity", input.puzzle) ?? level.speedFullByS) * 1000);
  // Topsy-Turvy gravityRev 9 (D4, topsyLine.ts): Normal full speed by 40 s; gravityRev 7 and 8 keep the stricter 32 s.
  const strictS = (t: "iceslide" | "gravity") => (t === "gravity" && usesTopsyLine(input.puzzle) ? TOPSY_NORMAL_FULL_BY_S : PAR_STRICT_FULL_BY_S[t]);
  const fullByS = usesParStrict(input.puzzle) && (type === "iceslide" || type === "gravity") ? strictS(type) : patternFullByS(type, input.puzzle as { tilesRev?: number });
  return speedPoints(PAR_MOVES_STD.speed, input.msLeft, input.limitMs, fullByS * 1000);
}

/** Par points on the par-moves stamps: full at par, 0 at twice par (1.5× on the stricter-par stamps). */
function parMovesPar(puzzle: PuzzleData, used: number, parValue: number): number {
  return parPoints(PAR_MOVES_STD.par, used, parValue, (usesParStrict(puzzle) ? PAR_STRICT_ZERO_AT : 2) * parValue);
}

/** The par bonus on the game's own rules: full at par, 0 at twice par. */
function par(type: PatternStdType, used: number | null, parValue: number | null | undefined): number {
  const max = PATTERN_STD[type].par ?? 0;
  return used === null || !parValue ? 0 : parPoints(max, used, parValue);
}

/** "Up to 120 by share … + up to 10 early" over `total` parts, `done` of them done. */
function shareCredit(ctx: StandardContext, done: number, total: number): number {
  if (!(total > 0)) return 0;
  const d = Math.max(0, Math.min(total, done));
  return (SHARE_CREDIT * d) / total + ctx.early(SHARE_EARLY / total, d);
}

/**
 * Today's unfinished penalty on the move games (rev 1's waste factor, puzzleScoreRev.ts: every move over the minimum
 * costs evenly, nothing left at 4× it), kept on their progress credit: random or wasteful moving earns about 0.
 */
function waste(moves: number | null | undefined, minMoves: number | null | undefined): number {
  return wasteFactor(moves ?? 0, minMoves ?? 0);
}

/**
 * Partial-credit fixes (7 Nov 2026, partialCredit.ts: Gridlock unblockRev 3, Turntable ringsRev 4): unfinished is 130 ×
 * the solver-distance share (the stored minimum closed by the best board stood on, net of wasted moves; puzzleProgress.ts).
 */
function solverCredit(input: StandardInput): { credit: number; progress: number } {
  const share = rev3Progress({ puzzle: input.puzzle, answer: input.answer, extra: input.graded.extra, latestMs: input.latestMs }) ?? 0;
  const v = Number.isFinite(share) ? Math.max(0, Math.min(1, share)) : 0;
  return { credit: PARTIAL_SHARE_POINTS * v, progress: Math.round(v * 100) };
}

/**
 * Gradient tilesRev 7: the swap minimum closed by the best board stood on (gradientMinimum, exact), net of
 * GRADIENT_WASTE_WEIGHT for each swap that brought the board no closer, as a share of the start's minimum (0–1).
 */
export function gradientSolverShare(puzzle: Of<"tiles">, answer: string): number {
  const min0 = gradientMinimum(puzzle.frame);
  let best = min0;
  const replay = replayGradient(puzzle.frame, decodeGradient(answer), (f) => { best = Math.min(best, gradientMinimum(f)); }, gradientSwapLimit(puzzle));
  return solverShare(min0, min0 - best, replay.moves, GRADIENT_WASTE_WEIGHT);
}

/** Per-puzzle memo (WeakMap on the stored puzzle object, so nothing outlives a grade's puzzle). */
function memo<K extends object, V>(store: WeakMap<K, V>, key: K, make: () => V): V {
  let v = store.get(key);
  if (v === undefined) {
    v = make();
    store.set(key, v);
  }
  return v;
}

/* ------------------------------------------------------------------ Gridlock (unblock) */

/**
 * The cars in the gold car's way: those standing in its row ahead of its nose, and (for each car that must move) the
 * cars standing where it has to go to leave the cells it must free, taking its way out (up or down, left or right)
 * with the fewest cars in it. Counted once each; the gold car itself is never counted.
 */
export function gridlockChain(vehicles: readonly UnblockVehicle[], lot: UnblockLotArg = UNBLOCK_COLS): number {
  const gold = vehicles.find((v) => v.id === 0);
  if (!gold) return 0;
  const { cols: N, rows } = lotOf(lot);
  const at = new Map<number, UnblockVehicle>();
  for (const v of vehicles) for (const c of vehicleCells(v, N)) at.set(c, v);
  const chain = new Set<number>();
  const queue: { v: UnblockVehicle; free: number[] }[] = [];
  const need = (cells: readonly number[]) => {
    const byCar = new Map<UnblockVehicle, number[]>();
    for (const c of cells) {
      const v = at.get(c);
      if (!v || v.id === 0 || chain.has(v.id)) continue;
      byCar.set(v, [...(byCar.get(v) ?? []), c]);
    }
    for (const [v, free] of byCar) {
      chain.add(v.id);
      queue.push({ v, free });
    }
  };
  const lane: number[] = [];
  for (let col = gold.col + gold.len; col < N; col++) lane.push(gold.row * N + col);
  need(lane);
  while (queue.length) {
    const { v, free } = queue.shift()!;
    // Positions along the car's own axis: rows for a vertical car, columns for a horizontal one.
    const along = (c: number) => (v.axis === "v" ? Math.floor(c / N) : c % N);
    const cellAt = (k: number) => (v.axis === "v" ? k * N + v.col : v.row * N + k);
    const lo = Math.min(...free.map(along));
    const hi = Math.max(...free.map(along));
    const start = v.axis === "v" ? v.row : v.col;
    const end = start + v.len - 1;
    const ways: number[][] = [];
    // Back (up or left) until its far end is before `lo`; on (down or right) until its near end is past `hi`.
    const backTo = lo - v.len;
    if (backTo >= 0) ways.push(Array.from({ length: start - backTo }, (_, i) => cellAt(backTo + i)));
    const onTo = hi + v.len;
    if (onTo <= (v.axis === "v" ? rows : N) - 1) ways.push(Array.from({ length: onTo - end }, (_, i) => cellAt(end + 1 + i)));
    if (!ways.length) continue;
    const cars = (cells: number[]) => new Set(cells.map((c) => at.get(c)).filter((o): o is UnblockVehicle => !!o && o.id !== 0 && o.id !== v.id).map((o) => o.id)).size;
    const best = ways.reduce((a, b) => (cars(b) < cars(a) ? b : a));
    need(best);
  }
  return chain.size;
}

/**
 * Cars cleared from the gold car's way, net: the chain at the start less the shortest chain any board the player stood
 * on had (the closest they got, as Skid's route and today's solver progress count it; Undo and Reset never take it
 * back). A solve clears the whole chain.
 */
function gridlockCleared(puzzle: Of<"unblock">, answer: string): { cleared: number; total: number } {
  // The lot (the difficulty levels: Easy's 6×6; absent = 7×7; unblockRev 5's tall lots their rows and exit row).
  const N = unblockLot(puzzle);
  const total = gridlockChain(puzzle.vehicles, N);
  let state = puzzle.vehicles.map((v) => ({ ...v }));
  const history = [state];
  let best = total;
  for (const move of decodeMoves(answer)) {
    if (move.id === -1 && move.to === 0) {
      if (history.length > 1) history.pop();
      state = history[history.length - 1]!;
      continue;
    }
    if (move.id === -2 && move.to === 0) {
      history.length = 1;
      state = history[0]!;
      continue;
    }
    const next = applyMove(state, move, N);
    if (!next) continue;
    state = next;
    history.push(state);
    if (unblockSolved(state, N)) return { cleared: total, total };
    best = Math.min(best, gridlockChain(state, N));
  }
  return { cleared: Math.max(0, total - best), total };
}

const gridlock: StandardGame = {
  grade(input, ctx) {
    const p = input.puzzle as Of<"unblock">;
    const extra = input.graded.extra;
    if (input.graded.isCorrect) {
      const moves = num(extra, "moves");
      return { finished: true, speed: speed("unblock", input), bonus: par("unblock", moves, p.par ?? p.minMoves), measure: "par" };
    }
    if (usesPartialCredit(p)) {
      const c = solverCredit(input);
      return { finished: false, credit: c.credit, facts: { progress: c.progress } };
    }
    const { cleared, total } = gridlockCleared(p, input.answer);
    const w = waste(num(extra, "moves"), p.minMoves);
    return { finished: false, credit: shareCredit(ctx, cleared, total) * w, facts: { carsCleared: cleared, carsBlocking: total, waste: w } };
  },
  parts: (puzzle, draft) => gridlockCleared(puzzle as Of<"unblock">, draft).cleared,
};

/* ------------------------------------------------------------------ Tessellate (blockparty) */

const cellsKey = (cells: readonly number[]) => [...cells].sort((a, b) => a - b).join(",");

function blockLegal(puzzle: Of<"blockparty">, answer: string) {
  return verifyPlacements(puzzle.blockers, decodePlacements(answer), blockGeometry(puzzle)).legal;
}

/** Pieces on their solution cells, less pieces placed elsewhere (today's rule: random drops earn about 0). */
function blockNet(puzzle: Of<"blockparty">, answer: string): number {
  const legal = blockLegal(puzzle, answer);
  const { inSpot } = blockPartyCounts(puzzle.solution ?? [], legal);
  return Math.max(0, 2 * inSpot - legal.length);
}

/**
 * "Right first time": the pieces whose first placement in the timeline is where they stand at the end (on a finish),
 * or where they stand now on their solution cells (unfinished). Null without a timeline.
 */
export function blockRightFirstTime(puzzle: Of<"blockparty">, answer: string, drafts: readonly TimedDraft[] | null, finished: boolean): number | null {
  if (!drafts) return null;
  const first = new Map<number, string>();
  for (const d of drafts) for (const pl of blockLegal(puzzle, d.draft)) if (!first.has(pl.piece)) first.set(pl.piece, cellsKey(pl.cells));
  const spots = new Set((puzzle.solution ?? []).map((s) => cellsKey(s.cells)));
  let n = 0;
  for (const pl of blockLegal(puzzle, answer)) {
    const k = cellsKey(pl.cells);
    if (first.get(pl.piece) === k && (finished || spots.has(k))) n++;
  }
  return n;
}

/**
 * blockRev 4 (the Pattern overhaul, 15 Nov 2026): the bonus counts clean drops, not first placements. Moving a placed
 * piece costs nothing; each illegal drop the answer reports (its `!n` entry, blockIllegalDrops) takes one piece's
 * share. On a finish every piece counts, unfinished the pieces on their solution spot. Needs no timeline.
 */
export function blockCleanDrops(puzzle: Of<"blockparty">, answer: string, finished: boolean): number {
  const legal = blockLegal(puzzle, answer);
  const counted = finished ? legal.length : blockPartyCounts(puzzle.solution ?? [], legal).inSpot;
  return Math.max(0, counted - blockIllegalDrops(answer));
}

/** blockRev 5: the board an answer leaves, and its joins. */
function blockJoined(puzzle: Of<"blockparty">, answer: string) {
  const geo = blockGeometry(puzzle);
  const legal = verifyPlacements(puzzle.blockers, decodePlacements(answer).filter((p) => poseFits(p, geo)), geo).legal;
  return { legal, state: joinState(puzzle.connectors ?? [], legal, puzzle.blockers, geo) };
}

/** blockRev 5: the drops that made a clash, once each, from the round's record; null when there is none to read. */
export function blockClashDrops(puzzle: Of<"blockparty">, drafts: readonly TimedDraft[] | null): number | null {
  if (!drafts) return null;
  let before = blockJoined(puzzle, "");
  let drops = 0;
  for (const d of drafts) {
    const after = blockJoined(puzzle, d.draft);
    const at = new Map(before.legal.map((p) => [p.piece, `${cellsKey(p.cells)}@${p.pose}`]));
    if (after.legal.some((p) => at.get(p.piece) !== `${cellsKey(p.cells)}@${p.pose}` && after.state.clashing.has(p.piece))) drops++;
    before = after;
  }
  return drops;
}

const tessellate: StandardGame = {
  grade(input, ctx) {
    const p = input.puzzle as Of<"blockparty">;
    const pieces = blockGeometry(p).pieces.length;
    if (usesPatternDec22(p, "blockparty")) {
      const s = BLOCK_JOIN_STD;
      const clashDrops = blockClashDrops(p, input.drafts);
      if (input.graded.isCorrect) {
        const bonus = clashDrops === null ? 0 : cleanPoints(s.clean, s.perClash, clashDrops);
        return { finished: true, speed: speedPoints(s.speed, input.msLeft, input.limitMs, patternFullByS("blockparty", p) * 1000), bonus, measure: "clean", facts: { clashDrops, illegalDrops: clashDrops } };
      }
      // Clashing pieces, on either side of the clash, count for nothing; a join is counted once.
      const { legal, state } = blockJoined(p, input.answer);
      const good = legal.filter((x) => !state.clashing.has(x.piece));
      const clear = joinState(p.connectors ?? [], good, p.blockers, blockGeometry(p));
      const covered = good.reduce((m, x) => m + x.cells.length, 0);
      const pairs = (p.connectors ?? []).length / 2;
      return { finished: false, credit: (s.covered * covered) / blockGeometry(p).free + (pairs ? (s.joins * clear.matched) / pairs : 0), facts: { clashDrops, illegalDrops: clashDrops, goodSquares: covered, joins: clear.matched } };
    }
    if (usesPatternNov15(p, "blockparty")) {
      const clean = blockCleanDrops(p, input.answer, input.graded.isCorrect);
      const bonus = pieces > 0 ? (BLOCK_STD.firstTime * clean) / pieces : 0;
      const facts = { cleanDrops: clean, illegalDrops: blockIllegalDrops(input.answer) };
      if (input.graded.isCorrect) return { finished: true, speed: speed("blockparty", input), bonus, measure: "clean drops", facts };
      const net = blockNet(p, input.answer);
      return { finished: false, credit: BLOCK_STD.perPiece * net + ctx.early(BLOCK_STD.earlyPerPiece, net) + bonus, facts: { ...facts, piecesRight: net } };
    }
    const right = blockRightFirstTime(p, input.answer, input.drafts, input.graded.isCorrect);
    const firstTime = pieces > 0 ? (BLOCK_STD.firstTime * (right ?? 0)) / pieces : 0;
    const facts = { rightFirstTime: right };
    if (input.graded.isCorrect) return { finished: true, speed: speed("blockparty", input), bonus: firstTime, measure: "first time", facts };
    const net = blockNet(p, input.answer);
    return { finished: false, credit: BLOCK_STD.perPiece * net + ctx.early(BLOCK_STD.earlyPerPiece, net) + firstTime, facts: { ...facts, piecesRight: net } };
  },
  parts: (puzzle, draft) => blockNet(puzzle as Of<"blockparty">, draft),
};

/* ------------------------------------------------------------------ Skid (iceslide) */

// The Pattern overhaul (15 Nov 2026): Skid's slideRev 5 (imported here, beside its game, so per-game work stays apart).
import { countedSlides } from "../slide";
import { usesPatternNov15 as usesSkidOverhaul } from "../patternNov15";
import { gameLevelSettings as skidLevelSettings } from "@/lib/levels/gameLevels";
import { puzzleLevel, puzzleLevel as skidPuzzleLevel } from "@/lib/levels/levels";
import { TOPSY_SWITCH_LEVELS } from "@/lib/levels/pattern/gravity.levels";
import type { IceSlideLevelSettings } from "@/lib/levels/pattern/iceslide.levels";

/**
 * Skid's speed points: a level board (difficulty levels, 16 Nov 2026) is full by its level's own time (Easy 20 s, Hard
 * 40 s, Expert 55 s, read from the stored puzzle's level); Normal and every older board as before.
 */
function skidSpeed(input: StandardInput): number {
  const pace = paceFullByS(input.puzzle);
  if (pace !== null) return speedPoints(PAR_MOVES_STD.speed, input.msLeft, input.limitMs, pace * 1000);
  const s = skidLevelSettings<IceSlideLevelSettings>("iceslide", skidPuzzleLevel(input.puzzle));
  if (!s) return parMovesSpeed("iceslide", input);
  // Its stamped time (D4, 22 Nov 2026), else the time its level had when it was dealt (plLevelSpeed.ts).
  const fullByS = patternLevelFullByS("iceslide", input.puzzle) ?? s.fullByS;
  return speedPoints(PAR_MOVES_STD.speed, input.msLeft, input.limitMs, fullByS * 1000);
}

const SLIDE_BOARDS = new WeakMap<object, SlideBoard>();
const SLIDE_DIST = new WeakMap<object, Map<number, number | null>>();

function slideDist(puzzle: Of<"iceslide">, state: SlideState): number | null {
  const board = memo(SLIDE_BOARDS, puzzle, () => slideBoard(puzzle));
  const cache = memo(SLIDE_DIST, puzzle, () => new Map<number, number | null>());
  const key = state.mask * 4096 + state.cell;
  if (!cache.has(key)) cache.set(key, slideDistance(board, state));
  return cache.get(key)!;
}

/** The route closed: the start's fewest slides to the exit less the fewest from the closest state the ball reached. */
function skidClosed(puzzle: Of<"iceslide">, answer: string): { closed: number; total: number } {
  const board = memo(SLIDE_BOARDS, puzzle, () => slideBoard(puzzle));
  const total = slideDist(puzzle, { cell: puzzle.start, mask: 0 }) ?? 0;
  const replay = replaySlide(board, decodeSlideMoves(answer, puzzle.patternTimingRev));
  if (replay.solved) return { closed: total, total };
  let best = total;
  for (const s of replay.visited) {
    const d = slideDist(puzzle, s);
    if (d !== null && d < best) best = d;
  }
  return { closed: Math.max(0, total - best), total };
}

const skid: StandardGame = {
  grade(input, ctx) {
    const p = input.puzzle as Of<"iceslide">;
    // slideRev 3 (the puzzle batch of 3 Nov 2026, parMoves.ts): no gems; a finish is 150 + speed + par slides.
    if (usesParMoves(p)) {
      // slideRev 5 (the Pattern overhaul, patternNov15.ts): Undo and Reset give the slide back, so the par counts the
      // slides still standing; the unfinished waste rule still counts every slide played (undoing never earns credit).
      const overhaul = usesSkidOverhaul(p, "iceslide");
      if (input.graded.isCorrect) {
        const slides = countedSlides(replaySlide(memo(SLIDE_BOARDS, p, () => slideBoard(p)), decodeSlideMoves(input.answer, p.patternTimingRev)), overhaul);
        return { finished: true, speed: skidSpeed(input), bonus: usesPatternDec22(p, "iceslide") ? parPoints(PAR_MOVES_STD.par, slides, p.minMoves ?? 0) : parMovesPar(p, slides, p.minMoves ?? 0), measure: "par", facts: { slides, parSlides: p.minMoves ?? 0 } };
      }
      // slideRev 6 (22 Dec 2026): 130 x the slides no longer needed, from where the ball and the ice stand.
      if (usesPatternDec22(p, "iceslide")) {
        const left = slideDist(p, replaySlide(memo(SLIDE_BOARDS, p, () => slideBoard(p)), decodeSlideMoves(input.answer, p.patternTimingRev)));
        const need = p.minMoves ?? 0;
        const saved = left === null ? 0 : Math.max(0, need - left);
        return { finished: false, credit: need > 0 ? (PARTIAL_SHARE_POINTS * saved) / need : 0, facts: { routeClosed: saved, route: need } };
      }
      const { closed, total } = skidClosed(p, input.answer);
      const w = waste(num(input.graded.extra, overhaul ? "slidesPlayed" : "moves"), p.minMoves);
      return { finished: false, credit: shareCredit(ctx, closed, total) * w, facts: { routeClosed: closed, route: total, waste: w } };
    }
    const gems = p.gems ?? [];
    const got = gems.length ? replayGems(memo(SLIDE_BOARDS, p, () => slideBoard(p)), gems, decodeSlideMoves(input.answer, p.patternTimingRev)).collected : 0;
    const gemPoints = gems.length ? (ICE_STD.gems * got) / gems.length : 0;
    if (input.graded.isCorrect) return { finished: true, speed: speed("iceslide", input), bonus: gemPoints, measure: "gems" };
    const { closed, total } = skidClosed(p, input.answer);
    const w = waste(num(input.graded.extra, "moves"), p.minMoves);
    return { finished: false, credit: shareCredit(ctx, closed, total) * w + gemPoints, facts: { routeClosed: closed, route: total, gemsCollected: got, waste: w } };
  },
  parts: (puzzle, draft) => skidClosed(puzzle as Of<"iceslide">, draft).closed,
};

/* ------------------------------------------------------------------ Topsy-Turvy (gravity) */

const topsy: StandardGame = {
  grade(input, ctx) {
    const p = input.puzzle as Of<"gravity">;
    if (!isTopsy(p)) return { finished: false, credit: 0 };
    const replay = replayTopsyPuzzle(p, decodeGravityTilts(input.answer, p.patternTimingRev));
    const totalStars = p.boards.reduce((n, b) => n + b.stars.length, 0);
    const balls = p.boards.reduce((n, b) => n + b.starts.length, 0);
    const starPts = (stars: number) => (totalStars > 0 ? (TOPSY_STD.stars * stars) / totalStars : 0);
    // gravityRev 6 (the puzzle batch of 3 Nov 2026, parMoves.ts): no stars; a finish is 150 + speed + par tilts.
    if (usesParMoves(p) && input.graded.isCorrect) {
      const parTilts = (p.boardMins ?? []).reduce((n, m) => n + m, 0);
      const bonus = parTilts > 0 ? parMovesPar(p, replay.tilts, parTilts) : 0;
      return { finished: true, speed: parMovesSpeed("gravity", input), bonus, measure: "par", facts: { parTilts } };
    }
    if (input.graded.isCorrect) {
      const parTilts = (p.boardMins ?? []).reduce((n, m) => n + m, 0);
      const bonus = starPts(replay.stars) + par("gravity", replay.tilts, parTilts);
      return { finished: true, speed: speed("gravity", input), bonus, measure: "stars + par", facts: { parTilts } };
    }
    // Unfinished: stars count only on boards cleared (today's rule: random tilting collects stars too), and the balls'
    // credit takes the move games' waste factor on the tilts against the fewest for the boards reached (random tilting
    // gets balls home on these boards; it earns about 0).
    const reachedMins = (p.boardMins ?? []).slice(0, replay.boards.length).reduce((n, m) => n + m, 0);
    const w = waste(replay.tilts, reachedMins);
    return { finished: false, credit: shareCredit(ctx, replay.home, balls) * w + starPts(replay.clearedStars), facts: { waste: w } };
  },
  parts: (puzzle, draft) => (isTopsy(puzzle) ? replayTopsyPuzzle(puzzle, decodeGravityTilts(draft, puzzle.patternTimingRev)).home : 0),
};

/* ------------------------------------------------------------------ Gradient (tiles) */

/** Tiles put in place (they lock once home), out of those that started out of place. */
function gradientPlaced(puzzle: Of<"tiles">, answer: string): { placed: number; total: number } {
  const startIn = jumbledInPlace(puzzle.frame);
  const total = JUMBLED_MOVABLE - startIn;
  const replay = replayGradientAnswer(puzzle, answer);
  return { placed: Math.max(0, replay.inPlace - startIn), total };
}

const gradient: StandardGame = {
  grade(input, ctx) {
    const p = input.puzzle as Of<"tiles">;
    if (input.graded.isCorrect) return { finished: true, speed: speed("tiles", input), bonus: par("tiles", num(input.graded.extra, "moves"), p.par), measure: "par" };
    if (usesPartialCredit(p)) {
      const share = gradientSolverShare(p, input.answer);
      return { finished: false, credit: PARTIAL_SHARE_POINTS * share, facts: { progress: Math.round(share * 100) } };
    }
    const { placed, total } = gradientPlaced(p, input.answer);
    return { finished: false, credit: shareCredit(ctx, placed, total) };
  },
  parts: (puzzle, draft) => gradientPlaced(puzzle as Of<"tiles">, draft).placed,
};

/* ------------------------------------------------------------------ Turntable (rings) */

const RINGS_SOLVED = new WeakMap<object, number[]>();

/**
 * Segments of the spokes in place: of the 40 ring segments (five rings, eight spokes), those showing the colour their
 * spoke has in the finished turntable (the stored solution's offsets, turned together whichever way matches best).
 */
export function ringsSegmentsInPlace(puzzle: Of<"rings">, offsets: readonly number[]): number {
  const solved = memo(RINGS_SOLVED, puzzle, () => (puzzle.solution ?? []).reduce<number[]>((o, tap) => ringsApply(o, tap, puzzle.pattern), freshOffsets()));
  let best = 0;
  for (let g = 0; g < RINGS_SEGMENTS; g++) {
    const target = solved.map((o) => (o + g) % RINGS_SEGMENTS);
    let n = 0;
    for (let ring = 0; ring < puzzle.segments.length; ring++)
      for (let spoke = 0; spoke < RINGS_SEGMENTS; spoke++) if (ringColour(puzzle.segments, [...offsets], ring, spoke) === ringColour(puzzle.segments, target, ring, spoke)) n++;
    best = Math.max(best, n);
  }
  return best;
}

/** Spoke segments put in place beyond those in place at the start, out of those that weren't (a solve: all of them). */
function ringsSolvedSegments(puzzle: Of<"rings">, answer: string): { done: number; total: number } {
  const all = puzzle.segments.length * RINGS_SEGMENTS;
  const start = ringsSegmentsInPlace(puzzle, freshOffsets());
  const replay = replayRings(puzzle.segments, puzzle.pattern, decodeRingTaps(answer));
  const now = replay.solved ? all : ringsSegmentsInPlace(puzzle, replay.offsets);
  return { done: Math.max(0, now - start), total: all - start };
}

/**
 * Turntable's gear train (ringsRev 5, comebacks build 2, 18 Dec 2026; ringsGear.ts, the signed design.md "Scoring"):
 *   finished   = 150 + par 30 (full at par, 0 at twice par) + speed 20 (full if solved by 25 s, 0 at the buzzer)
 *   unfinished = up to 120 by the share of jewels moved onto their marks (beyond the deal's own), + up to 10 for how
 *                early each one landed and stayed, at most 130.
 * The facts come from grade.ts's replay (replayGear), the one place a round is worked out.
 */
function gearGrade(input: StandardInput): ReturnType<StandardGame["grade"]> {
  const extra = input.graded.extra;
  // ringsRev 6 (22 Dec 2026): speed 30 and turns 20; unfinished by the turns still needed (gearTurnsCredit).
  const turnsRules = gearTurnsRules(input.puzzle as Of<"rings">);
  const std = turnsRules ? GEAR_STD_TURNS : GEAR_STD;
  if (input.graded.isCorrect) {
    const parPts = parPoints(std.par, num(extra, "moves") ?? Number.POSITIVE_INFINITY, num(extra, "par") ?? 1);
    return { finished: true, speed: speedPoints(std.speed, input.msLeft, input.limitMs, (paceFullByS(input.puzzle) ?? GEAR_FULL_BY_MS / 1000) * 1000), bonus: parPts, measure: "par", facts: { parPoints: Math.round(parPts) } };
  }
  if (turnsRules) return { finished: false, credit: gearTurnsCredit(num(extra, "turnsLeft"), num(extra, "par") ?? 0) };
  const landed = extra?.["landedAt"];
  const credit = gearUnfinishedCredit(
    { onMarks: num(extra, "onMarks") ?? 0, dealOnMarks: num(extra, "dealOnMarks") ?? 0, landedAt: Array.isArray(landed) ? landed.filter((t): t is number => typeof t === "number") : [] },
    num(extra, "rings") ?? 0,
    input.limitMs,
  );
  return { finished: false, credit };
}

const turntable: StandardGame = {
  grade(input, ctx) {
    const p = input.puzzle as Of<"rings">;
    if (gearDealOf(p)) return gearGrade(input);
    if (input.graded.isCorrect) return { finished: true, speed: speed("rings", input), bonus: par("rings", num(input.graded.extra, "moves"), p.par ?? p.minMoves), measure: "par" };
    if (usesPartialCredit(p)) {
      const c = solverCredit(input);
      return { finished: false, credit: c.credit, facts: { progress: c.progress } };
    }
    const { done, total } = ringsSolvedSegments(p, input.answer);
    const w = waste(num(input.graded.extra, "moves"), p.minMoves);
    return { finished: false, credit: shareCredit(ctx, done, total) * w, facts: { segmentsPlaced: done, segments: total, waste: w } };
  },
  parts: (puzzle, draft) => {
    const gear = gearDealOf(puzzle as Of<"rings">);
    if (gear && gearTurnsRules(puzzle as Of<"rings">)) return Math.max(0, gear.par - (gearPar(gearTrainOf(gear), replayGear(gear, draft).pos) ?? gear.par));
    if (gear) return Math.max(0, replayGear(gear, draft).onMarks - gearOnMarks(gear.start));
    return ringsSolvedSegments(puzzle as Of<"rings">, draft).done;
  },
};

/* ------------------------------------------------------------------ Lightbender (laser) */

interface Shot {
  t: number;
  gems: number;
  bomb: boolean;
}

function laserShots(extra: Record<string, unknown> | null | undefined): Shot[] {
  const raw = extra?.["shots"];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((s) => s as Partial<Shot>)
    .filter((s): s is Shot => typeof s.t === "number" && typeof s.gems === "number" && typeof s.bomb === "boolean");
}

/**
 * Lightbender's unfinished gems: the best shot without a bomb (and, when a shot was left, the layout standing at the
 * buzzer, as today's timeout draft counted it). Gem k's time is the first shot without a bomb that lit k gems (the
 * buzzer's layout: the buzzer).
 */
export function laserBestGems(extra: Record<string, unknown> | null | undefined, limitMs: number, maxFires: number): { gems: number; times: (number | null)[] } {
  const shots = laserShots(extra).filter((s) => !s.bomb);
  const finalGems = num(extra, "gemsLit") ?? 0;
  const fired = laserShots(extra).length;
  if (fired < maxFires && extra?.["hitBomb"] !== true && finalGems > 0) shots.push({ t: limitMs, gems: finalGems, bomb: false });
  const gems = shots.reduce((m, s) => Math.max(m, s.gems), 0);
  const times: (number | null)[] = [];
  for (let k = 1; k <= gems; k++) times.push(shots.filter((s) => s.gems >= k).reduce<number | null>((m, s) => (m === null || s.t < m ? s.t : m), null));
  return { gems, times };
}

const lightbender: StandardGame = {
  grade(input) {
    const p = input.puzzle as Of<"laser">;
    const extra = input.graded.extra;
    // laserRev 5 (22 Dec 2026): the winning layout's mirrors (the glass is never counted); unfinished, the best single
    // fired shot that met no bomb, by the moment it was fired. A layout never fired is worth nothing.
    if (usesPatternDec22(p, "laser")) {
      const s = LASER_GLASS_STD;
      if (input.graded.isCorrect) {
        const mirrors = num(extra, "solveMirrors") ?? Number.MAX_SAFE_INTEGER;
        return { finished: true, speed: speedPoints(s.speed, input.msLeft, input.limitMs, patternFullByS("laser", p) * 1000), bonus: parPoints(s.mirrors, mirrors, p.par ?? 0), measure: "par", facts: { mirrors, par: p.par ?? 0 } };
      }
      let credit = 0, bestGems = 0;
      for (const shot of laserShots(extra)) {
        const worth = shot.bomb ? 0 : shot.gems * (s.perGem + s.earlyPerGem * (1 - Math.max(0, Math.min(input.limitMs, shot.t)) / input.limitMs));
        if (worth > credit) [credit, bestGems] = [worth, shot.gems];
      }
      return { finished: false, credit, facts: { bestGems } };
    }
    if (input.graded.isCorrect) {
      const mirrors = num(extra, "solveMirrors") ?? num(extra, "mirrorsPlaced");
      const fewer = mirrors === null || !p.par ? 0 : parPoints(LASER_STD.mirrors, mirrors, p.par);
      const first = num(extra, "fires") === 1 ? LASER_STD.firstShot : 0;
      return { finished: true, speed: speed("laser", input), bonus: fewer + first, measure: "elegant beam" };
    }
    const { gems, times } = laserBestGems(extra, input.limitMs, laserShotsOf(p));
    const early = times.reduce<number>((sum, t) => sum + (t === null ? 0 : LASER_STD.earlyPerGem * (1 - Math.max(0, Math.min(input.limitMs, t)) / input.limitMs)), 0);
    return { finished: false, credit: LASER_STD.perGem * gems + early, facts: { bestGems: gems } };
  },
};

/* ------------------------------------------------------------------ Chroma Lines (flow) */

function flowPaths(puzzle: Of<"flow">, answer: string): number[][] {
  return decodeFlowPaths(answer, puzzle.pairs.length || FLOW_PAIRS, flowCellCount(flowGrid(puzzle)));
}

/** Pairs joined along their solution route, less pairs joined off it (today's rule: random lines earn about 0). */
function flowNet(puzzle: Of<"flow">, answer: string): number {
  const paths = flowPaths(puzzle, answer);
  const verdict = verifyFlow(puzzle.pairs, paths, puzzle.walls ?? [], flowGrid(puzzle), flowSquares(puzzle));
  const { onRoute } = flowRouteCounts(puzzle.solution, paths, verdict.joined);
  return Math.max(0, 2 * onRoute - verdict.pairsJoined);
}

/**
 * Redraws in a timeline: each time a pair's completed path (joining its two dots) is later changed or cleared. Null
 * without a timeline.
 */
export function flowRedraws(puzzle: Of<"flow">, drafts: readonly TimedDraft[] | null): number | null {
  if (!drafts) return null;
  const done: (string | null)[] = puzzle.pairs.map(() => null);
  let redraws = 0;
  for (const d of drafts) {
    const paths = flowPaths(puzzle, d.draft);
    const joined = verifyFlow(puzzle.pairs, paths, puzzle.walls ?? [], flowGrid(puzzle), flowSquares(puzzle)).joined;
    puzzle.pairs.forEach((_, i) => {
      const key = (paths[i] ?? []).join(",");
      if (done[i] !== null && key !== done[i]) {
        redraws++;
        done[i] = null;
      }
      if (done[i] === null && joined[i]) done[i] = key;
    });
  }
  return redraws;
}

const chroma: StandardGame = {
  grade(input, ctx) {
    const p = input.puzzle as Of<"flow">;
    if (input.graded.isCorrect) {
      const redraws = flowRedraws(p, input.drafts);
      // flowRev 5 (22 Dec 2026): speed 30, and 20 less 4 for each finished connection broken, Undo and Reset included.
      if (usesPatternDec22(p, "flow")) {
        const s = FLOW_LANES_STD;
        return { finished: true, speed: speedPoints(s.speed, input.msLeft, input.limitMs, patternFullByS("flow", p) * 1000), bonus: redraws === null ? 0 : cleanPoints(s.clean, s.perBreak, redraws), measure: "clean", facts: { redraws } };
      }
      return { finished: true, speed: speed("flow", input), bonus: redraws === null ? 0 : cleanPoints(FLOW_STD.clean, FLOW_STD.perRedraw, redraws), measure: "clean", facts: { redraws } };
    }
    // flowRev 5: closed pairs and the squares (each bridge lane apart) on their lines, half each; loose lines earn nothing.
    if (usesPatternDec22(p, "flow")) {
      const grid = flowGrid(p), squares = flowSquares(p), walls = p.walls ?? [];
      const v = verifyFlow(p.pairs, flowPaths(p, input.answer), walls, grid, squares);
      const share = (v.pairsJoined / p.pairs.length + v.filled / flowFillTotal(grid, walls, squares)) / 2;
      return { finished: false, credit: PARTIAL_SHARE_POINTS * share, facts: { pairsClosed: v.pairsJoined, squaresOnThem: v.filled } };
    }
    return { finished: false, credit: shareCredit(ctx, flowNet(p, input.answer), p.pairs.length) };
  },
  parts: (puzzle, draft) => flowNet(puzzle as Of<"flow">, draft),
};

/* ------------------------------------------------------------------ Pipeline (pipes) */

/**
 * pipesRev 4 (7 Nov 2026, speedPipesNov7.ts): the tiles turned into their solved orientation (the stored solution's
 * side-set), wherever they are on the board (joined to the source or not), out of the tiles not in it at the deal.
 * So that random turning earns about nothing, a tile turned out of its solved orientation costs 1, and a tile turned
 * but left wrong costs 1 ÷ (its other orientations − 1), a half for most tiles: of a tile's three other orientations
 * one is right and two wrong, so a tile given a random turn is worth 0 on average. A straight's one other orientation
 * is its solved one, so turning it is always progress. A tile left as dealt counts nothing either way.
 */
function pipesPlaced(puzzle: Of<"pipes">, board: readonly { sides: number }[]): { done: number; total: number } {
  const solution = puzzle.solution ?? [];
  let total = 0;
  let net = 0;
  puzzle.tiles.forEach((tile, i) => {
    const dealt = tileOpenings(tile);
    const want = (solution[i] ?? -1) & 15;
    const now = board[i]?.sides ?? dealt;
    if (dealt === want) {
      if (now !== want) net -= 1;
      return;
    }
    total++;
    if (now === want) net += 1;
    else if (now !== dealt) {
      // The tile's other orientations: one is right, the rest wrong (a straight has one other, so it is never here).
      const others = new Set([1, 2, 3].map((t) => rotateMask(dealt, t)).filter((s) => s !== dealt)).size;
      net -= others > 1 ? 1 / (others - 1) : 0;
    }
  });
  return { done: Math.max(0, net), total };
}

/** Tiles connected to the source beyond those connected at the start, out of those that weren't. */
function pipesConnected(puzzle: Of<"pipes">, answer: string): { done: number; total: number } {
  // pipesRev 5 (patternNov15.ts): "-cell" in the log is an anticlockwise turn.
  const taps = (puzzle.pipesRev ?? 0) >= 1 ? decodePipesTurns(answer, puzzle.tiles.length, usesPatternNov15(puzzle, "pipes")) : null;
  const board = taps ? pipesAfterTurns(puzzle.tiles, taps) : decodeSides(puzzle.tiles, answer);
  if (usesPipesPlaced(puzzle) && puzzle.solution?.length === puzzle.tiles.length) return pipesPlaced(puzzle, board);
  const cols = pipesDims(puzzle).cols;
  const start = gradePipesBoard(puzzle.source, decodeSides(puzzle.tiles, ""), cols).connected;
  const now = gradePipesBoard(puzzle.source, board, cols).connected;
  return { done: Math.max(0, now - start), total: puzzle.tiles.length - start };
}

/** pipesRev 6: the pipes joined to the source with every opening answered, beyond the deal's; the water adds nothing. */
function pipesSealed(p: Of<"pipes">, sides: readonly number[]): { done: number; total: number } {
  const { cols, rows } = pipesDims(p);
  const start = sealedPipes(p.tiles.map((t) => tileOpenings(t)), p.source, cols, rows).sealed;
  return { done: Math.max(0, sealedPipes(sides, p.source, cols, rows).sealed - start), total: p.tiles.length - start };
}

const pipeline: StandardGame = {
  grade(input, ctx) {
    const p = input.puzzle as Of<"pipes">;
    if (usesPatternDec22(p, "pipes")) {
      const s = PIPES_VALVE_STD;
      if (input.graded.isCorrect) return { finished: true, speed: speedPoints(s.speed, input.msLeft, input.limitMs, patternFullByS("pipes", p as { level?: unknown }) * 1000), bonus: parPoints(s.turns, num(input.graded.extra, "turns") ?? Infinity, p.par ?? 0), measure: "par" };
      const { done, total } = pipesSealed(p, runPipes(p, decodePipesLog(input.answer, p.tiles.length), input.limitMs).sides);
      return { finished: false, credit: total > 0 ? (PARTIAL_SHARE_POINTS * done) / total : 0 };
    }
    if (input.graded.isCorrect) return { finished: true, speed: speed("pipes", input), bonus: par("pipes", num(input.graded.extra, "turns"), p.par), measure: "par" };
    const { done, total } = pipesConnected(p, input.answer);
    return { finished: false, credit: shareCredit(ctx, done, total) };
  },
  parts: (puzzle, draft) => {
    const p = puzzle as Of<"pipes">;
    return usesPatternDec22(p, "pipes") ? pipesSealed(p, runPipes(p, decodePipesLog(draft, p.tiles.length), Infinity).sides).done : pipesConnected(p, draft).done;
  },
};

/* ------------------------------------------------------------------ Heave (push) */

function heaveState(puzzle: Of<"push">, answer: string) {
  // pushRev 4 (the Pattern redesign): `counted` adds each Undo as a move; older stamps' counted is their pushes.
  const replay = pushUndoCosts(puzzle)
    ? replayPushAnswer(puzzle, answer)
    : { ...replayPush(puzzle.walls, puzzle.targets, puzzle.pusher, puzzle.crates, decodePushMoves(answer)), counted: null };
  const home = Math.max(0, replay.cratesOnTargets - cratesOnTargets(puzzle.crates, puzzle.targets));
  const gold = puzzle.gold ? replay.state.crates[puzzle.gold.crate] === puzzle.gold.target : false;
  return { replay, home, gold };
}

const heave: StandardGame = {
  grade(input, ctx) {
    const p = input.puzzle as Of<"push">;
    const { replay, home, gold } = heaveState(p, input.answer);
    if (usesPatternDec22(p, "push") && input.graded.isCorrect) {
      return { finished: true, speed: speedPoints(PUSH_PLATE_STD.speed, input.msLeft, input.limitMs, (paceFullByS(input.puzzle) ?? PUSH_PLATE_FULL_BY_S) * 1000), bonus: parPoints(PUSH_PLATE_STD.moves, replay.counted ?? replay.pushes, p.par ?? 0), measure: "par" };
    }
    const goldPts = gold ? PUSH_STD.gold : 0;
    const used = replay.counted ?? replay.pushes;
    if (input.graded.isCorrect) return { finished: true, speed: speed("push", input), bonus: goldPts + par("push", used, p.minPushes), measure: "gold crate + par" };
    const w = waste(used, p.minPushes);
    return { finished: false, credit: (PUSH_STD.perCrate * home + ctx.early(PUSH_STD.earlyPerCrate, home)) * w + goldPts, facts: { cratesPlaced: home, goldOnMark: gold, waste: w } };
  },
  parts: (puzzle, draft) => heaveState(puzzle as Of<"push">, draft).home,
};

/** This category's standard games, read by the grader (games.server.ts). */
export const PATTERN_STANDARD_GAMES: Partial<Record<PuzzleType, StandardGame>> = {
  unblock: gridlock,
  blockparty: tessellate,
  iceslide: skid,
  gravity: topsy,
  tiles: gradient,
  rings: turntable,
  laser: lightbender,
  flow: chroma,
  pipes: pipeline,
  push: heave,
};

