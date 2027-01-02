/**
 * Blockfall (Retro, 1 Nov 2026; docs/arcade-standard/blockfall.md): a 60-second falling-block line-clear run on the
 * arcade engine, born on the arcade scoring standard (`blockfallRev` 1).
 *
 * A 10 × 20 well (two hidden rows above it, where pieces appear). Pieces of four squares in the seven shapes come in
 * a seeded order: shuffled bags of seven drawn with the engine's PRNG from the room seed, so every player in a room
 * gets the identical sequence. The next three pieces show, one piece can be held (once per piece), and a ghost shows
 * where the falling piece lands. Gravity speeds up every 15 s (BF_GRAVITY). A piece that can no longer fall locks
 * after BF_LOCK_TICKS (a move or turn that succeeds resets the wait, at most BF_LOCK_RESETS times). Full rows clear
 * at once. A new piece that would overlap the stack tops the run out: it ends early and keeps its score.
 *
 * Inputs (one per tick, the phone's log): k1 move by `a` columns (−9…9, step by step until blocked), k2 turn (a = 1
 * clockwise, −1 the other way, with small wall kicks), k3 drop (straight to the ghost and lock), k4 hold, k5 one row
 * down.
 *
 * Scoring (blockfallRev 1, the arcade standard; 200 in all): the core 140 on a straight line, lines cleared ÷
 * BF_CORE_FULL × 140, full at the elite skill-band median (the brief's "near-flawless": the level just below Flawless); multi-line clears up to 40 (4 for two at once, 8 for
 * three, 12 for four); a low stack at the buzzer up to 20 (full with the highest block in the bottom 4 rows, 0 from
 * row 10 up, a straight line between). Any run that played scores at least 1; no input scores 0.
 */
import { BLOCKFALL6_LEVELS, BLOCKFALL7_LEVELS, BLOCKFALL_LEVELS, BLOCKFALL_LEVELS_V3, withRetroLevel, type BlockfallLv, type Blockzone6Lv } from "./retroLevels";
import type { Level } from "@/lib/levels/levels";
import { clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { ocExtraOf, withOvercharge, type OcWindow } from "./overcharge";
import { hashInts } from "./cards/cards";

/** blockfallRev 1, the first rules (60 s, hold, pads). */
export const BLOCKFALL_REV = 1;
/** blockfallRev 2, Blockzone (3 Nov 2026): 90 s, no hold, gestures only, a soft drop; the stamp rooms deal. */
export const BLOCKFALL_REV_ZONE = 2;
export const BF_W = 10;
/** Visible rows. */
export const BF_H = 20;
/** Hidden rows above the well, where pieces appear. */
export const BF_HIDDEN = 2;
export const BF_ROWS = BF_H + BF_HIDDEN;
export const BF_RUN_TICKS = 60 * 60;
/** Speed rises every 15 s. */
export const BF_LEVEL_TICKS = 15 * 60;
/** Ticks per row of gravity at each 15-second step. */
export const BF_GRAVITY = [48, 34, 24, 16] as const;
export const BF_LOCK_TICKS = 30;
export const BF_LOCK_RESETS = 15;
export const BF_PREVIEW = 3;

export const BF_INPUT_MOVE = 1;
export const BF_INPUT_TURN = 2;
export const BF_INPUT_DROP = 3;
export const BF_INPUT_HOLD = 4;
export const BF_INPUT_DOWN = 5;

export const BF_CORE_MAX = 140;
export const BF_MULTI_MAX = 40;
export const BF_LOW_MAX = 20;
/** Multi-line points by rows cleared at once (index = rows). */
export const BF_MULTI_POINTS = [0, 0, 4, 8, 12] as const;
/** Low stack: full with the stack at most this high, 0 from BF_LOW_ZERO up. */
export const BF_LOW_FULL = 4;
export const BF_LOW_ZERO = 10;
/**
 * The core is full at this many lines: the elite skill-band median in 60 s (`bun scripts/new-arcade-bands.ts blockfall`,
 * docs/arcade-standard/blockfall.md; the near-perfect median, 27, left near-perfect, elite and flawless all at 200).
 */
export const BF_CORE_FULL = 33;
/** The core's straight line (LIVE_BANDS and arcade-help-bands-check read it). */
export const BF_V1_BAND_CURVE = bandCurve([0, BF_CORE_FULL], [0, BF_CORE_MAX]);

export const BF_STD_SPEC: StdSpec = {
  field: "blockfallRev",
  rev: BLOCKFALL_REV,
  parts: [
    { key: "core", label: "Lines", max: BF_CORE_MAX, of: BF_CORE_FULL, item: "line", how: `a straight line, full at ${BF_CORE_FULL} lines` },
    { key: "multi", label: "Multi-line clears", max: BF_MULTI_MAX, of: 10, item: "clear", how: "4 for two lines at once, 8 for three, 12 for four" },
    { key: "low", label: "Low stack", max: BF_LOW_MAX, of: BF_LOW_ZERO - BF_LOW_FULL, item: "row", how: `keep the stack in the bottom ${BF_LOW_FULL} rows at the buzzer for all of it, nothing from row ${BF_LOW_ZERO} up` },
  ],
};

/* ================================ Pieces ================================ */

/** The seven shapes' cells at turn 0, in their box (x, y; y down), and the box size. */
const SHAPES: readonly { box: number; cells: readonly (readonly [number, number])[] }[] = [
  { box: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] }, // 0 bar
  { box: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] }, // 1 square
  { box: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] }, // 2 tee
  { box: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] }, // 3 step right
  { box: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] }, // 4 step left
  { box: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] }, // 5 hook left
  { box: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] }, // 6 hook right
];
export const BF_SHAPES = SHAPES.length;

/** PIECE_CELLS[shape][turn]: the four cells (x, y) in the box after `turn` clockwise quarter turns. */
const PIECE_CELLS: readonly (readonly (readonly [number, number])[])[][] = SHAPES.map((s) => {
  const out: (readonly [number, number])[][] = [];
  let cells = s.cells.map(([x, y]) => [x, y] as const);
  for (let r = 0; r < 4; r++) {
    out.push(cells);
    cells = cells.map(([x, y]) => [s.box - 1 - y, x] as const);
  }
  return out;
});

export function bfCells(shape: number, turn: number): readonly (readonly [number, number])[] {
  return PIECE_CELLS[shape]![((turn % 4) + 4) % 4]!;
}

/** The kicks tried, in order, when a turn is blocked where it stands (dx, dy; dy up is negative). */
const KICKS: readonly (readonly [number, number])[] = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [-1, -1], [1, -1]];

/** Where a new piece appears: its box's left column and top row (its lowest row is the well's first visible one). */
export function bfSpawn(shape: number): { x: number; y: number } {
  return { x: shape === 1 ? 4 : 3, y: shape === 0 ? 0 : 1 };
}

