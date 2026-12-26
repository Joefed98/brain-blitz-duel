/**
 * Ten Drop — a number round on the shared arcade engine.
 *
 * Tiles fall in four columns; tapping one applies it to a running total. Hit
 * the target exactly to clear it; going past it resets the total to 0. The
 * ten targets and each target's tile queue are drawn from the seed at init,
 * and every queue is proven reachable by a greedy solver before it is used.
 * A tap is kind 11, `a` = column, `b` = y px; the sim finds the tile itself.
 */

import { speedBonusCurve } from "../duel/speedPar";
import {
  clampInt,
  inputRange,
  rngBelow,
  TICKS_PER_SECOND,
  type ArcadeGame,
  type ArcadeInputEvent,
  type CanvasSize,
  type InputRange,
} from "./engine";
import { bandCurve, bandMapTotal } from "./scoreBands";

/* ============================== Config ============================== */

export interface TenDropStage {
  lo: number;
  hi: number;
  /** Fall speed, 1/256 px per tick. */
  speed: number;
  /** Ticks between spawns. */
  gap: number;
  /** Tiles in one pass of the queue (it repeats until the target is met). */
  len: number;
  digitLo: number;
  digitHi: number;
  /** Operator shares, percent of tiles. */
  mul2: number;
  div2: number;
  div3: number;
  minus: number;
  minusLo: number;
  minusHi: number;
  /** One pass of digits alone must fall short of the target. */
  needOp: boolean;
  /**
   * D3 (tenRev 7 level deals only): this target's par, in ticks; the run's speed is full when the last target clears
   * by the sum of every stage's par (absent on any stage: TD_V7_FULL_BY_TICKS). Never read before tenRev 7.
   */
  parTicks?: number;
  /** tenRev 9: the tiles the deal's proved route applies for this target (the efficiency par is their sum). */
  parTiles?: number;
}

/**
 * Digits are sparse (about half the tiles) and spread over 1–10 with no value
 * repeated back to back; every stage needs an operator, because one pass of
 * digits alone always falls short of the target.
 */
const EASY = { digitLo: 1, digitHi: 10, mul2: 30, div2: 0, div3: 0, minus: 20, minusLo: 1, minusHi: 3, needOp: true, len: 9 };
const MID = { digitLo: 1, digitHi: 10, mul2: 25, div2: 10, div3: 0, minus: 15, minusLo: 1, minusHi: 4, needOp: true, len: 12 };
const HARD = { digitLo: 1, digitHi: 10, mul2: 22, div2: 10, div3: 8, minus: 15, minusLo: 1, minusHi: 5, needOp: true, len: 14 };

export const TD_CONFIG = {
  runSeconds: 90,
  worldW: 360,
  worldH: 520,
  cols: 4,
  tileW: 76,
  tileH: 64,
  /** Extra px around a tile that still counts as a tap on it. */
  tapSlack: 8,
  /** A new tile never lands in the same column as the last two. */
  avoidRecentCols: 2,
  shakeTicks: 18,
  clearHoldTicks: 30,
  pointsPerTarget: 13,
  /** Up to this many points for clearing all ten, by sim time of the last clear. */
  clearBonus: 20,
  /** Rejection-sampling attempts per segment before the built-in fallback. */
  maxSegmentTries: 1000,
  stages: [
    { lo: 19, hi: 25, speed: 288, gap: 34, ...EASY },
    { lo: 19, hi: 25, speed: 312, gap: 34, ...EASY },
    { lo: 19, hi: 25, speed: 336, gap: 34, ...EASY },
    { lo: 26, hi: 45, speed: 360, gap: 31, ...MID },
    { lo: 26, hi: 45, speed: 384, gap: 31, ...MID },
    { lo: 26, hi: 45, speed: 408, gap: 31, ...MID },
    { lo: 46, hi: 80, speed: 432, gap: 28, ...HARD },
    { lo: 46, hi: 80, speed: 456, gap: 28, ...HARD },
    { lo: 80, hi: 140, speed: 480, gap: 25, ...HARD },
    { lo: 80, hi: 140, speed: 504, gap: 25, ...HARD },
  ] as readonly TenDropStage[],
} as const;

export const TD_TARGETS = TD_CONFIG.stages.length;
export const TD_RUN_TICKS = TD_CONFIG.runSeconds * TICKS_PER_SECOND;
export const TD_W = TD_CONFIG.worldW;
export const TD_H = TD_CONFIG.worldH;
export const TD_COL_W = TD_W / TD_CONFIG.cols;

export const TD_INPUT_TAP = 11;
/**
 * tenRev 8 (the Speed redesign, 14 Dec 2026): a tap names the tile it lands on by its id (`b`, in its column `a`), so
 * the lane can be drawn down to the controls on any phone while every player's run plays the same: the tile the phone
 * drew under the finger is the tile tapped. Ignored on every earlier revision (no earlier client sends it).
 */
export const TD_INPUT_TAP_TILE = 12;
/** The largest tile id a tap may name (a 90 s run spawns a few hundred). */
export const TD_TILE_ID_MAX = 4_095;
/** tenRev 9: Clear, the current total back to 0 (one action; nothing at 0). Ignored on every earlier revision. */
export const TD_INPUT_CLEAR = 13;
export const TD_INPUT_RANGES: readonly InputRange[] = [
  inputRange(TD_INPUT_TAP, [0, TD_CONFIG.cols - 1], [0, TD_H]),
  inputRange(TD_INPUT_TAP_TILE, [0, TD_CONFIG.cols - 1], [0, TD_TILE_ID_MAX]),
  inputRange(TD_INPUT_CLEAR, [0, 0], [0, 0]),
];

export const TD_DIGIT = 0;
export const TD_MUL2 = 1;
export const TD_DIV2 = 2;
export const TD_DIV3 = 3;
export const TD_MINUS = 4;

/** Log codes. */
export const TD_LOG_APPLIED = 1;
export const TD_LOG_REFUSED = 2;
export const TD_LOG_RESET = 3;
export const TD_LOG_CLEAR = 4;
export const TD_LOG_EMPTY = 5;
const LOG_KEEP = 16;

/* =============================== Tiles =============================== */

/** A queued tile packed as kind·16 + value. */
export function tdKind(tile: number): number {
  return tile >> 4;
}
export function tdValue(tile: number): number {
  return tile & 15;
}
function pack(kind: number, value: number): number {
  return (kind << 4) | value;
}

export function tdLabel(tile: number): string {
  const k = tdKind(tile);
  if (k === TD_DIGIT) return String(tdValue(tile));
  if (k === TD_MUL2) return "×2";
  if (k === TD_DIV2) return "÷2";
  if (k === TD_DIV3) return "÷3";
  return `−${tdValue(tile)}`;
}

/** The new total, or null when the tile is refused (÷ not exact, − below 0). */
export function tdApply(tile: number, total: number): number | null {
  const k = tdKind(tile);
  const v = tdValue(tile);
  if (k === TD_DIGIT) return total + v;
  if (k === TD_MUL2) return total * 2;
  if (k === TD_DIV2) return total % 2 === 0 ? total / 2 : null;
  if (k === TD_DIV3) return total % 3 === 0 ? total / 3 : null;
  return total - v >= 0 ? total - v : null;
}