/* ================================ State ================================ */

export interface BfPiece {
  shape: number;
  turn: number;
  x: number;
  y: number;
}

export interface BfState {
  /** Stage 3 of the Retro overhaul: the level's settings (retroLevels.ts), on a level's run only; absent at Normal. */
  lv?: BlockfallLv;
  /**
   * blockfallRev 4 only (Overcharge, stage 12 O1, 3 Dec 2026): the run's seeded 8 s window and the lines cleared inside it
   * (each counts twice towards the Lines part). Absent on every earlier round.
   */
  oc?: OcWindow;
  ocExtra?: number;
  lastMulti?: number;
  backToBack?: number;
  tick: number;
  rev: number;
  /** The well, row by row from the top (BF_ROWS × BF_W): 0 empty, else shape + 1. */
  board: number[];
  piece: BfPiece;
  /** The upcoming shapes (at least BF_PREVIEW + 1); refilled a shuffled bag of seven at a time. */
  queue: number[];
  rng: number;
  /** The held shape, or −1; whether this piece already used hold. */
  hold: number;
  held: number;
  fall: number;
  lock: number;
  resets: number;
  lines: number;
  doubles: number;
  triples: number;
  quads: number;
  pieces: number;
  rejects: number;
  acted: number;
  /** 0 running, 1 the buzzer, 2 topped out. */
  ended: number;
  endTick: number;
  /** Display only: the rows cleared by the last clear (top row index first) and its tick; the last lock's tick. */
  cleared: number[];
  clearTick: number;
  lockTick: number;
  std: number;
  /** blockfallRev 2 only: the soft drop held (0/1). */
  soft?: number;
  /** blockfallRev 6 only: the points so far, the rows cleared by falls (secondary rows), and the chain now resolving. */
  pts?: number;
  chained?: number;
  chain?: BfChain | null;
  /** blockfallRev 6's level, at every level (`lv` is the older revisions' level row). */
  lv6?: Blockzone6Lv;
}

/** blockfallRev 6: a committed placement's cascade as it plays (docs/arcade-standard/blockfall.md "blockfallRev 6"). */
export interface BfChain {
  /** 1 the full rows show, about to go; 2 the loose groups fall. */
  phase: number;
  /** Ticks into this phase's step. */
  wait: number;
  /** The rows about to go (phase 1). */
  rows: number[];
  /** Whether these rows were made by a fall (secondary) rather than by the placement itself. */
  link: number;
  /** Each square's group (phase 2): 0 empty or standing on the floor, else its number. */
  groups: number[];
  /** The placement's tick: the run's end time if this chain guarantees 200. */
  placed: number;
}

function fill(rng: number, queue: number[]): number {
  const bag = [0, 1, 2, 3, 4, 5, 6];
  let r = rng;
  for (let i = bag.length - 1; i > 0; i--) {
    const d = rngBelow(r, i + 1);
    r = d.state;
    const t = bag[i]!;
    bag[i] = bag[d.value]!;
    bag[d.value] = t;
  }
  queue.push(...bag);
  return r;
}

export function bfFits(board: readonly number[], shape: number, turn: number, x: number, y: number): boolean {
  for (const [cx, cy] of bfCells(shape, turn)) {
    const gx = x + cx;
    const gy = y + cy;
    if (gx < 0 || gx >= BF_W || gy >= BF_ROWS) return false;
    if (gy >= 0 && board[gy * BF_W + gx]) return false;
  }
  return true;
}

/** The row the piece would land on (its box's top row). */
export function bfGhostY(board: readonly number[], p: BfPiece): number {
  let y = p.y;
  while (bfFits(board, p.shape, p.turn, p.x, y + 1)) y++;
  return y;
}

export function bfLevel(tick: number): number {
  return clampInt(Math.floor(tick / BF_LEVEL_TICKS), 0, BF_GRAVITY.length - 1);
}

/** The stack's height: rows from the bottom up to the highest filled square (0 empty, 20+ into the hidden rows). */
export function bfStackHeight(board: readonly number[]): number {
  for (let y = 0; y < BF_ROWS; y++) {
    for (let x = 0; x < BF_W; x++) if (board[y * BF_W + x]) return BF_ROWS - y;
  }
  return 0;
}

export function bfMultiPoints(s: Pick<BfState, "doubles" | "triples" | "quads" | "backToBack">): number {
  return s.doubles * BF_MULTI_POINTS[2] + s.triples * BF_MULTI_POINTS[3] + s.quads * BF_MULTI_POINTS[4] + (s.backToBack ?? 0) * 8;
}

/** Low-stack points for a stack height: 20 at 4 rows or lower, 0 at 10 or higher, a straight line between. */
export function bfLowPoints(height: number): number {
  return stdLine(BF_LOW_MAX, BF_LOW_ZERO - height, BF_LOW_ZERO - BF_LOW_FULL);
}

function spawn(s: BfState, shape: number): BfState {
  const at = bfSpawn(shape);
  const piece = { shape, turn: 0, x: at.x, y: at.y };
  const next = { ...s, piece, fall: 0, lock: 0, resets: 0 };
  if (!bfFits(s.board, shape, 0, at.x, at.y)) {
    next.ended = 2;
    next.endTick = s.tick;
  }
  return next;
}

function takeNext(s: BfState): { shape: number; queue: number[]; rng: number } {
  const queue = s.queue.slice();
  const shape = queue.shift()!;
  let rng = s.rng;
  if (queue.length <= BF_PREVIEW + 1) rng = fill(rng, queue);
  return { shape, queue, rng };
}

export function bfInit(seed: number): BfState {
  const queue: number[] = [];
  let rng = fill(seed | 0, queue);
  rng = fill(rng, queue);
  const shape = queue.shift()!;
  const base: BfState = {
    tick: 0, rev: BLOCKFALL_REV, board: new Array<number>(BF_ROWS * BF_W).fill(0), piece: { shape, turn: 0, x: 0, y: 0 }, queue, rng,
    hold: -1, held: 0, fall: 0, lock: 0, resets: 0, lines: 0, doubles: 0, triples: 0, quads: 0, pieces: 0, rejects: 0, acted: 0,
    ended: 0, endTick: 0, cleared: [], clearTick: 0, lockTick: 0, std: 1,
  };
  return spawn(base, shape);
}

/** Locks the piece where it is, clears full rows and brings in the next piece. */
function lockPiece(s: BfState): BfState {
  if (bfCascades(s.rev)) return cascadeLock(s);
  const board = s.board.slice();
  const p = s.piece;
  let above = true;
  for (const [cx, cy] of bfCells(p.shape, p.turn)) {
    const gy = p.y + cy;
    if (gy >= BF_HIDDEN) above = false;
    if (gy >= 0) board[gy * BF_W + p.x + cx] = p.shape + 1;
  }
  const cleared: number[] = [];
  for (let y = 0; y < BF_ROWS; y++) {
    let full = true;
    for (let x = 0; x < BF_W; x++) if (!board[y * BF_W + x]) { full = false; break; }
    if (full) cleared.push(y);
  }
  let out = board;
  if (cleared.length) {
    const kept: number[] = [];
    for (let y = 0; y < BF_ROWS; y++) if (!cleared.includes(y)) kept.push(...board.slice(y * BF_W, y * BF_W + BF_W));
    out = new Array<number>(cleared.length * BF_W).fill(0).concat(kept);
  }
  const n = cleared.length;
  let next: BfState = {
    ...s, board: out, lines: s.lines + n, doubles: s.doubles + (n === 2 ? 1 : 0), triples: s.triples + (n === 3 ? 1 : 0), quads: s.quads + (n === 4 ? 1 : 0),
    pieces: s.pieces + 1, held: 0, lockTick: s.tick,
  };
  if (s.backToBack !== undefined) {
    next.lastMulti = n >= 2 ? 1 : 0;
    next.backToBack = s.backToBack + (s.lastMulti && n >= 2 ? 1 : 0);
  }
  if (n) next = { ...next, cleared, clearTick: s.tick };
  if (above && n === 0) return { ...next, ended: 2, endTick: s.tick };
  const t = takeNext(next);
  return spawn({ ...next, queue: t.queue, rng: t.rng }, t.shape);
}

/** After a move or turn that succeeded: the lock wait starts again (a limited number of times). */
function moved(s: BfState): BfState {
  if (s.rev >= BLOCKFALL_REV_ZONE) return movedZone(s);
  if (s.resets >= BF_LOCK_RESETS) return s;
  return { ...s, lock: 0, resets: s.resets + 1 };
}

/** Applies one input to a running state (no tick advance); the rejected count rises on a move that did nothing. */
export function bfApply(s: BfState, ev: Pick<ArcadeInputEvent, "k" | "a">): BfState {
  const p = s.piece;
  switch (ev.k) {
    case BF_INPUT_MOVE: {
      const dir = ev.a < 0 ? -1 : 1;
      let x = p.x;
      for (let i = 0; i < Math.abs(ev.a); i++) {
        if (!bfFits(s.board, p.shape, p.turn, x + dir, p.y)) break;
        x += dir;
      }
      if (x === p.x) return { ...s, rejects: s.rejects + 1 };
      return moved({ ...s, piece: { ...p, x } });
    }
    case BF_INPUT_TURN: {
      const turn = (p.turn + (ev.a < 0 ? 3 : 1)) % 4;
      for (const [dx, dy] of KICKS) {
        if (p.shape === 1) return moved({ ...s, piece: { ...p, turn } });
        if (bfFits(s.board, p.shape, turn, p.x + dx, p.y + dy)) return moved({ ...s, piece: { ...p, turn, x: p.x + dx, y: p.y + dy } });
      }
      return { ...s, rejects: s.rejects + 1 };
    }
    case BF_INPUT_DROP:
      return lockPiece({ ...s, piece: { ...p, y: bfGhostY(s.board, p) } });
    case BF_INPUT_DOWN: {
      if (!bfFits(s.board, p.shape, p.turn, p.x, p.y + 1)) return { ...s, rejects: s.rejects + 1 };
      return { ...s, piece: { ...p, y: p.y + 1 }, fall: 0 };
    }
    case BF_INPUT_HOLD: {
      // Blockzone (blockfallRev 2) has no hold.
      if (s.held || s.rev === BLOCKFALL_REV_ZONE) return { ...s, rejects: s.rejects + 1 };
      if (s.hold < 0) {
        const t = takeNext(s);
        return { ...spawn({ ...s, queue: t.queue, rng: t.rng, hold: p.shape }, t.shape), held: 1 };
      }
      return { ...spawn({ ...s, hold: p.shape }, s.hold), held: 1 };
    }
    default:
      return s;
  }
}

function step(state: BfState, input: ArcadeInputEvent | null): BfState {
  if (state.rev === BLOCKFALL_REV_ZONE) return stepZone(state, input);
  if (bfCascades(state.rev)) return stepCascade(state, input);
  if (state.ended) return state;
  let s: BfState = { ...state, tick: state.tick + 1 };
  if (input && input.k >= BF_INPUT_MOVE && input.k <= BF_INPUT_DOWN) {
    s.acted = 1;
    s = bfApply(s, input);
    if (s.ended) return s;
  }
  // Gravity, then the lock wait once the piece rests.
  const p = s.piece;
  const resting = !bfFits(s.board, p.shape, p.turn, p.x, p.y + 1);
  if (resting) {
    const lock = s.lock + 1;
    if (lock >= (s.lv?.lockDelay ?? BF_LOCK_TICKS)) s = lockPiece({ ...s, lock });
    else s = { ...s, lock, fall: 0 };
  } else {
    const fall = s.fall + 1;
    if (fall >= BF_GRAVITY[bfLevel(s.tick)]!) s = { ...s, piece: { ...p, y: p.y + 1 }, fall: 0, lock: 0 };
    else s = { ...s, fall };
  }
  if (!s.ended && s.tick >= BF_RUN_TICKS) s = { ...s, ended: 1, endTick: s.tick };
  return s;
}

/* ================================ Scoring ================================ */

export function blockfallStdParts(state: BfState): StdPart[] | null {
  if (!state || !state.std) return null;
  if (state.rev === BLOCKFALL_REV_ZONE) return zoneStdParts(state);
  if (bfCascades(state.rev)) return [stdPart(state.rev === BLOCKFALL_REV_LADDER ? BF_LADDER_SPEC : BF_CASCADE_SPEC, "core", stdLine(BF6_CORE_MAX, state.pts ?? 0, bfFullPoints(state)), `${state.lines} rows, ${state.chained ?? 0} by cascade`)];
  const multi = bfMultiPoints(state);
  const clears = state.doubles + state.triples + state.quads;
  // A topped-out stack has reached the hidden rows: no low-stack points.
  const height = state.ended === 2 ? BF_ROWS : bfStackHeight(state.board);
  return [
    stdPart(BF_STD_SPEC, "core", stdLine(BF_CORE_MAX, state.lines, BF_CORE_FULL), `${state.lines} lines`),
    stdPart(BF_STD_SPEC, "multi", stdEach(multi, 1, BF_MULTI_MAX), `${clears} multi-line clear${clears === 1 ? "" : "s"}`),
    stdPart(BF_STD_SPEC, "low", bfLowPoints(height), state.ended === 2 ? "topped out" : `stack ${height} high`),
  ];
}