/**
 * The proof solver: walk one pass of the queue in order, taking a digit when it
 * does not overshoot and a ×2 when it does not overshoot. Returns the index of
 * the tile that hits the target exactly, or -1.
 */
export function tdGreedy(target: number, queue: readonly number[]): number {
  let total = 0;
  for (let i = 0; i < queue.length; i++) {
    const tile = queue[i]!;
    const k = tdKind(tile);
    if (k !== TD_DIGIT && !(k === TD_MUL2 && total > 0)) continue;
    const r = tdApply(tile, total);
    if (r === null || r > target) continue;
    total = r;
    if (total === target) return i;
  }
  return -1;
}

export function tdDigitSum(queue: readonly number[]): number {
  let sum = 0;
  for (const tile of queue) if (tdKind(tile) === TD_DIGIT) sum += tdValue(tile);
  return sum;
}

/** Does this queue satisfy the stage's rules for this target? */
export function tdSegmentOk(stage: TenDropStage, target: number, queue: readonly number[]): boolean {
  if (tdGreedy(target, queue) < 0) return false;
  if (stage.mul2 > 0 && !queue.some((t) => tdKind(t) === TD_MUL2)) return false;
  if (stage.needOp && tdDigitSum(queue) >= target) return false;
  return true;
}

/** A guaranteed queue: digits to half the target, ×2, then the odd 1. */
function fallbackSegment(stage: TenDropStage, target: number): number[] {
  const out: number[] = [];
  if (stage.mul2 === 0) {
    let left = target;
    while (left > 0) {
      const d = Math.min(stage.digitHi, left);
      out.push(pack(TD_DIGIT, d));
      left -= d;
    }
    return out;
  }
  let half = target >> 1;
  while (half > 0) {
    const d = Math.min(stage.digitHi, half);
    out.push(pack(TD_DIGIT, d));
    half -= d;
  }
  out.push(pack(TD_MUL2, 0));
  if (target % 2 === 1) out.push(pack(TD_DIGIT, 1));
  return out;
}

export interface TenDropPlan {
  targets: number[];
  queues: number[][];
  /** Tile index the proof solver hit each target on (diagnostic). */
  proof: number[];
  /** Re-seeds each segment needed. */
  tries: number[];
  /**
   * tenRev 4 only (absent before): the queue position (mod the queue's length) of each target's gold digit,
   * one of the digits the proof solver takes, so a ten made with the gold tile is always reachable.
   */
  gold?: number[];
  /** tenRev 9 only: the one run of tiles for the whole round, in the order they fall (`queues` is empty). */
  stream?: number[];
}

/* ========== One schedule (tenRev 9, the agreed gameplay of 22 Dec 2026, docs/gameplay/games/tendrop.md) ========== */

/** The stage whose speed, gap and tiles are falling at `tick`: the run split evenly over the stages, whoever plays. */
export function tdZoneAt(tick: number, stages: readonly TenDropStage[]): number {
  return Math.min(stages.length - 1, Math.floor((Math.max(0, tick - 1) * stages.length) / TD_RUN_TICKS));
}

/** The tick each of tenRev 9's tiles arrives on, and three more for the preview at the very end. */
export function tdSpawnTicks(stages: readonly TenDropStage[]): number[] {
  const out: number[] = [];
  for (let t = 1, extra = 0; extra < TD_PREVIEW_TILES; t += stages[tdZoneAt(t, stages)]!.gap) {
    out.push(t);
    if (t > TD_RUN_TICKS) extra++;
  }
  return out;
}
/** The incoming tiles shown above the board. */
export const TD_PREVIEW_TILES = 3;

function drawTile(stage: TenDropStage, last: { digit: number }, draw: (bound: number) => number): number {
  const roll = draw(100);
  if (roll < stage.mul2) return pack(TD_MUL2, 0);
  if (roll < stage.mul2 + stage.div2) return pack(TD_DIV2, 0);
  if (roll < stage.mul2 + stage.div2 + stage.div3) return pack(TD_DIV3, 0);
  if (roll < stage.mul2 + stage.div2 + stage.div3 + stage.minus) return pack(TD_MINUS, stage.minusLo + draw(stage.minusHi - stage.minusLo + 1));
  let v = stage.digitLo + draw(stage.digitHi - stage.digitLo + (last.digit < 0 ? 1 : 0));
  if (last.digit >= 0 && v >= last.digit) v++;
  last.digit = v;
  return pack(TD_DIGIT, v);
}

/** tenRev 9's targets (one a stage, never the same twice running) and its one run of tiles. The deal proves the route. */
function buildStreamPlan(seed: number, stages: readonly TenDropStage[]): { rng: number; plan: TenDropPlan } {
  let rng = seed | 0;
  const draw = (bound: number): number => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const targets: number[] = [];
  for (const stage of stages) {
    let target = stage.lo + draw(stage.hi - stage.lo + 1);
    if (target === targets.at(-1)) target = target < stage.hi ? target + 1 : target - 1;
    targets.push(target);
  }
  const last = { digit: -1 };
  const stream = tdSpawnTicks(stages).map((t) => drawTile(stages[tdZoneAt(t, stages)]!, last, draw));
  return { rng, plan: { targets, queues: [], proof: [], tries: [], stream } };
}

/** tenRev 9: the next tiles to fall, first the next one. */
export function tdIncoming(state: Pick<TenDropState, "plan" | "queueIndex">, count = TD_PREVIEW_TILES): number[] {
  return state.plan.stream?.slice(state.queueIndex, state.queueIndex + count) ?? [];
}

function buildPlan(seed: number, stages: readonly TenDropStage[] = TD_CONFIG.stages): { rng: number; plan: TenDropPlan } {
  let rng = seed | 0;
  const draw = (bound: number): number => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const targets: number[] = [];
  const queues: number[][] = [];
  const proof: number[] = [];
  const tries: number[] = [];
  for (const stage of stages) {
    let target = 0;
    let queue: number[] = [];
    let attempt = 0;
    for (; attempt < TD_CONFIG.maxSegmentTries; attempt++) {
      target = stage.lo + draw(stage.hi - stage.lo + 1);
      queue = [];
      let lastDigit = -1;
      for (let i = 0; i < stage.len; i++) {
        const roll = draw(100);
        let tile: number;
        if (roll < stage.mul2) tile = pack(TD_MUL2, 0);
        else if (roll < stage.mul2 + stage.div2) tile = pack(TD_DIV2, 0);
        else if (roll < stage.mul2 + stage.div2 + stage.div3) tile = pack(TD_DIV3, 0);
        else if (roll < stage.mul2 + stage.div2 + stage.div3 + stage.minus)
          tile = pack(TD_MINUS, stage.minusLo + draw(stage.minusHi - stage.minusLo + 1));
        else {
          // Spread digits: never the same value twice in a row.
          let v = stage.digitLo + draw(stage.digitHi - stage.digitLo + (lastDigit < 0 ? 1 : 0));
          if (lastDigit >= 0 && v >= lastDigit) v++;
          lastDigit = v;
          tile = pack(TD_DIGIT, v);
        }
        queue.push(tile);
      }
      if (tdSegmentOk(stage, target, queue)) break;
    }
    if (attempt >= TD_CONFIG.maxSegmentTries) queue = fallbackSegment(stage, target);
    targets.push(target);
    queues.push(queue);
    proof.push(tdGreedy(target, queue));
    tries.push(attempt + 1);
  }
  return { rng, plan: { targets, queues, proof, tries } };
}