export function blockfallScore(state: BfState): number {
  return stdScore(blockfallStdParts(state) ?? [], Boolean(state.acted));
}

export function blockfallBandParts(state: BfState): BandParts {
  const parts = blockfallStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  return { units: state.lines, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${state.lines} lines` };
}

/* ============================== Checkpoints ============================== */

export const BF_CHECKPOINT_INTERVAL = 300;
export const BF_CHECKPOINT_KEYS = ["tick", "lines", "ended", "checksum"] as const;
export interface BfCheckpoint {
  tick: number;
  lines: number;
  ended: number;
  checksum: number;
}

export function bfCheckpoint(state: BfState): BfCheckpoint {
  const p = state.piece;
  const flat = [state.tick, state.lines, state.ended, p.shape, p.turn, p.x, p.y, state.hold, state.rng, ...state.board];
  if (state.rev === BLOCKFALL_REV_ZONE) flat.push(state.soft ?? 0, state.lock, state.resets, state.fall);
  // blockfallRev 4 (Overcharge): the window's start and the lines counted twice, last.
  if (state.oc) flat.push(state.oc.from, state.ocExtra ?? 0);
  if (state.backToBack !== undefined) flat.push(state.lastMulti ?? 0, state.backToBack);
  // blockfallRev 6: the points, the cascade rows and the chain in progress.
  if (bfCascades(state.rev)) {
    const c = state.chain;
    flat.push(state.soft ?? 0, state.lock, state.resets, state.fall, state.held, state.pts ?? 0, state.chained ?? 0);
    if (c) flat.push(c.phase, c.wait, c.link, c.placed, ...c.rows, ...c.groups);
  }
  return { tick: state.tick, lines: state.lines, ended: state.ended, checksum: hashInts(flat) };
}

export const blockfallGame: ArcadeGame<BfState, ArcadeInputEvent | null> = {
  key: "blockfall",
  runTicks: BF_RUN_TICKS,
  init: bfInit,
  step,
  isOver: (state) => state.ended !== 0,
  score: blockfallScore,
  draw: () => {},
  inputRanges: [
    inputRange(BF_INPUT_MOVE, [-(BF_W - 1), BF_W - 1]),
    inputRange(BF_INPUT_TURN, [-1, 1]),
    inputRange(BF_INPUT_DROP),
    inputRange(BF_INPUT_HOLD),
    inputRange(BF_INPUT_DOWN),
  ],
};

export function blockfallGameFor(rev?: number | null, level?: Level | null): ArcadeGame<BfState, ArcadeInputEvent | null> {
  // Stage 3 of the Retro overhaul: Blockzone at a level (retroLevels.ts: gravity, lock delay, previews, the core's full).
  // D5's ladder (23 Nov 2026): blockfallRev 3, Blockzone's play on its level deals' own table (BLOCKFALL_LEVELS_V3);
  // blockfallRev 2 keeps its table (BLOCKFALL_LEVELS), so its stored level rounds replay as before.
  if ((rev ?? 1) < BLOCKFALL_REV_ZONE) return blockfallGame;
  if (bfCascades(rev)) return cascadeGameFor(level, rev!);
  // blockfallRev 4 (Overcharge, stage 12 O1): blockfallRev 2's Normal and blockfallRev 3's levels with one seeded window.
  if (rev === BLOCKFALL_REV_CHAIN) {
    const base = blockfallOverchargeFor(level);
    return { ...base, init: seed => ({ ...base.init(seed), lastMulti: 0, backToBack: 0 }) };
  }
  if ((rev ?? 1) >= BLOCKFALL_REV_OVERCHARGE) return blockfallOverchargeFor(level);
  const off = level && level !== "normal" ? level : null;
  if (!off) return blockzoneGame;
  return withRetroLevel(blockzoneGame, (rev ?? 1) >= BLOCKFALL_REV_LEVELS ? BLOCKFALL_LEVELS_V3[off] : BLOCKFALL_LEVELS[off]);
}

/**
 * blockfallRev 3 (D5's ladder, 23 Nov 2026; docs/arcade-standard/blockfall.md "Levels (D5, 23 Nov 2026)"): Blockzone's
 * play exactly, on its level deals only (Normal stays blockfallRev 2), with the levels' own table: the pieces fall at 150
 * %, 25 % and 15 % of Normal's time a row on Easy, Hard and Expert (a row every 72 / 12 / 7 ticks quickening to 36 / 6 /
 * 4), lock delays of 45 / 15 / 12 ticks, 5 / 2 / 1 previews and lines full at 15 / 51 / 51. A level's state carries its
 * row (`lv`) as before; each level deals a seed from its own proved list (blockfallLevelDeals.server.ts).
 */
export const BLOCKFALL_REV_LEVELS = 3;

/* ======================= blockfallRev 2: Blockzone (3 Nov 2026) ======================= */
/*
 * Blockzone (docs/arcade-standard/blockfall.md "blockfallRev 2"): the same well, pieces and bags, with:
 * - a 90 s run (BF_ZONE_RUN_TICKS), gravity a step faster every 15 s over six steps (BF_ZONE_GRAVITY);
 * - no hold (the input is outside the stamp's ranges and does nothing);
 * - a soft drop (k6, a 1 while the finger drags down, 0 when it stops): the piece falls a row every
 *   BF_ZONE_SOFT_TICKS while it is held;
 * - the lock wait BF_LOCK_TICKS (0.5 s) once a piece touches down; a move or turn that succeeds while it rests
 *   starts the wait again, at most BF_ZONE_LOCK_RESETS times a piece (a hard drop still locks at once).
 * Scoring (the arcade standard, 200): lines 95 on a straight line, full at BF_ZONE_CORE_FULL; 1 for every piece
 * placed, up to 65; multi-line clears 4 / 8 / 12 up to 24; a low stack at the buzzer up to 16 (BF_ZONE_STD_SPEC).
 * Fitted to the skill-band targets on fresh seeds (docs/arcade-standard/blockfall.md "blockfallRev 2").
 */
export const BF_ZONE_RUN_TICKS = 90 * 60;
export const BF_ZONE_GRAVITY = [48, 42, 36, 31, 27, 24] as const;
export const BF_ZONE_LOCK_RESETS = 10;
export const BF_ZONE_SOFT_TICKS = 2;
export const BF_INPUT_SOFT = 6;
export const BF_ZONE_CORE_MAX = 95;
export const BF_ZONE_PIECES_MAX = 65;
export const BF_ZONE_MULTI_MAX = 24;
export const BF_ZONE_LOW_MAX = 16;
/** The core is full at this many lines (fitted to the skill-band targets, `bun scripts/new-arcade-bands.ts blockfall`). */
export const BF_ZONE_CORE_FULL = 51;
export const BF_V2_BAND_CURVE = bandCurve([0, BF_ZONE_CORE_FULL], [0, BF_ZONE_CORE_MAX]);

export const BF_ZONE_STD_SPEC: StdSpec = {
  field: "blockfallRev",
  rev: BLOCKFALL_REV_ZONE,
  parts: [
    { key: "core", label: "Lines", max: BF_ZONE_CORE_MAX, of: BF_ZONE_CORE_FULL, item: "line", how: `every line cleared counts the same, all of it at ${BF_ZONE_CORE_FULL} lines` },
    { key: "pieces", label: "Pieces placed", max: BF_ZONE_PIECES_MAX, of: BF_ZONE_PIECES_MAX, item: "piece", how: "1 for every piece placed" },
    { key: "multi", label: "Multi-line clears", max: BF_ZONE_MULTI_MAX, of: 6, item: "clear", how: "4 for two lines at once, 8 for three, 12 for four" },
    { key: "low", label: "Low stack", max: BF_ZONE_LOW_MAX, of: BF_LOW_ZERO - BF_LOW_FULL, item: "row", how: `keep the stack in the bottom ${BF_LOW_FULL} rows at the buzzer for all of it, nothing from row ${BF_LOW_ZERO} up` },
  ],
};

/** Blockzone's clock and gravity steps: blockfallRev 2's (3 to 5 play on it) and blockfallRev 6's. */
const isZone = (rev: number | null | undefined): boolean => rev === BLOCKFALL_REV_ZONE || bfCascades(rev);

/** The gravity step on a tick, by stamp. */
export function bfLevelFor(tick: number, rev: number | null | undefined): number {
  if (isZone(rev)) return clampInt(Math.floor(tick / BF_LEVEL_TICKS), 0, BF_ZONE_GRAVITY.length - 1);
  return bfLevel(tick);
}
export function bfGravityFor(rev: number | null | undefined): readonly number[] {
  return isZone(rev) ? BF_ZONE_GRAVITY : BF_GRAVITY;
}
export function bfRunTicksFor(rev: number | null | undefined): number {
  return isZone(rev) ? BF_ZONE_RUN_TICKS : BF_RUN_TICKS;
}
export function bfCoreFullFor(rev: number | null | undefined): number {
  return rev === BLOCKFALL_REV_ZONE ? BF_ZONE_CORE_FULL : BF_CORE_FULL;
}
/** The lines a state's core is full at: its level's (stage 3 of the Retro overhaul), else its stamp's. */
export function bfCoreFullOf(state: { rev?: number | null; lv?: BlockfallLv | undefined }): number {
  return state.lv?.fullAt ?? bfCoreFullFor(state.rev);
}
/** The previews a state shows: its level's, else BF_PREVIEW. */
export function bfPreviewsOf(state: { lv?: BlockfallLv | undefined }): number {
  return state.lv?.previews ?? BF_PREVIEW;
}
/** Blockzone's ticks a row at a gravity step: Normal's BF_ZONE_GRAVITY, scaled by a level's gravityPct (higher is slower). */
export function bfZoneGravityOf(state: { lv?: BlockfallLv | undefined }, level: number): number {
  const g = BF_ZONE_GRAVITY[level]!;
  return state.lv ? Math.max(1, Math.round((g * state.lv.gravityPct) / 100)) : g;
}

function isResting(s: BfState): boolean {
  const p = s.piece;
  return !bfFits(s.board, p.shape, p.turn, p.x, p.y + 1);
}

/** Rev 2: a move or turn while the piece rests starts the lock wait again, at most BF_ZONE_LOCK_RESETS times. */
function movedZone(s: BfState): BfState {
  if (s.lock === 0) return s;
  if (s.resets >= BF_ZONE_LOCK_RESETS) return s;
  return { ...s, lock: 0, resets: s.resets + 1 };
}

export function bzInit(seed: number): BfState {
  return { ...bfInit(seed), rev: BLOCKFALL_REV_ZONE, soft: 0 };
}

function stepZone(state: BfState, input: ArcadeInputEvent | null): BfState {
  if (state.ended) return state;
  let s: BfState = { ...state, tick: state.tick + 1 };
  if (input && input.k >= BF_INPUT_MOVE && input.k <= BF_INPUT_SOFT && input.k !== BF_INPUT_HOLD) {
    s.acted = 1;
    if (input.k === BF_INPUT_SOFT) s = { ...s, soft: input.a > 0 ? 1 : 0 };
    else {
      // A move or turn on a resting piece keeps its lock wait counting from where it was, then movedZone resets it.
      s = bfApply(s, input);
      if (s.ended) return s;
    }
  }
  const p = s.piece;
  if (isResting(s)) {
    const lock = s.lock + 1;
    if (lock >= (s.lv?.lockDelay ?? BF_LOCK_TICKS)) s = lockPiece({ ...s, lock });
    else s = { ...s, lock, fall: 0 };
  } else {
    const fall = s.fall + 1;
    const g = bfZoneGravityOf(s, bfLevelFor(s.tick, BLOCKFALL_REV_ZONE));
    const every = s.soft ? Math.min(g, BF_ZONE_SOFT_TICKS) : g;
    if (fall >= every) s = { ...s, piece: { ...p, y: p.y + 1 }, fall: 0, lock: 0 };
    else s = { ...s, fall, lock: 0 };
  }
  if (!s.ended && s.tick >= BF_ZONE_RUN_TICKS) s = { ...s, ended: 1, endTick: s.tick };
  return s;
}

/** Blockzone's low-stack points for a height: full at BF_LOW_FULL rows, 0 from BF_LOW_ZERO (a blockfallRev 3 level's own rows where its row sets them). */
export function bfZoneLowPoints(state: { lv?: BlockfallLv | undefined }, height: number): number {
  const full = state.lv?.lowFull ?? BF_LOW_FULL;
  const zero = state.lv?.lowZero ?? BF_LOW_ZERO;
  return stdLine(BF_ZONE_LOW_MAX, zero - height, zero - full);
}

function zoneStdParts(state: BfState): StdPart[] {
  const multi = bfMultiPoints(state);
  const clears = state.doubles + state.triples + state.quads;
  const height = state.ended === 2 ? BF_ROWS : bfStackHeight(state.board);
  return [
    // blockfallRev 4 (Overcharge): a line cleared in the window counts twice on the same line (capped at its maximum).
    stdPart(state.oc ? BF_ZONE_STD_SPEC_OC : BF_ZONE_STD_SPEC, "core", stdLine(BF_ZONE_CORE_MAX, state.lines + ocExtraOf(state), state.lv?.fullAt ?? BF_ZONE_CORE_FULL), `${state.lines} lines${ocExtraOf(state) ? ` (${ocExtraOf(state)} in Overcharge)` : ""}`),
    stdPart(BF_ZONE_STD_SPEC, "pieces", stdEach(state.pieces, 1, BF_ZONE_PIECES_MAX), `${state.pieces} pieces`),
    stdPart(BF_ZONE_STD_SPEC, "multi", stdEach(multi, 1, BF_ZONE_MULTI_MAX), `${clears} multi-line clear${clears === 1 ? "" : "s"}`),
    stdPart(BF_ZONE_STD_SPEC, "low", bfZoneLowPoints(state, height), state.ended === 2 ? "topped out" : `stack ${height} high`),
  ];
}

export const blockzoneGame: ArcadeGame<BfState, ArcadeInputEvent | null> = {
  key: "blockfall",
  runTicks: BF_ZONE_RUN_TICKS,
  init: bzInit,
  step,
  isOver: (state) => state.ended !== 0,
  score: blockfallScore,
  draw: () => {},
  inputRanges: [
    inputRange(BF_INPUT_MOVE, [-(BF_W - 1), BF_W - 1]),
    inputRange(BF_INPUT_TURN, [-1, 1]),
    inputRange(BF_INPUT_DROP),
    inputRange(BF_INPUT_DOWN),
    inputRange(BF_INPUT_SOFT, [0, 1]),
  ],
};

/* ================= Overcharge (blockfallRev 4, stage 12 O1, 3 Dec 2026) ================= */

/**
 * blockfallRev 4 (Overcharge; docs/arcade-standard/blockfall.md "blockfallRev 4"): Blockzone's game exactly (blockfallRev
 * 2's at Normal, blockfallRev 3's level table at Easy, Hard and Expert; the same proved deals), plus one 8-second window a
 * run from the room seed's own Overcharge stream (overcharge.ts `ocWindow`), the same for every player. Every line
 * cleared inside it counts once more towards the Lines part (`ocExtra`, still capped at its 95 and the 200 total);
 * pieces, multi-line clears and the low stack are unchanged. States add `oc` and `ocExtra`, folded into the checkpoint
 * checksum last. No tuning.
 */
export const BLOCKFALL_REV_OVERCHARGE = 4;

/** blockfallRev 4's spec (the help reads it): Blockzone's parts, the Lines line naming Overcharge. */
export const BF_ZONE_STD_SPEC_OC: StdSpec = {
  ...BF_ZONE_STD_SPEC,
  rev: BLOCKFALL_REV_OVERCHARGE,
  parts: BF_ZONE_STD_SPEC.parts.map((p) => (p.key === "core" ? { ...p, how: `every line cleared counts the same, twice in Overcharge, all of it at ${BF_ZONE_CORE_FULL} lines` } : p)),
};

const blockfallOverchargeByLevel = new Map<string, ArcadeGame<BfState, ArcadeInputEvent | null>>();
/** blockfallRev 4 at a level (Normal when none): blockfallRev 2's Normal or blockfallRev 3's level, with Overcharge. */
export function blockfallOverchargeFor(level?: Level | null): ArcadeGame<BfState, ArcadeInputEvent | null> {
  const key = level && level !== "normal" ? level : "normal";
  let game = blockfallOverchargeByLevel.get(key);
  if (!game) {
    game = withOvercharge(blockfallGameFor(key === "normal" ? BLOCKFALL_REV_ZONE : BLOCKFALL_REV_LEVELS, level), (s) => s.lines);
    blockfallOverchargeByLevel.set(key, game);
  }
  return game;
}

export const BLOCKFALL_REV_CHAIN = 5;
export const BF_CHAIN_SPEC: StdSpec = {
  ...BF_ZONE_STD_SPEC_OC, rev: BLOCKFALL_REV_CHAIN,
  parts: BF_ZONE_STD_SPEC_OC.parts.map(p => p.key === "multi"
    ? { ...p, how: p.how + ", plus 8 for each consecutive multi-line clear, up to 24 in total" } : p),
};

/* ================= Cascades (blockfallRev 6, 22 Dec 2026, the gameplay record) ================= */

/**
 * blockfallRev 6 (docs/gameplay/games/blockfall.md; docs/arcade-standard/blockfall.md "blockfallRev 6"): Blockzone's well,
 * bags, kicks and soft drop, 90 s, three previews, and:
 * - Hold once a placement; a held piece comes back in its first turn;
 * - cascades: full rows go together, what is left splits into groups of squares touching along an edge (a corner does not
 *   join, and a group crosses the pieces it came from), a group joined to the floor stays, every other group falls together
 *   as one rigid piece until something below stops it, and the new full rows go, until nothing changes;
 * - scoring, one part of 200: a placement's own rows pay 3 / 7 / 12 / 18 for 1 to 4; every row a fall completes pays 3, and
 *   1 more up to BF6_EXTRA_CAP of those in a run;
 * - no Overcharge, placement, low-stack or combo points. The run ends at 200, the buzzer (a placement made before it
 *   resolves in full first) or a blocked entry.
 */
export const BLOCKFALL_REV_CASCADE = 6;
/** blockfallRev 7 (2 Jan 2027): blockfallRev 6's play on its own levels (BLOCKFALL7_LEVELS) and row points. */
export const BLOCKFALL_REV_LADDER = 7;
/** The stamp rooms deal. */
export const BLOCKFALL_REV_DEALT = BLOCKFALL_REV_LADDER;
/** True on the cascade stamps, blockfallRev 6 and 7. */
export const bfCascades = (rev: number | null | undefined): boolean => rev === BLOCKFALL_REV_CASCADE || rev === BLOCKFALL_REV_LADDER;
export const BF6_CORE_MAX = 200;
/** A placement's own rows cleared at once pay this (index = rows). */
export const BF6_ROW_POINTS = [0, 3, 7, 12, 18] as const;
/** A row a fall completes, its extra, and the most extras in a run. */
export const BF6_CHAIN_ROW = 3;
export const BF6_CHAIN_EXTRA = 1;
export const BF6_EXTRA_CAP = 15;
/** blockfallRev 7, Easy: the two stepped shapes of every bag come as a square and a bar. */
const BF7_PLAIN = [0, 1, 2, 1, 0, 5, 6] as const;
/** Trial: ticks the full rows show before they go, and ticks a row the loose groups fall. */
export const BF6_CLEAR_TICKS = 10;
export const BF6_FALL_TICKS = 2;
/** The starting board's squares (Hard and Expert): a colour of their own, not one of the seven shapes'. */
export const BF6_START_SQUARE = BF_SHAPES + 1;

export const BF_CASCADE_SPEC: StdSpec = {
  field: "blockfallRev",
  rev: BLOCKFALL_REV_CASCADE,
  parts: [
    { key: "core", label: "Rows", max: BF6_CORE_MAX, of: BF6_CORE_MAX, item: "point", how: `one placement clearing 1, 2, 3 or 4 rows earns 3, 7, 12 or 18; every row a cascade clears earns 3, and 1 more for the first ${BF6_EXTRA_CAP}` },
  ],
};

/** The row points that make 200: blockfallRev 6 counts to 200 itself, blockfallRev 7 to its level's own figure. */
export const bfFullPoints = (s: Pick<BfState, "lv6">): number => s.lv6?.full ?? BF6_CORE_MAX;

/** blockfallRev 7: the same one part and the same points a row, all of it at the level's own figure. */
export const BF_LADDER_SPEC: StdSpec = {
  field: "blockfallRev",
  rev: BLOCKFALL_REV_LADDER,
  parts: [
    { key: "core", label: "Rows", max: BF6_CORE_MAX, of: BLOCKFALL7_LEVELS.normal.full!, item: "point", how: `one placement clearing 1, 2, 3 or 4 rows earns 3, 7, 12 or 18 points; every row a cascade clears earns 3, and 1 more for the first ${BF6_EXTRA_CAP}; ${BLOCKFALL7_LEVELS.normal.full} points fill it` },
  ],
};

/**
 * The starting board of a level from the room seed (its own PRNG stream, so the bags are the same at every level): columns
 * standing on the floor, no row with more than `startRowMax` squares (a piece fills four, so no first piece clears a row),
 * and on Expert a few covered gaps to dig out.
 */
export function bf6StartBoard(seed: number, lv: Blockzone6Lv): number[] {
  const board = new Array<number>(BF_ROWS * BF_W).fill(0);
  if (lv.startMax === 0) return board;
  let rng = (seed ^ 0x6b7a0b) | 0;
  const roll = (n: number) => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const inRow = (y: number) => {
    let n = 0;
    for (let x = 0; x < BF_W; x++) if (board[y * BF_W + x]) n++;
    return n;
  };
  const order = Array.from({ length: BF_W }, (_, x) => x);
  for (let i = BF_W - 1; i > 0; i--) {
    const j = roll(i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  // The first column drawn is as tall as the level allows, so every board of a level is recognisably its own.
  order.forEach((x, i) => {
    const h = i === 0 ? lv.startMax : lv.startMin + roll(lv.startMax - lv.startMin + 1);
    for (let k = 0; k < h; k++) {
      const y = BF_ROWS - 1 - k;
      if (inRow(y) >= lv.startRowMax) break;
      board[y * BF_W + x] = BF6_START_SQUARE;
    }
  });
  // Covered gaps: a square beside a column's top row, over an empty one.
  let gaps = lv.startGaps;
  for (let i = 0; i < 40 && gaps > 0; i++) {
    const x = roll(BF_W);
    const y = BF_ROWS - 2 - roll(lv.startMax - 1);
    const at = y * BF_W + x;
    const side = (x > 0 && board[at - 1]) || (x < BF_W - 1 && board[at + 1]);
    if (board[at] || board[at + BF_W] || !side || inRow(y) >= lv.startRowMax) continue;
    board[at] = BF6_START_SQUARE;
    gaps--;
  }
  return board;
}

/** The full rows of a board, top first. */
export function bf6FullRows(board: readonly number[]): number[] {
  const rows: number[] = [];
  for (let y = 0; y < BF_ROWS; y++) {
    let full = true;
    for (let x = 0; x < BF_W && full; x++) if (!board[y * BF_W + x]) full = false;
    if (full) rows.push(y);
  }
  return rows;
}

/** The board without those rows' squares: nothing above moves until the groups fall. */
function bf6Without(board: readonly number[], rows: readonly number[]): number[] {
  const out = board.slice();
  for (const y of rows) for (let x = 0; x < BF_W; x++) out[y * BF_W + x] = 0;
  return out;
}

/** Each square's group: 0 for an empty square or one joined to the floor, else the number of its loose group. */
export function bf6Groups(board: readonly number[]): number[] {
  const groups = new Array<number>(board.length).fill(0);
  const seen = new Uint8Array(board.length);
  let next = 0;
  const flood = (from: number, id: number): void => {
    const stack = [from];
    seen[from] = 1;
    while (stack.length) {
      const c = stack.pop()!;
      groups[c] = id;
      const x = c % BF_W;
      for (const n of [x > 0 ? c - 1 : -1, x < BF_W - 1 ? c + 1 : -1, c - BF_W, c + BF_W])
        if (n >= 0 && n < board.length && board[n] && !seen[n]) {
          seen[n] = 1;
          stack.push(n);
        }
    }
  };
  for (let x = 0; x < BF_W; x++) {
    const c = (BF_ROWS - 1) * BF_W + x;
    if (board[c] && !seen[c]) flood(c, 0);
  }
  for (let c = 0; c < board.length; c++) if (board[c] && !seen[c]) flood(c, ++next);
  return groups;
}

/** One row's fall of every loose group with nothing under it; null once they all rest. A group that rests stays put. */
export function bf6Drop(board: readonly number[], groups: readonly number[]): { board: number[]; groups: number[] } | null {
  let last = 0;
  for (const g of groups) if (g > last) last = g;
  if (last === 0) return null;
  const rests = new Uint8Array(last + 1);
  rests[0] = 1;
  for (let changed = true; changed; ) {
    changed = false;
    for (let c = 0; c < board.length; c++) {
      const g = groups[c]!;
      if (!board[c] || rests[g]) continue;
      const below = c + BF_W;
      if (below >= board.length || (board[below] && rests[groups[below]!])) {
        rests[g] = 1;
        changed = true;
      }
    }
  }
  if (rests.every((r) => r === 1)) return null;
  const nextBoard = new Array<number>(board.length).fill(0);
  const nextGroups = new Array<number>(board.length).fill(0);
  for (let c = 0; c < board.length; c++) {
    if (!board[c]) continue;
    const g = groups[c]!;
    const to = rests[g] ? c : c + BF_W;
    nextBoard[to] = board[c]!;
    nextGroups[to] = rests[g] ? 0 : g;
  }
  return { board: nextBoard, groups: nextGroups };
}

/** The points of `n` rows a fall completed, with `chained` of them already this run. */
export function bf6ChainPoints(chained: number, n: number): number {
  return n * BF6_CHAIN_ROW + BF6_CHAIN_EXTRA * (Math.min(BF6_EXTRA_CAP, chained + n) - Math.min(BF6_EXTRA_CAP, chained));
}

/** Counts the rows that are about to go. */
function countRows(s: BfState, rows: number[], link: number): BfState {
  const n = rows.length;
  const done = s.chained ?? 0;
  return {
    ...s, lines: s.lines + n, cleared: rows, clearTick: s.tick,
    ...(link
      ? { chained: done + n, pts: (s.pts ?? 0) + bf6ChainPoints(done, n) }
      : { pts: (s.pts ?? 0) + BF6_ROW_POINTS[n]!, doubles: s.doubles + (n === 2 ? 1 : 0), triples: s.triples + (n === 3 ? 1 : 0), quads: s.quads + (n === 4 ? 1 : 0) }),
  };
}

/** Locks the piece: its squares join the board, and its full rows start the chain, or the next piece comes. */
function cascadeLock(s: BfState): BfState {
  const board = s.board.slice();
  const p = s.piece;
  let above = true;
  for (const [cx, cy] of bfCells(p.shape, p.turn)) {
    const gy = p.y + cy;
    if (gy >= BF_HIDDEN) above = false;
    if (gy >= 0) board[gy * BF_W + p.x + cx] = p.shape + 1;
  }
  const next: BfState = { ...s, board, pieces: s.pieces + 1, held: 0, lockTick: s.tick };
  const rows = bf6FullRows(board);
  if (rows.length) return { ...countRows(next, rows, 0), chain: { phase: 1, wait: 0, rows, link: 0, groups: [], placed: s.tick } };
  // Nothing of the piece got into the well: its entry is blocked.
  if (above) return { ...next, ended: 2, endTick: s.tick };
  return cascadeNext(next);
}

function cascadeNext(s: BfState): BfState {
  const t = takeNext(s);
  return spawn({ ...s, queue: s.lv6?.plain ? t.queue.map((q) => BF7_PLAIN[q]!) : t.queue, rng: t.rng, chain: null }, t.shape);
}

/** One step of the chain: its rows go, its loose groups fall a row, or it is over. */
function chainStep(s: BfState): BfState {
  const c = s.chain!;
  if (c.phase === 1) {
    const board = bf6Without(s.board, c.rows);
    return { ...s, board, chain: { ...c, phase: 2, wait: 0, rows: [], groups: bf6Groups(board) } };
  }
  const drop = bf6Drop(s.board, c.groups);
  if (drop) return { ...s, board: drop.board, chain: { ...c, wait: 0, groups: drop.groups } };
  const rows = bf6FullRows(s.board);
  if (rows.length) return { ...countRows(s, rows, 1), chain: { ...c, phase: 1, wait: 0, rows, link: 1, groups: [] } };
  if ((s.pts ?? 0) >= bfFullPoints(s)) return { ...s, chain: null, ended: 1, endTick: c.placed };
  return cascadeNext(s);
}

/** Plays a running chain to its end at once (the buzzer, and the planner). */
export function bf6Resolve(state: BfState): BfState {
  let s = state;
  while (s.chain) s = chainStep(s);
  return s;
}

function stepCascade(state: BfState, input: ArcadeInputEvent | null): BfState {
  if (state.ended) return state;
  let s: BfState = { ...state, tick: state.tick + 1 };
  if (input && input.k === BF_INPUT_SOFT) s = { ...s, acted: 1, soft: input.a > 0 ? 1 : 0 };
  if (s.chain) {
    // The well resolves: a move, turn, drop or hold has no piece to act on.
    if (input) s.acted = 1;
    const wait = s.chain.wait + 1;
    s = wait >= (s.chain.phase === 1 ? BF6_CLEAR_TICKS : BF6_FALL_TICKS) ? chainStep(s) : { ...s, chain: { ...s.chain, wait } };
  } else {
    if (input && input.k >= BF_INPUT_MOVE && input.k <= BF_INPUT_DOWN) {
      s = bfApply({ ...s, acted: 1 }, input);
    }
    if (!s.ended && !s.chain && s.pieces === state.pieces) {
      const p = s.piece;
      const lv = s.lv6 ?? BLOCKFALL6_LEVELS.normal;
      if (isResting(s)) {
        const lock = s.lock + 1;
        s = lock >= lv.lockDelay ? lockPiece({ ...s, lock }) : { ...s, lock, fall: 0 };
      } else {
        const fall = s.fall + 1;
        const g = bf6Gravity(s, bfLevelFor(s.tick, BLOCKFALL_REV_CASCADE));
        const every = s.soft ? Math.min(g, BF_ZONE_SOFT_TICKS) : g;
        s = fall >= every ? { ...s, piece: { ...p, y: p.y + 1 }, fall: 0, lock: 0 } : { ...s, fall, lock: 0 };
      }
    }
  }
  if (!s.ended && s.tick >= BF_ZONE_RUN_TICKS) {
    // A placement made before the buzzer resolves in full; 200 takes the placement's own time.
    if (s.chain) s = bf6Resolve(s);
    if (s.ended !== 1) s = { ...s, chain: null, ended: 1, endTick: s.tick };
  }
  return s;
}

/** Ticks a row at a gravity step, for a state's level. */
export function bf6Gravity(s: Pick<BfState, "lv6">, step: number): number {
  if (s.lv6?.fall) return s.lv6.fall[step]!;
  return Math.max(1, Math.round((BF_ZONE_GRAVITY[step]! * (s.lv6 ?? BLOCKFALL6_LEVELS.normal).gravityPct) / 100));
}

export function bf6Init(seed: number, level?: Level | null, rev: number = BLOCKFALL_REV_CASCADE): BfState {
  const lv6 = (rev === BLOCKFALL_REV_LADDER ? BLOCKFALL7_LEVELS : BLOCKFALL6_LEVELS)[level ?? "normal"];
  const first = bfInit(seed);
  // Mapping twice changes nothing, so a queue can go through it again at every new bag.
  const plain = lv6.plain ? { ...first, queue: first.queue.map((q) => BF7_PLAIN[q]!) } : first;
  const start = lv6.plain && plain.piece.shape !== BF7_PLAIN[plain.piece.shape] ? spawn(plain, BF7_PLAIN[plain.piece.shape]!) : plain;
  return { ...start, rev, soft: 0, lv6, board: bf6StartBoard(seed | 0, lv6), pts: 0, chained: 0, chain: null };
}

const cascadeByLevel = new Map<string, ArcadeGame<BfState, ArcadeInputEvent | null>>();
function cascadeGameFor(level?: Level | null, rev: number = BLOCKFALL_REV_CASCADE): ArcadeGame<BfState, ArcadeInputEvent | null> {
  const key = `${rev}:${level ?? "normal"}`;
  let game = cascadeByLevel.get(key);
  if (!game) {
    game = {
      ...blockzoneGame,
      init: (seed) => bf6Init(seed, level, rev),
      inputRanges: [
        inputRange(BF_INPUT_MOVE, [-(BF_W - 1), BF_W - 1]),
        inputRange(BF_INPUT_TURN, [-1, 1]),
        inputRange(BF_INPUT_DROP),
        inputRange(BF_INPUT_HOLD),
        inputRange(BF_INPUT_DOWN),
        inputRange(BF_INPUT_SOFT, [0, 1]),
      ],
    };
    cascadeByLevel.set(key, game);
  }
  return game;
}