/* ================================ State ================================ */

export interface TenDropTile {
  id: number;
  col: number;
  /** Top edge, 1/256 px. */
  y: number;
  tile: number;
  shakeUntil: number;
  /** tenRev 4: a gold digit (absent otherwise). */
  gold?: true;
}

export interface TenDropState {
  tick: number;
  rng: number;
  plan: TenDropPlan;
  stage: number;
  total: number;
  /** Position in the current target's queue (keeps counting past one pass). */
  queueIndex: number;
  spawnIn: number;
  nextId: number;
  recentCols: number[];
  tiles: TenDropTile[];
  cleared: number;
  resets: number;
  refused: number;
  taps: number;
  resetTick: number;
  clearTick: number;
  /** Recent events, packed tick·64 + code·8 + extra (0–7). */
  log: number[];
  /**
   * Score revision (TEN_DROP_SCORE_REV; absent on stored runs): 1 = the Oct 2026
   * puzzle shape. Scoring only: play, checkpoints and the replay are unchanged.
   */
  scoreRev?: number;
  /** tenRev 4 (absent before): gold tens, targets cleared by tapping a gold tile (the tile that makes the total). */
  goldTens?: number;
  /**
   * tenRev 5 (the scoring standard, absent before): the sum over cleared targets of the ticks left on the run when each
   * cleared (TD_RUN_TICKS − clear tick), for the unfinished score's "how early" extras. Scoring only.
   */
  earlyTicks?: number;
  /** tenRev 9 (absent before): tiles applied (an overshoot too) plus clears, and the clears alone. */
  actions?: number;
  clears?: number;
  /**
   * The Speed overhaul's levels (15 Nov 2026): the level's stages (targets, speeds, operator shares), from the
   * puzzle's `tenLevel`. Absent: today's ten (every older round and Normal).
   */
  lv?: TenDropStage[];
}

/** A run's stages: its level's, else today's ten. */
export function tdStagesOf(state: Pick<TenDropState, "lv">): readonly TenDropStage[] {
  return state.lv ?? TD_CONFIG.stages;
}

/** How many targets a run holds: its level's count, else ten. */
export function tdTargetsOf(state: Pick<TenDropState, "lv">): number {
  return state.lv?.length ?? TD_TARGETS;
}

function init(seed: number, stages?: readonly TenDropStage[], stream = false): TenDropState {
  const built = stream && stages ? buildStreamPlan(seed, stages) : buildPlan(seed, stages);
  const base = {
    tick: 0,
    rng: built.rng,
    plan: built.plan,
    stage: 0,
    total: 0,
    queueIndex: 0,
    spawnIn: 0,
    nextId: 0,
    recentCols: [],
    tiles: [],
    cleared: 0,
    resets: 0,
    refused: 0,
    taps: 0,
    resetTick: -100,
    clearTick: -100,
    log: [] as number[],
  };
  return stages ? { ...base, lv: stages.map((stage) => ({ ...stage })) } : base;
}

function isOver(state: TenDropState): boolean {
  return state.tick >= TD_RUN_TICKS ||
    (state.cleared >= tdTargetsOf(state) && state.tick - state.clearTick >= TD_CONFIG.clearHoldTicks);
}

/** Completion holds are gameplay time, not a paused client clock. */
export function tenDropHolding(state: TenDropState): boolean {
  if (state.actions !== undefined) return state.cleared > 0 && state.tick - state.clearTick <= TD_CONFIG.clearHoldTicks;
  return state.cleared > state.stage && state.tick - state.clearTick <= TD_CONFIG.clearHoldTicks;
}

function pushLog(log: number[], tick: number, code: number, extra: number): number[] {
  const out = [...log, tick * 64 + code * 8 + clampInt(extra, 0, 7)];
  return out.length > LOG_KEEP ? out.slice(out.length - LOG_KEEP) : out;
}

export function unpackTdLog(entry: number): { tick: number; code: number; extra: number } {
  return { tick: Math.floor(entry / 64), code: Math.floor(entry / 8) % 8, extra: entry % 8 };
}

/**
 * tenRev 9's tick: the tiles fall on one schedule for everyone, whatever has been cleared (their speed, gap and lane come
 * from the tick alone). A target made banks at once and the next starts from 0 with the same tiles still falling. Taps
 * name their tile; a tile that can't apply stays; Clear puts the total back to 0.
 */
function stepStream(state: TenDropState, input: ArcadeInputEvent | null): TenDropState {
  const c = TD_CONFIG;
  const stages = tdStagesOf(state);
  const tick = state.tick + 1;
  const zone = stages[tdZoneAt(tick, stages)]!;
  const next: TenDropState = { ...state, tick };
  let tiles = state.tiles.map((t) => ({ ...t, y: t.y + zone.speed })).filter((t) => t.y < c.worldH * 256);
  let spawnIn = state.spawnIn - 1;
  if (spawnIn <= 0) {
    const free: number[] = [];
    for (let col = 0; col < c.cols; col++) if (!state.recentCols.includes(col)) free.push(col);
    const pick = rngBelow(state.rng, free.length);
    next.rng = pick.state;
    const col = free[pick.value]!;
    tiles = [...tiles, { id: state.nextId, col, y: -c.tileH * 256, tile: state.plan.stream![state.queueIndex]!, shakeUntil: 0 }];
    next.nextId = state.nextId + 1;
    next.queueIndex = state.queueIndex + 1;
    next.recentCols = [...state.recentCols, col].slice(-c.avoidRecentCols);
    spawnIn = zone.gap;
  }
  next.spawnIn = spawnIn;
  next.tiles = tiles;
  if (!input || state.cleared >= tdTargetsOf(state)) return next;
  if (input.k === TD_INPUT_CLEAR) {
    if (state.total === 0) return next;
    next.total = 0;
    next.actions = state.actions! + 1;
    next.clears = state.clears! + 1;
    return next;
  }
  if (input.k !== TD_INPUT_TAP_TILE) return next;
  next.taps += 1;
  const col = clampInt(input.a, 0, c.cols - 1);
  const hit = tiles.findIndex((t) => t.col === col && t.id === input.b);
  if (hit < 0) {
    next.log = pushLog(next.log, tick, TD_LOG_EMPTY, col);
    return next;
  }
  const result = tdApply(tiles[hit]!.tile, state.total);
  if (result === null) {
    next.refused += 1;
    next.tiles = tiles.map((x, i) => (i === hit ? { ...x, shakeUntil: tick + c.shakeTicks } : x));
    next.log = pushLog(next.log, tick, TD_LOG_REFUSED, col);
    return next;
  }
  next.actions = state.actions! + 1;
  next.tiles = tiles.filter((_, i) => i !== hit);
  const target = state.plan.targets[state.stage]!;
  if (result > target) {
    next.total = 0;
    next.resets += 1;
    next.resetTick = tick;
    next.log = pushLog(next.log, tick, TD_LOG_RESET, col);
  } else if (result === target) {
    next.cleared += 1;
    next.clearTick = tick;
    next.log = pushLog(next.log, tick, TD_LOG_CLEAR, col);
    const more = next.cleared < tdTargetsOf(state);
    next.stage = more ? state.stage + 1 : state.stage;
    next.total = more ? 0 : result;
  } else {
    next.total = result;
    next.log = pushLog(next.log, tick, TD_LOG_APPLIED, col);
  }
  return next;
}

function step(state: TenDropState, input: ArcadeInputEvent | null): TenDropState {
  if (isOver(state)) return state;
  if (state.actions !== undefined) return stepStream(state, input);
  const c = TD_CONFIG;
  const tick = state.tick + 1;
  if (state.cleared > state.stage) {
    // Log collection happens outside the sim; no gameplay input is applied here.
    if (tick - state.clearTick <= c.clearHoldTicks) return { ...state, tick };
    state = { ...state, stage: state.stage + 1, total: 0, queueIndex: 0,
      tiles: [], recentCols: [], spawnIn: 1 };
  }
  const stage = tdStagesOf(state)[state.stage];
  if (!stage) return { ...state, tick };
  const next: TenDropState = { ...state, tick };

  // Fall, then drop anything past the bottom (no penalty).
  let tiles = state.tiles
    .map((t) => ({ ...t, y: t.y + stage.speed }))
    .filter((t) => t.y < c.worldH * 256);

  // Spawn.
  let spawnIn = state.spawnIn - 1;
  if (spawnIn <= 0) {
    const queue = state.plan.queues[state.stage]!;
    const tile = queue[state.queueIndex % queue.length]!;
    const free: number[] = [];
    for (let col = 0; col < c.cols; col++) if (!state.recentCols.includes(col)) free.push(col);
    const pick = rngBelow(state.rng, free.length);
    next.rng = pick.state;
    const col = free[pick.value]!;
    const gold = state.plan.gold;
    const isGold = !!gold && state.queueIndex % queue.length === gold[state.stage];
    tiles = [...tiles, isGold
      ? { id: state.nextId, col, y: -c.tileH * 256, tile, shakeUntil: 0, gold: true as const }
      : { id: state.nextId, col, y: -c.tileH * 256, tile, shakeUntil: 0 }];
    next.nextId = state.nextId + 1;
    next.queueIndex = state.queueIndex + 1;
    next.recentCols = [...state.recentCols, col].slice(-c.avoidRecentCols);
    spawnIn = stage.gap;
  }
  next.spawnIn = spawnIn;
  next.tiles = tiles;

  const byTile = input?.k === TD_INPUT_TAP_TILE && (state.scoreRev ?? 0) >= TEN_DROP_LANE_REV;
  if (input && (input.k === TD_INPUT_TAP || byTile)) {
    next.taps += 1;
    const col = clampInt(input.a, 0, c.cols - 1);
    let hit = -1;
    if (byTile) {
      // tenRev 8: the named tile, if it is still on the board in that column.
      hit = tiles.findIndex((t) => t.col === col && t.id === input.b);
    } else {
      const ty = clampInt(input.b, 0, c.worldH) * 256;
      const slack = c.tapSlack * 256;
      for (let i = 0; i < tiles.length; i++) {
        const t = tiles[i]!;
        if (t.col !== col) continue;
        if (ty < t.y - slack || ty > t.y + c.tileH * 256 + slack) continue;
        if (hit < 0 || t.y > tiles[hit]!.y) hit = i;
      }
    }
    if (hit < 0) {
      next.log = pushLog(next.log, tick, TD_LOG_EMPTY, col);
    } else {
      const t = tiles[hit]!;
      const result = tdApply(t.tile, state.total);
      if (result === null) {
        next.refused += 1;
        next.tiles = tiles.map((x, i) => (i === hit ? { ...x, shakeUntil: tick + c.shakeTicks } : x));
        next.log = pushLog(next.log, tick, TD_LOG_REFUSED, col);
      } else {
        next.tiles = tiles.filter((_, i) => i !== hit);
        const target = state.plan.targets[state.stage]!;
        if (result > target) {
          next.total = 0;
          next.resets += 1;
          next.resetTick = tick;
          next.log = pushLog(next.log, tick, TD_LOG_RESET, col);
        } else if (result === target) {
          next.cleared += 1;
          next.clearTick = tick;
          next.total = result;
          next.log = pushLog(next.log, tick, TD_LOG_CLEAR, col);
          if (state.goldTens !== undefined && t.gold) next.goldTens = state.goldTens + 1;
          if (state.earlyTicks !== undefined) next.earlyTicks = state.earlyTicks + Math.max(0, TD_RUN_TICKS - tick);
        } else {
          next.total = result;
          next.log = pushLog(next.log, tick, TD_LOG_APPLIED, col);
        }
      }
    }
  }
  return next;
}

/** Tenfall's puzzle-shape score revision (stamped as `tenRev` on new puzzles). */
export const TEN_DROP_SCORE_REV = 1;
/** Rev 1: overshoots (resets) that cost nothing on an unfinished run. */
export const TD_REV1_FREE_RESETS = 5;

/** The run's starting state under a score revision (0 / absent = the original 13 per target). */
export function tenDropInit(seed: number, scoreRev?: number, stages?: readonly TenDropStage[] | null): TenDropState {
  // tenRev 9: every deal carries its stages (Normal too), one run of tiles and the two counters.
  if ((scoreRev ?? 0) >= TEN_DROP_STREAM_REV) return { ...init(seed, stages ?? TD_NORMAL_STREAM_STAGES, true), scoreRev: scoreRev!, actions: 0, clears: 0 };
  // A level's stages (the puzzle's `tenLevel`, tenRev 6 rounds only); absent, today's ten exactly.
  // tenRev 7 (D3) reads the level's stages as tenRev 6 does.
  const state = init(seed, stages && (scoreRev === TEN_DROP_RESET_REV || scoreRev === TEN_DROP_REACH_REV || scoreRev === TEN_DROP_LANE_REV) ? stages : undefined);
  if (scoreRev && scoreRev >= TEN_DROP_DEPTH_REV) {
    // tenRev 4: the same plan and rng as tenRev 3, plus each target's gold position (from a hash of the seed,
    // never the rng stream).
    const withGold = { ...state, plan: { ...state.plan, gold: tdGoldPlan(seed, state.plan) }, scoreRev, goldTens: 0 };
    // tenRev 5 (the scoring standard): the same run, plus the early-clear sum the score reads.
    return scoreRev >= TEN_DROP_STANDARD_REV ? { ...withGold, earlyTicks: 0 } : withGold;
  }
  return scoreRev && scoreRev >= TEN_DROP_SCORE_REV ? { ...state, scoreRev } : state;
}

/**
 * Fewest tiles that must arrive (the hitting tile included) to clear `target` from the queue's first tile and a
 * total of 0, over the repeating queue (an overshoot resets to 0, as in play). With `gold` ≥ 0 the ten must be
 * made by the tile at that queue position (a gold ten). Integer only; TD_ARRIVALS_NONE when it can't be done.
 */
export const TD_ARRIVALS_NONE = 1 << 20;
export function tdMinArrivals(queue: readonly number[], target: number, gold = -1): number {
  const n = queue.length;
  // V[j·target + r]: fewest arrivals from position j with total r (< target).
  const V = new Int32Array(n * target).fill(TD_ARRIVALS_NONE);
  for (let pass = 0; pass < 64; pass++) {
    let changed = false;
    for (let j = n - 1; j >= 0; j--) {
      const nx = ((j + 1) % n) * target;
      const finishes = gold < 0 || j === gold;
      for (let r = 0; r < target; r++) {
        let v = 1 + V[nx + r]!;
        const res = tdApply(queue[j]!, r);
        if (res !== null) {
          // A ten made by another tile (when it must be the gold one) is not this line.
          const take = res === target ? (finishes ? 1 : TD_ARRIVALS_NONE) : 1 + V[nx + (res > target ? 0 : res)]!;
          if (take < v) v = take;
        }
        if (v > TD_ARRIVALS_NONE) v = TD_ARRIVALS_NONE;
        if (v < V[j * target + r]!) {
          V[j * target + r] = v;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return V[0]!;
}

/** Integer mix (murmur3 finaliser) for the gold positions; integer only. */
function tdMix(x: number): number {
  let h = x | 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** A gold ten costs the fastest line this many extra tiles (first choice), else up to TD_GOLD_DETOUR_FAR, else any. */
export const TD_GOLD_DETOUR: readonly [number, number] = [1, 2];
export const TD_GOLD_DETOUR_FAR = 6;

const goldCache = new Map<string, number[]>();

/**
 * tenRev 4: each target's gold digit, as a queue position (mod the queue's length; it repeats every pass). It is
 * a digit that can make the ten (proved by tdMinArrivals from the stage's first tile and a total of 0), preferring
 * one whose gold ten costs the fastest line TD_GOLD_DETOUR more tiles (then up to TD_GOLD_DETOUR_FAR, then any),
 * so a gold ten is a plan, not an accident; among those, picked by a hash of (seed, target), never the rng.
 * Pure and integer only (cached by seed and plan).
 */
export function tdGoldPlan(seed: number, plan: TenDropPlan): number[] {
  const key = `${seed}|${plan.targets.join(",")}`;
  const hit = goldCache.get(key);
  if (hit) return [...hit];
  const out = plan.queues.map((queue, i) => {
    const target = plan.targets[i]!;
    const base = tdMinArrivals(queue, target);
    const near: number[] = [];
    const far: number[] = [];
    const free: number[] = [];
    for (let j = 0; j < queue.length; j++) {
      if (tdKind(queue[j]!) !== TD_DIGIT) continue;
      const cost = tdMinArrivals(queue, target, j);
      if (cost >= TD_ARRIVALS_NONE) continue;
      const extra = cost - base;
      if (extra >= TD_GOLD_DETOUR[0] && extra <= TD_GOLD_DETOUR[1]) near.push(j);
      else if (extra > TD_GOLD_DETOUR[1] && extra <= TD_GOLD_DETOUR_FAR) far.push(j);
      else if (extra <= 0) free.push(j);
    }
    const pool = near.length ? near : far.length ? far : free;
    if (pool.length === 0) return -1;
    return pool[tdMix((seed ^ Math.imul(i + 1, 0x9e3779b1)) | 0) % pool.length]!;
  });
  if (goldCache.size > 32) goldCache.clear();
  goldCache.set(key, out);
  return [...out];
}

/**
 * Original: 13 per target; all ten adds speedBonusCurve(20, run ticks − clear tick, run ticks). Cap 150.
 * Rev 1: all ten = 120 + speedBonusCurve(30, …) (the full 30 when the last clears by 45 s);
 * otherwise floor(110 × targets ÷ 9) − 2 per reset beyond 5, so nine is 110.
 */
export function tenDropScore(cleared: number, clearTick = TD_RUN_TICKS, scoreRev = 0, resets = 0, goldTens = 0, earlyTicks = 0, targets = TD_TARGETS, reach?: TdReach): number {
  // A level's own count (tenRev 6 levels only; every other run has ten).
  if (scoreRev >= TEN_DROP_STANDARD_REV) return tdStandardScore(clampInt(cleared, 0, targets), clearTick, resets, goldTens, earlyTicks, scoreRev >= TEN_DROP_RESET_REV, targets, scoreRev >= TEN_DROP_REACH_REV ? reach ?? { fullByTicks: TD_V7_FULL_BY_TICKS, goldFull: tdV7GoldFull(targets) } : undefined);
  const n = clampInt(cleared, 0, TD_TARGETS);
  if (scoreRev >= TEN_DROP_SCORE_REV) {
    if (n >= TD_TARGETS) {
      const left = clampInt(TD_RUN_TICKS - clearTick, 0, TD_RUN_TICKS);
      if (scoreRev >= TEN_DROP_DEPTH_REV) {
        return clampInt(120 + speedBonusCurve(30, left, TD_RUN_TICKS) + tdStretchBonus(left) + tdGoldBonus(goldTens), 0, TD_DEPTH_MAX);
      }
      return clampInt(120 + speedBonusCurve(30, left, TD_RUN_TICKS), 0, 150);
    }
    // Overshoots beyond the first TD_REV1_FREE_RESETS cost 2 each, so mashing tiles earns about nothing
    // (tenRev 3: beyond TD_REV3_FREE_RESETS, TD_REV3_RESET_COST each).
    const cost = scoreRev >= TEN_DROP_RAW_REV
      ? TD_REV3_RESET_COST * Math.max(0, resets - TD_REV3_FREE_RESETS)
      : 2 * Math.max(0, resets - TD_REV1_FREE_RESETS);
    return clampInt(Math.floor((110 * n) / (TD_TARGETS - 1)) - cost, 0, 110);
  }
  let total = n * TD_CONFIG.pointsPerTarget;
  if (n >= TD_TARGETS) {
    const left = clampInt(TD_RUN_TICKS - clearTick, 0, TD_RUN_TICKS);
    total += speedBonusCurve(TD_CONFIG.clearBonus, left, TD_RUN_TICKS);
  }
  return clampInt(total, 0, 150);
}

function score(state: TenDropState): number {
  if (state.actions !== undefined) return tdStreamScore(state).score;
  const raw = tenDropScore(state.cleared, state.clearTick, state.scoreRev ?? 0, state.resets, state.goldTens ?? 0, state.earlyTicks ?? 0, tdTargetsOf(state), tdReachOf(state));
  return state.scoreRev === TEN_DROP_BANDS_REV ? bandMapTotal(TEN_DROP_BANDS_MAP, raw) : raw;
}

/**
 * tenRev 2 (score bands, 19 Oct 2026, docs/scoring-targets.md): tenRev 1 play and scoring, then the total mapped
 * so the simulated average / good / great / near-perfect players' 97 / 128 / 135 / 137 land about 70 / 100 / 120 /
 * 140; 0 stays 0 and only a clear with the full speed part (150) is 150.
 */
export const TEN_DROP_BANDS_REV = 2;
export const TEN_DROP_BANDS_MAP = bandCurve([0, 97, 128, 135, 137, 150], [0, 70, 100, 120, 140, 150]);

/**
 * tenRev 3 (scoring report batch 2, 20 Oct 2026, docs/scoring-targets.md): tenRev 1 play and its raw score, with
 * no map (tenRev 2's map squashed a clear of all ten to about 93 and jumped 20 points between raw 135 and 137):
 * all ten = 120 + speedBonusCurve(30, …), unfinished floor(110 × targets ÷ 9), so nine is 110. Overshoots beyond
 * the first TD_REV3_FREE_RESETS cost TD_REV3_RESET_COST each (was 2 beyond 5), so random tapping (6–23 resets)
 * stays near 0 while the simulated players (0–6) lose little.
 */
export const TEN_DROP_RAW_REV = 3;
export const TD_REV3_FREE_RESETS = 4;
export const TD_REV3_RESET_COST = 5;

/**
 * tenRev 4 (depth to 200, 25 Oct 2026, docs/depth/d2-number-tenfall.md): tenRev 3's plan, play and unfinished
 * score (at most 110, the same reset cost, no gold), plus gold tiles (one gold digit per target's queue, repeating
 * every pass, `plan.gold`, tdGoldPlan; a gold ten is a target made exactly by tapping the gold tile, `goldTens`)
 * and a finish scored to TD_DEPTH_MAX (200):
 * all ten = 120 + speedBonusCurve(30, …) (tenRev 3: the full 30 with half the clock left)
 *   + tdStretchBonus: up to TD_STRETCH_MAX, quadratic in the time left beyond TD_STRETCH_FROM ticks, full at
 *     TD_STRETCH_FROM + TD_STRETCH_SPAN: from the last clear at 66 s to 52 s. tenRev 3's full-speed point (45 s)
 *     is about a board's fastest possible clear (every needed tile tapped the tick it arrives: 37–52 s on room
 *     seeds), so the stretch rides the seconds just before it, where only near-flawless play reaches.
 *   + tdGoldBonus: TD_GOLD_POINTS per gold ten, at most TD_GOLD_MAX.
 * Tuned on kit players (scripts/tendrop-depth-bands.ts): good 129 → 137, near-perfect 141 → 158, elite with
 * gold up to about 188, a scripted best run 198–200.
 */
export const TEN_DROP_DEPTH_REV = 4;
export const TD_STRETCH_MAX = 25;
/** Ticks left at the last clear where the stretch starts (66 s into the run). */
export const TD_STRETCH_FROM = 1440;
/** Ticks over which the stretch rises to its full value (full at 52 s). */
export const TD_STRETCH_SPAN = 840;
export const TD_GOLD_POINTS = 5;
export const TD_GOLD_MAX = 25;
export const TD_DEPTH_MAX = 200;

/** tenRev 4's speed stretch for `left` ticks on the clock at the last clear. */
export function tdStretchBonus(left: number): number {
  const d = clampInt(left - TD_STRETCH_FROM, 0, TD_STRETCH_SPAN);
  return Math.floor((TD_STRETCH_MAX * d * d) / (TD_STRETCH_SPAN * TD_STRETCH_SPAN));
}

/** tenRev 4's gold part for a finished run: TD_GOLD_POINTS per gold ten, at most TD_GOLD_MAX. */
export function tdGoldBonus(goldTens: number): number {
  return Math.min(TD_GOLD_MAX, TD_GOLD_POINTS * clampInt(goldTens, 0, TD_TARGETS));
}

/**
 * tenRev 5 (the scoring standard, 27 Oct 2026, docs/scoring-standard.md "Number decisions"): tenRev 4's plan, play and
 * gold tiles, scored on the standard's shape in whole numbers:
 *   unfinished = 12 per target cleared + up to 1 each for how early it cleared ((run ticks − clear tick) ÷ run ticks,
 *                summed as `earlyTicks`) + 2 per gold ten, less tenRev 3's reset cost (5 per reset after the first 4),
 *                at most 130;
 *   all ten    = 150 + speed (30 when the last clears by 60 s, then evenly to 0 at the buzzer) + 2 per gold ten (≤ 20).
 */
export const TEN_DROP_STANDARD_REV = 5;
export const TD_STD_TARGET_POINTS = 12;
export const TD_STD_FINISH = 150;
export const TD_STD_SPEED_POINTS = 30;
/** The run tick by which the last clear earns the full speed points (60 s). */
export const TD_STD_FULL_BY_TICKS = 3600;
export const TD_STD_GOLD_POINTS = 2;
export const TD_STD_GOLD_MAX = 20;
export const TD_STD_UNFINISHED_CAP = 130;

/** tenRev 5's speed points for `left` ticks on the run at the last clear. */
export function tdStandardSpeed(left: number): number {
  const window = TD_RUN_TICKS - TD_STD_FULL_BY_TICKS;
  return Math.floor((TD_STD_SPEED_POINTS * clampInt(left, 0, window)) / window);
}

/** tenRev 5's gold part: TD_STD_GOLD_POINTS per gold ten, at most TD_STD_GOLD_MAX (finished or not). */
export function tdStandardGold(goldTens: number): number {
  return Math.min(TD_STD_GOLD_MAX, TD_STD_GOLD_POINTS * clampInt(goldTens, 0, 12));
}

/**
 * tenRev 6 (the Speed overhaul, 15 Nov 2026, docs/design/game-reviews/speed.md "Tenfall"): tenRev 5's play, plan, gold
 * tiles and every number, except that resets cost on a finished run too (tenRev 5 charged them only when the run was
 * unfinished, so mashing to the last target cost nothing): all ten = 150 + speed + gold − tenRev 3's reset cost (5 per
 * reset after the first 4), never below TD_RESET_FINISH_FLOOR, one above the best unfinished run.
 */
export const TEN_DROP_RESET_REV = 6;
export const TD_RESET_FINISH_FLOOR = TD_STD_UNFINISHED_CAP + 1;

/** tenRev 3's reset cost (5 per reset after the first 4), the one every standard stamp charges. */
export function tdResetCost(resets: number): number {
  return TD_REV3_RESET_COST * Math.max(0, resets - TD_REV3_FREE_RESETS);
}

/* ========== Reach (tenRev 7, D3, 22 Nov 2026; Joe's approval of 22 Nov 2026) ========== */

/**
 * tenRev 7 (the polish plan's D3: a Normal scoring stamp so a realistic elite under the human limits reaches 200
 * sometimes): tenRev 6's play, plan, gold tiles, reset cost and unfinished credit, except the finish's two lines:
 *   - speed full when the last target clears by TD_V7_FULL_BY_TICKS (70 s; tenRev 5 and 6: 60 s), evenly to 0 at the
 *     buzzer: the realistic elite finishes Normal's ten in a median 66 s;
 *   - gold in full at tdV7GoldFull(targets) gold tens (3 of ten: 7, 14, 20), where tenRev 5 and 6 paid 2 a gold ten
 *     up to 20 (ten gold tens, which no measured player managed: the gold tile comes once a pass of the queue).
 * A level deal may carry each target's par (`parTicks` on its stages); the run's full-by is then their sum.
 */
export const TEN_DROP_REACH_REV = 7;
/**
 * tenRev 8 (the Speed redesign, 14 Dec 2026, Joe): tenRev 7's play, plan, levels and score exactly, plus taps that name
 * their tile (TD_INPUT_TAP_TILE), so the phone draws the lanes down to the controls at its own height (the fall's
 * timing is the sim's, the same for everyone). Taps by height still play as on tenRev 7.
 */
export const TEN_DROP_LANE_REV = 8;
export const TD_V7_FULL_BY_TICKS = 4200;
/** tenRev 7: the gold tens that earn the whole gold part (3 of ten, at least 1). */
export function tdV7GoldFull(targets: number): number {
  return Math.max(1, Math.round((3 * targets) / 10));
}
export interface TdReach {
  fullByTicks: number;
  goldFull: number;
}
/** A tenRev 7 run's speed and gold lines: its stages' summed par where every stage has one, else Normal's. */
export function tdReachOf(state: Pick<TenDropState, "scoreRev" | "lv">): TdReach | undefined {
  if ((state.scoreRev ?? 0) < TEN_DROP_REACH_REV) return undefined;
  const stages = state.lv;
  const targets = tdTargetsOf(state);
  const pars = stages?.map((s) => s.parTicks);
  const fullByTicks = pars && pars.length && pars.every((t) => typeof t === "number" && t > 0) ? Math.min(TD_RUN_TICKS, pars.reduce((a, b) => a! + b!, 0)!) : TD_V7_FULL_BY_TICKS;
  return { fullByTicks, goldFull: tdV7GoldFull(targets) };
}
/**
 * tenRev 9 (the agreed gameplay, 22 Dec 2026, docs/gameplay/games/tendrop.md): one schedule of tiles for everyone
 * (stepStream), a target made banks at once, Clear, no gold tiles and no reset cost. Scored in whole numbers:
 *   all targets = 150 + speed (30 to the stages' summed `parTicks`, then evenly to 0 at the buzzer) + efficiency (20 at
 *                 the stages' summed `parTiles` or fewer, evenly to 0 at twice as many; an overshoot's tile and a Clear
 *                 each count as one, refused tiles are free);
 *   unfinished  = 130 by the share of the targets made; the running total is worth nothing.
 * Trial values: these points, TD_STREAM_FULL_BY_S and the levels (levels/speedLevels.ts TENFALL_LEVELS).
 */
export const TEN_DROP_STREAM_REV = 9;
export const TD_STREAM_POINTS = { finish: 150, speed: 30, efficiency: 20, unfinished: 130 } as const;
/** Normal's stages on tenRev 9: today's targets and speeds, with ×2 and ÷2 (÷3 is Expert's). */
export const TD_NORMAL_STREAM_STAGES: readonly TenDropStage[] = TD_CONFIG.stages.map((stage) => ({ ...stage, div3: 0 }));

export interface TdStreamScore {
  score: number;
  finished: boolean;
  speed: number;
  efficiency: number;
  parTiles: number;
  fullByTicks: number;
}
export function tdStreamScore(state: Pick<TenDropState, "cleared" | "clearTick" | "actions" | "lv">): TdStreamScore {
  const stages = state.lv ?? TD_NORMAL_STREAM_STAGES;
  const p = TD_STREAM_POINTS;
  const parTiles = stages.reduce((sum, s) => sum + (s.parTiles ?? 0), 0);
  const fullByTicks = Math.min(TD_RUN_TICKS - 1, stages.reduce((sum, s) => sum + (s.parTicks ?? 0), 0));
  const finished = state.cleared >= stages.length;
  if (!finished) return { score: Math.floor((p.unfinished * clampInt(state.cleared, 0, stages.length)) / stages.length), finished, speed: 0, efficiency: 0, parTiles, fullByTicks };
  const window = TD_RUN_TICKS - fullByTicks;
  const speed = Math.floor((p.speed * clampInt(TD_RUN_TICKS - state.clearTick, 0, window)) / window);
  const efficiency = parTiles > 0 ? Math.floor((p.efficiency * clampInt(2 * parTiles - (state.actions ?? 0), 0, parTiles)) / parTiles) : 0;
  return { score: p.finish + speed + efficiency, finished, speed, efficiency, parTiles, fullByTicks };
}

function tdReachSpeed(left: number, fullByTicks: number): number {
  const window = TD_RUN_TICKS - clampInt(fullByTicks, 0, TD_RUN_TICKS);
  if (window <= 0) return left > 0 ? TD_STD_SPEED_POINTS : 0;
  return Math.floor((TD_STD_SPEED_POINTS * clampInt(left, 0, window)) / window);
}
function tdReachGold(goldTens: number, goldFull: number): number {
  return Math.min(TD_STD_GOLD_MAX, Math.floor((TD_STD_GOLD_MAX * clampInt(goldTens, 0, 12)) / Math.max(1, goldFull)));
}

function tdStandardScore(n: number, clearTick: number, resets: number, goldTens: number, earlyTicks: number, finishCost = false, targets = TD_TARGETS, reach?: TdReach): number {
  const gold = tdStandardGold(goldTens);
  if (n >= targets) {
    const left = clampInt(TD_RUN_TICKS - clearTick, 0, TD_RUN_TICKS);
    // tenRev 7: the reach lines (the unfinished credit below is tenRev 6's).
    const full = reach ? TD_STD_FINISH + tdReachSpeed(left, reach.fullByTicks) + tdReachGold(goldTens, reach.goldFull) : TD_STD_FINISH + tdStandardSpeed(left) + gold;
    return finishCost ? clampInt(full - tdResetCost(resets), TD_RESET_FINISH_FLOOR, TD_DEPTH_MAX) : clampInt(full, 0, TD_DEPTH_MAX);
  }
  const early = clampInt(earlyTicks, 0, n * TD_RUN_TICKS);
  const cost = tdResetCost(resets);
  // A level's count spreads the same 120 over its targets (12 a target over ten: today's exactly).
  const credit = targets === TD_TARGETS
    ? Math.floor((TD_STD_TARGET_POINTS * n * TD_RUN_TICKS + early) / TD_RUN_TICKS) + gold - cost
    : Math.floor((TD_STD_TARGET_POINTS * TD_TARGETS * n * TD_RUN_TICKS + early * targets) / (targets * TD_RUN_TICKS)) + gold - cost;
  return clampInt(credit, 0, TD_STD_UNFINISHED_CAP);
}

/* ============================= Checkpoints ============================= */

export const TD_CHECKPOINT_INTERVAL = 300;

export interface TenDropCheckpointState {
  tick: number;
  stage: number;
  total: number;
  cleared: number;
  resets: number;
  taps: number;
  queueIndex: number;
  tilesHash: number;
}

export interface TenDropCheckpoint extends TenDropCheckpointState {
  checksum: number;
}

export const TD_CHECKPOINT_FIELDS = [
  "tick",
  "stage",
  "total",
  "cleared",
  "resets",
  "taps",
  "queueIndex",
  "tilesHash",
] as const;

export function tenDropCheckpoint(state: TenDropState): TenDropCheckpoint {
  let tilesHash = 0;
  for (const t of state.tiles) {
    tilesHash = (Math.imul(tilesHash, 31) + t.id * 7 + t.col + Math.imul(t.y, 3) + t.tile) | 0;
  }
  const snapshot: TenDropCheckpointState = {
    tick: state.tick,
    stage: state.stage,
    total: state.total,
    cleared: state.cleared,
    resets: state.resets,
    taps: state.taps,
    queueIndex: state.queueIndex,
    tilesHash,
  };
  let checksum = 0x811c9dc5;
  for (const value of Object.values(snapshot)) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snapshot, checksum };
}

/* =============================== Drawing =============================== */

export const TD_GOLD = "#F5B82E";

export function tdView(size: CanvasSize): { scaleX: number; scaleY: number } {
  return { scaleX: size.width / TD_W, scaleY: size.height / TD_H };
}

function draw(ctx: CanvasRenderingContext2D, state: TenDropState, size: CanvasSize): void {
  const c = TD_CONFIG;
  const { scaleX, scaleY } = tdView(size);
  ctx.save();
  ctx.clearRect(0, 0, size.width, size.height);
  ctx.scale(scaleX, scaleY);
  ctx.beginPath();
  ctx.rect(0, 0, TD_W, TD_H);
  ctx.clip();
  ctx.fillStyle = "#101016";
  ctx.fillRect(0, 0, TD_W, TD_H);
  ctx.strokeStyle = "rgba(255,255,255,0.23)";
  ctx.lineWidth = 1;
  for (let col = 1; col < c.cols; col++) {
    ctx.beginPath();
    ctx.moveTo(col * TD_COL_W, 0);
    ctx.lineTo(col * TD_COL_W, TD_H);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 28px 'JetBrains Mono', ui-monospace, monospace";
  for (const t of state.tiles) {
    const shaking = state.tick < t.shakeUntil;
    const shake = shaking ? ((state.tick % 4) - 1.5) * 3 : 0;
    const x = t.col * TD_COL_W + (TD_COL_W - c.tileW) / 2 + shake;
    const y = t.y / 256;
    const op = tdKind(t.tile) !== TD_DIGIT;
    ctx.font = `700 ${op ? 36 : 28}px 'JetBrains Mono', ui-monospace, monospace`;
    ctx.fillStyle = shaking ? "#4A1E1E" : op ? "#2A2414" : "#22222C";
    ctx.beginPath();
    ctx.roundRect(x, y, c.tileW, c.tileH, 12);
    ctx.fill();
    ctx.strokeStyle = shaking ? "#E0503C" : op ? TD_GOLD : "rgba(255,255,255,0.18)";
    ctx.lineWidth = op ? 2.5 : 1.5;
    ctx.stroke();
    ctx.fillStyle = op ? TD_GOLD : "#F2F2F2";
    ctx.fillText(tdLabel(t.tile), x + c.tileW / 2, y + c.tileH / 2 + 1);
  }
  ctx.restore();
}

export const tenDropGame: ArcadeGame<TenDropState, ArcadeInputEvent | null> = {
  key: "tendrop",
  runTicks: TD_RUN_TICKS,
  init,
  step,
  isOver,
  score,
  draw,
  inputRanges: TD_INPUT_RANGES,
};

/**
 * A level's stages (the Speed overhaul, stage 3; levels/speedLevels.ts), worked out once at the deal and stored on the
 * puzzle (`tenLevel.stages`): `targets` stages whose targets climb evenly to `maxTarget`, today's speeds and gaps
 * scaled by `speedPct` (gaps by the inverse, so tiles arrive at the same spacing), and the operators by `ops`:
 * "plusMinus" digits and minus only (no operator needed), "more" today's mix with ÷3 doubled, "all" every operator
 * evenly. Queues grow with the target so one pass can always reach it.
 */
export function tdLevelStages(level: { targets: number; maxTarget: number; ops: "plusMinus" | "more" | "all" | "times"; speedPct: number; minTarget?: number; fullByS?: number }): TenDropStage[] {
  const base = TD_CONFIG.stages;
  const out: TenDropStage[] = [];
  for (let i = 0; i < level.targets; i++) {
    const from = base[Math.min(base.length - 1, Math.floor((i * base.length) / level.targets))]!;
    // D3 (22 Nov 2026): a level may start its targets high (`minTarget`, climbing evenly to the top) and set the run's
    // full-speed time (`fullByS`, shared as each target's par); absent, the Speed overhaul's ramp.
    const hi = level.minTarget !== undefined
      ? Math.round(level.minTarget + ((level.maxTarget - level.minTarget) * i) / Math.max(1, level.targets - 1))
      : Math.max(12, Math.round((level.maxTarget * (i + 1)) / level.targets));
    const lo = Math.max(10, Math.round(hi * 0.7));
    const par = level.fullByS !== undefined ? { parTicks: Math.round((level.fullByS * 60) / level.targets) } : {};
    const speed = Math.round((from.speed * level.speedPct) / 100);
    const gap = Math.max(12, Math.round((from.gap * 100) / level.speedPct));
    const len = Math.max(from.len, Math.min(20, 8 + Math.ceil(hi / 20)));
    if (level.ops === "plusMinus") {
      out.push({ lo, hi, speed, gap, len, digitLo: 1, digitHi: 10, mul2: 0, div2: 0, div3: 0, minus: 20, minusLo: 1, minusHi: 3, needOp: false, ...par });
    } else if (level.ops === "more") {
      out.push({ ...from, lo, hi, speed, gap, len, div3: Math.max(8, from.div3 * 2), ...par });
    } else if (level.ops === "times") {
      // D3's Hard: ×2 on about three tiles in ten, ÷2 and ÷3 as the Speed overhaul's Hard.
      out.push({ ...HARD, lo, hi, speed, gap, len, mul2: 30, div2: 10, div3: 8, ...par });
    } else {
      out.push({ ...from, lo, hi, speed, gap, len, mul2: 20, div2: 12, div3: 12, minus: 15, ...par });
    }
  }
  return out;
}
