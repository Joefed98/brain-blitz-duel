/**
 * Circuit Duel (`circuit`, Dec 2026; docs/arcade-standard/circuit.md): a 75-second wire-routing run on the arcade
 * engine, born on the arcade scoring standard (`circuitRev` 1). The first half: written, unregistered.
 *
 * A 6 × 8 board of wire tiles (straights, corners, crosses; a tile on the board's rim is always a corner, so the rim
 * never holds a straight run aimed off the board). A source on the board's edge counts down, then a live
 * pulse runs through the wires, one tile at a time. Tap a tile to turn it 90° clockwise; the tile the pulse is in
 * can't be turned (its way out was fixed as it entered). Run into a tile with no wire on the side it comes in by, or
 * off the board, and the pulse burns out: a spark is lost and, after a short wait, a new source on the edge counts
 * down. Wire the pulse has used glows, fades and is replaced with a fresh tile CT fade ticks after the pulse FIRST ran
 * through it (a loop back over it doesn't keep it alive), so the board keeps changing; a tile the pulse is in, or is
 * heading into next, waits. The pulse speeds up over the round; holding OVERDRIVE runs it 1.9× as fast.
 *
 * Everything is the same for every player in a room, whatever they do: the first board, every replacement tile and
 * every source come from the seed alone. Cell (x, y)'s k-th tile (k = 0 the first board's, 1 its first replacement…)
 * is a hash of (seed, x, y, k) (`ctTileFor`), and the k-th source a hash of (seed, k) (`ctSourceFor`), so two players
 * who burn the same cell get the same new tile there, at whatever tick they burn it. Nothing is drawn from a shared
 * stream in play order, and nothing is aimed at the player.
 *
 * Integer maths only: the pulse's way through a tile is 0…CT_P_ONE (65,536), advanced each tick by the level's speed
 * (milli-tiles a second, rising on a straight line over the run, `ctSpeedMilli`), × 19 ÷ 10 in overdrive. No float,
 * Math.random or clock enters the sim; `step` returns a new state and never changes its input.
 *
 * Inputs (one per tick, the phone's log): k1 turn a tile (a = column 0–5, b = row 0–7), k2 overdrive (a = 1 held, 0
 * let go).
 *
 * Scoring (circuitRev 1, the arcade standard; 200 in all): Wire run 120, fresh tiles the pulse ran through on a
 * straight line, full at the level's figure (Easy 101, Normal 120, Hard 139, Expert
 * 158; round 2, Joe: each round-1 figure × 120 ÷ 95); Overdrive tiles 30, 1 for each fresh tile run in overdrive;
 * Best streak 30, the longest run of fresh tiles without a burn-out on a straight line, full at 24 (a loop over used
 * wire neither builds nor breaks it); Sparks kept 20, 20 with no burn-out, 10 after one, none after two. Any run that
 * played scores at least 1; no input scores 0.
 *
 * circuitRev 2 (22 Dec 2026; docs/gameplay/games/circuit.md) keeps the board, the pulse and Overdrive exactly and drops
 * Overdrive's own points: Fresh wire 150, Best streak 30, Sparks retained 20. Overdrive only buys time for more wire. Its
 * levels stand in their own table (CIRCUIT_LEVELS_V2). Everything below defaults to circuitRev 1 when no stamp is passed.
 */
import type { Level } from "@/lib/levels/levels";
import { inputRange, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

export const CIRCUIT_REV = 1;
/** circuitRev 2: no points for Overdrive, Fresh wire 150. */
export const CIRCUIT_REV_WIRE = 2;
/** The stamp new rounds are dealt on. */
export const CIRCUIT_REV_DEALT = CIRCUIT_REV_WIRE;
export const CT_COLS = 6;
export const CT_ROWS = 8;
export const CT_CELLS = CT_COLS * CT_ROWS;
/** 75 s. */
export const CT_RUN_TICKS = 75 * 60;

/** Sides as bits (a tile's mask holds the sides its wire reaches). */
export const CT_N = 1;
export const CT_E = 2;
export const CT_S = 4;
export const CT_W = 8;
export const CT_CROSS = 15;
export const CT_SIDES = [CT_N, CT_E, CT_S, CT_W] as const;
/** A straight and a corner at turn 0. */
export const CT_STRAIGHT = CT_N | CT_S;
export const CT_CORNER = CT_N | CT_E;

export const CT_DX: Readonly<Record<number, number>> = { 1: 0, 2: 1, 4: 0, 8: -1 };
export const CT_DY: Readonly<Record<number, number>> = { 1: -1, 2: 0, 4: 1, 8: 0 };
export const CT_OPP: Readonly<Record<number, number>> = { 1: 4, 2: 8, 4: 1, 8: 2 };

/** One tile of progress for the pulse. */
export const CT_P_ONE = 65_536;
/** Overdrive: the pulse's speed × 19 ÷ 10. */
export const CT_OD_NUM = 19;
export const CT_OD_DEN = 10;

export const CT_INPUT_TURN = 1;
export const CT_INPUT_OVERDRIVE = 2;

/** Why a pulse burnt out (display and the reveal). */
export const CT_BURN_SOURCE = 1;
export const CT_BURN_EDGE = 2;
export const CT_BURN_DEAD_END = 3;

/* ================================ Levels ================================ */

// The levels' plain data live in ./circuitLevels (so the level selector and the levels registry never load the sim).
import { CIRCUIT_LEVELS, CIRCUIT_LEVELS_V2, type CircuitLevel } from "./circuitLevels";
export { CIRCUIT_LEVELS, CIRCUIT_LEVELS_V2, type CircuitLevel };

/** The levels a stamp plays on. */
export function circuitLevelsAt(rev: number): Readonly<Record<Level, CircuitLevel>> {
  return rev >= CIRCUIT_REV_WIRE ? CIRCUIT_LEVELS_V2 : CIRCUIT_LEVELS;
}

const LEVEL_INDEX: Readonly<Record<Level, number>> = { easy: 0, normal: 1, hard: 2, expert: 3 };
const LEVEL_OF: readonly Level[] = ["easy", "normal", "hard", "expert"];

/* ================================ Scoring ================================ */

export const CT_CORE_MAX = 120;
export const CT_OD_MAX = 30;
/** 1 point for each fresh tile run in overdrive, up to CT_OD_MAX. */
export const CT_OD_EACH = 1;
export const CT_STREAK_MAX = 30;
export const CT_STREAK_FULL = 24;
export const CT_SPARKS_MAX = 20;
/** Sparks kept: 20 with no burn-out, 10 after one, none after two. */
export const CT_SPARKS_PER_BURN = 10;

export const CIRCUIT_STD_SPEC: StdSpec = {
  field: "circuitRev",
  rev: CIRCUIT_REV,
  parts: [
    { key: "core", label: "Wire run", max: CT_CORE_MAX, of: CIRCUIT_LEVELS.normal.coreFull, item: "fresh tile", how: `a straight line, all of it at ${CIRCUIT_LEVELS.normal.coreFull} fresh tiles` },
    { key: "overdrive", label: "Overdrive tiles", max: CT_OD_MAX, of: CT_OD_MAX / CT_OD_EACH, item: "tile", how: `${CT_OD_EACH} for each fresh tile run in overdrive` },
    { key: "streak", label: "Best streak", max: CT_STREAK_MAX, of: CT_STREAK_FULL, item: "tile", how: `fresh tiles in a row without a burn-out, all of it at ${CT_STREAK_FULL}` },
    { key: "sparks", label: "Sparks kept", max: CT_SPARKS_MAX, of: CT_SPARKS_MAX / CT_SPARKS_PER_BURN, item: "spark", how: "all of it with no burn-out, half after one" },
  ],
};

/** circuitRev 2's Fresh wire. */
export const CT_CORE_MAX_V2 = 150;

export const CIRCUIT_STD_SPEC_V2: StdSpec = {
  field: "circuitRev",
  rev: CIRCUIT_REV_WIRE,
  parts: [
    { key: "core", label: "Fresh wire", max: CT_CORE_MAX_V2, of: CIRCUIT_LEVELS_V2.normal.coreFull, item: "fresh tile", how: `every fresh tile counts the same, all of it at ${CIRCUIT_LEVELS_V2.normal.coreFull} fresh tiles on Normal` },
    { key: "streak", label: "Best streak", max: CT_STREAK_MAX, of: CT_STREAK_FULL, item: "tile", how: `fresh tiles in a row without a burn-out, all of it at ${CT_STREAK_FULL}` },
    { key: "sparks", label: "Sparks retained", max: CT_SPARKS_MAX, of: CT_SPARKS_MAX / CT_SPARKS_PER_BURN, item: "spark", how: "all of it with no burn-out, half after one" },
  ],
};

/* ================================ Tiles ================================ */

/** A mask turned a quarter clockwise. */
export function ctRotate(m: number): number {
  return ((m << 1) | (m >> 3)) & 15;
}

/** The side the pulse leaves by, entering a tile of mask `m` by side `from` (a cross runs straight through). */
export function ctExitFor(m: number, from: number): number {
  if (m === CT_CROSS) return CT_OPP[from]!;
  return m & ~from & 15;
}

/** Whether a tile of mask `m` takes a pulse coming in by side `from`. */
export function ctAccepts(m: number, from: number): boolean {
  return (m & from) !== 0;
}

/** A well-mixed hash of whole numbers (FNV-1a, then murmur3's finaliser so neighbouring cells don't look alike). */
export function ctHash(values: readonly number[]): number {
  let h = hashInts(values);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Whether a cell is on the board's rim (its outer ring). */
export function ctOnRim(x: number, y: number): boolean {
  return x === 0 || y === 0 || x === CT_COLS - 1 || y === CT_ROWS - 1;
}

/** Cell (x, y)'s k-th tile on this seed and level (k = 0: the first board's): the same for everyone. */
export function ctTileFor(seed: number, x: number, y: number, k: number, lv: CircuitLevel): number {
  const h = ctHash([seed, 0x7117, x, y, k]);
  const r = h % 100;
  let m = r < lv.straight ? CT_STRAIGHT : r < lv.straight + lv.corner ? CT_CORNER : CT_CROSS;
  // The board's rim: a corner, always (a straight or a cross there sends a pulse coming in from inside straight off the
  // board; a corner always has a way on). So a burn-out is a turn not made in time, never a board that can't be wired.
  if (ctOnRim(x, y)) m = CT_CORNER;
  const turns = (h >>> 12) & 3;
  for (let i = 0; i < turns; i++) m = ctRotate(m);
  return m;
}

export interface CtSource {
  x: number;
  y: number;
  /** The side of the cell the source sits on (the pulse comes in by it). */
  side: number;
  /** Which source this is (0 the first). */
  k: number;
}

/** The k-th source on this seed: an edge cell and its outer side, the same for everyone. */
export function ctSourceFor(seed: number, k: number): CtSource {
  const h = ctHash([seed, 0x5eed, k]);
  const side = CT_SIDES[h & 3]!;
  const along = (h >>> 4) % (side === CT_N || side === CT_S ? CT_COLS : CT_ROWS);
  if (side === CT_N) return { x: along, y: 0, side, k };
  if (side === CT_S) return { x: along, y: CT_ROWS - 1, side, k };
  if (side === CT_W) return { x: 0, y: along, side, k };
  return { x: CT_COLS - 1, y: along, side, k };
}

/** The pulse's speed at a tick, in milli-tiles a second (the level's straight line from start to end). */
export function ctSpeedMilli(lv: CircuitLevel, tick: number): number {
  const t = Math.min(Math.max(tick, 0), CT_RUN_TICKS);
  return lv.speedStart + Math.floor(((lv.speedEnd - lv.speedStart) * t) / CT_RUN_TICKS);
}

/** The pulse's progress a tick, in 1/65,536 tiles (overdrive × 19 ÷ 10). */
export function ctSpeedUnits(lv: CircuitLevel, tick: number, od: boolean): number {
  const base = Math.floor((ctSpeedMilli(lv, tick) * CT_P_ONE) / 60_000);
  return od ? Math.floor((base * CT_OD_NUM) / CT_OD_DEN) : base;
}

/* ================================ State ================================ */

export interface CtPulse {
  x: number;
  y: number;
  /** The side it came in by, and the side it leaves by (fixed as it entered). */
  from: number;
  to: number;
  /** Its way through the tile, 0…CT_P_ONE. */
  p: number;
}

export interface CtState {
  rev: number;
  seed: number;
  /** The level's index (0 Easy, 1 Normal, 2 Hard, 3 Expert) and its settings. */
  level: number;
  lv: CircuitLevel;
  tick: number;
  /** Each cell's wire mask, row by row from the top. */
  grid: number[];
  /** The tick the pulse first ran through each cell's tile (−1: fresh). */
  spent: number[];
  /** Each cell's tile number (k): 0 the first board's, then one more each replacement. */
  gen: number[];
  /** Display only (never read by the rules): the tick each cell was last turned, and its tile last laid (−1 never). */
  turned: number[];
  laid: number[];
  pulse: CtPulse | null;
  src: CtSource;
  /** Ticks until the waiting source releases the pulse (0 while a pulse runs). */
  wait: number;
  sparks: number;
  burns: number;
  /** Fresh tiles run, those run in overdrive, and loops back over used wire. */
  fresh: number;
  odFresh: number;
  loops: number;
  streak: number;
  best: number;
  /** Overdrive held (1) or not (0), and the ticks it was held with a pulse running. */
  od: number;
  odTicks: number;
  /** Turns refused (the pulse's own tile). */
  refused: number;
  /** 1 once any input was made. */
  acted: number;
  /** 0 running, 1 the buzzer, 2 the last spark burnt out. */
  ended: number;
  endTick: number;
  /** The last burn-out (display and the reveal): its tick (−1 none), cell and why (CT_BURN_*). */
  burnTick: number;
  burnX: number;
  burnY: number;
  burnCause: number;
  /** The tick the last fresh tile was run (display). */
  freshTick: number;
}

export function ctLevelOf(state: Pick<CtState, "level">): Level {
  return LEVEL_OF[state.level] ?? "normal";
}

export function ctInit(seed: number, level: Level = "normal", rev: number = CIRCUIT_REV): CtState {
  const lv = circuitLevelsAt(rev)[level];
  const grid: number[] = [];
  for (let y = 0; y < CT_ROWS; y++) for (let x = 0; x < CT_COLS; x++) grid.push(ctTileFor(seed, x, y, 0, lv));
  return {
    rev,
    seed,
    level: LEVEL_INDEX[level],
    lv,
    tick: 0,
    grid,
    spent: new Array<number>(CT_CELLS).fill(-1),
    gen: new Array<number>(CT_CELLS).fill(0),
    turned: new Array<number>(CT_CELLS).fill(-1),
    laid: new Array<number>(CT_CELLS).fill(-1),
    pulse: null,
    src: ctSourceFor(seed, 0),
    wait: lv.firstWait,
    sparks: lv.sparks,
    burns: 0,
    fresh: 0,
    odFresh: 0,
    loops: 0,
    streak: 0,
    best: 0,
    od: 0,
    odTicks: 0,
    refused: 0,
    acted: 0,
    ended: 0,
    endTick: 0,
    burnTick: -1,
    burnX: 0,
    burnY: 0,
    burnCause: 0,
    freshTick: -1,
  };
}

export const ctIndex = (x: number, y: number) => y * CT_COLS + x;
export const ctOnBoard = (x: number, y: number) => x >= 0 && y >= 0 && x < CT_COLS && y < CT_ROWS;

/** The cell the pulse is heading into (or the waiting source's cell), or null when it would leave the board. */
export function ctAhead(s: Pick<CtState, "pulse" | "src">): { x: number; y: number } | null {
  if (!s.pulse) return { x: s.src.x, y: s.src.y };
  const x = s.pulse.x + CT_DX[s.pulse.to]!;
  const y = s.pulse.y + CT_DY[s.pulse.to]!;
  return ctOnBoard(x, y) ? { x, y } : null;
}

/** Whether a tap on (x, y) would turn the tile now (not the pulse's own tile). */
export function ctCanTurn(s: Pick<CtState, "pulse">, x: number, y: number): boolean {
  if (!ctOnBoard(x, y)) return false;
  return !(s.pulse && s.pulse.x === x && s.pulse.y === y);
}

/** Applies one input (the phone's and the server's only way in); returns a new state. */
export function ctApply(s: CtState, ev: Pick<ArcadeInputEvent, "k" | "a" | "b">): CtState {
  if (ev.k === CT_INPUT_TURN) {
    if (!ctCanTurn(s, ev.a, ev.b)) return { ...s, acted: 1, refused: s.refused + 1 };
    const i = ctIndex(ev.a, ev.b);
    const grid = s.grid.slice();
    grid[i] = ctRotate(grid[i]!);
    const turned = s.turned.slice();
    turned[i] = s.tick;
    return { ...s, grid, turned, acted: 1 };
  }
  if (ev.k === CT_INPUT_OVERDRIVE) return { ...s, od: ev.a ? 1 : 0, acted: 1 };
  return s;
}

function burn(s: CtState, x: number, y: number, cause: number): CtState {
  const sparks = s.sparks - 1;
  const next: CtState = { ...s, pulse: null, sparks, burns: s.burns + 1, streak: 0, burnTick: s.tick, burnX: x, burnY: y, burnCause: cause };
  if (sparks <= 0) return { ...next, ended: 2, endTick: s.tick, wait: 0 };
  return { ...next, src: ctSourceFor(s.seed, s.src.k + 1), wait: s.lv.relaunchWait };
}

function release(s: CtState): CtState {
  const { x, y, side } = s.src;
  const m = s.grid[ctIndex(x, y)]!;
  if (!ctAccepts(m, side)) return burn(s, x, y, CT_BURN_SOURCE);
  return { ...s, wait: 0, pulse: { x, y, from: side, to: ctExitFor(m, side), p: 0 } };
}

/** The pulse finishes its tile: count it, then step into the next tile or burn out. */
function finishTile(s: CtState): CtState {
  const pulse = s.pulse!;
  const i = ctIndex(pulse.x, pulse.y);
  let next: CtState = s;
  if (s.spent[i]! < 0) {
    const spent = s.spent.slice();
    spent[i] = s.tick;
    const streak = s.streak + 1;
    next = { ...s, spent, fresh: s.fresh + 1, odFresh: s.odFresh + (s.od ? 1 : 0), streak, best: Math.max(s.best, streak), freshTick: s.tick };
  } else {
    next = { ...s, loops: s.loops + 1 };
  }
  const nx = pulse.x + CT_DX[pulse.to]!;
  const ny = pulse.y + CT_DY[pulse.to]!;
  if (!ctOnBoard(nx, ny)) return burn(next, pulse.x, pulse.y, CT_BURN_EDGE);
  const m = next.grid[ctIndex(nx, ny)]!;
  const back = CT_OPP[pulse.to]!;
  if (!ctAccepts(m, back)) return burn(next, nx, ny, CT_BURN_DEAD_END);
  return { ...next, pulse: { x: nx, y: ny, from: back, to: ctExitFor(m, back), p: pulse.p - CT_P_ONE } };
}

/** Used tiles past their fade are replaced by each cell's next tile, except the pulse's own and the one it heads into. */
function replaceSpent(s: CtState): CtState {
  const ahead = ctAhead(s);
  let grid: number[] | null = null;
  let spent: number[] | null = null;
  let gen: number[] | null = null;
  let laid: number[] | null = null;
  for (let i = 0; i < CT_CELLS; i++) {
    const at = s.spent[i]!;
    if (at < 0 || s.tick - at < s.lv.fadeTicks) continue;
    const x = i % CT_COLS;
    const y = (i - x) / CT_COLS;
    if (s.pulse && s.pulse.x === x && s.pulse.y === y) continue;
    if (ahead && ahead.x === x && ahead.y === y) continue;
    grid ??= s.grid.slice();
    spent ??= s.spent.slice();
    gen ??= s.gen.slice();
    laid ??= s.laid.slice();
    const k = s.gen[i]! + 1;
    gen[i] = k;
    grid[i] = ctTileFor(s.seed, x, y, k, s.lv);
    spent[i] = -1;
    laid[i] = s.tick;
  }
  return grid ? { ...s, grid, spent: spent!, gen: gen!, laid: laid! } : s;
}

function step(state: CtState, input: ArcadeInputEvent | null): CtState {
  if (state.ended) return state;
  let s: CtState = { ...state, tick: state.tick + 1 };
  if (input) s = ctApply(s, input);
  s = replaceSpent(s);
  if (!s.pulse) {
    const wait = s.wait - 1;
    s = wait <= 0 ? release({ ...s, wait: 0 }) : { ...s, wait };
  } else {
    const pulse = s.pulse;
    s = { ...s, pulse: { ...pulse, p: pulse.p + ctSpeedUnits(s.lv, s.tick, s.od === 1) }, odTicks: s.odTicks + (s.od ? 1 : 0) };
    if (s.pulse!.p >= CT_P_ONE) s = finishTile(s);
  }
  if (!s.ended && s.tick >= CT_RUN_TICKS) s = { ...s, ended: 1, endTick: s.tick };
  return s;
}

/* ================================ Scoring ================================ */

/** The Sparks kept part: 20 with no burn-out, 10 after one, none after two. */
export function ctSparksPoints(burns: number): number {
  return Math.max(0, CT_SPARKS_MAX - CT_SPARKS_PER_BURN * Math.max(0, burns));
}

export function circuitStdParts(state: CtState): StdPart[] | null {
  if (!state) return null;
  const full = state.lv.coreFull;
  if (state.rev === CIRCUIT_REV_WIRE) {
    return [
      stdPart(CIRCUIT_STD_SPEC_V2, "core", stdLine(CT_CORE_MAX_V2, state.fresh, full), `${state.fresh} fresh tiles`),
      stdPart(CIRCUIT_STD_SPEC_V2, "streak", stdLine(CT_STREAK_MAX, state.best, CT_STREAK_FULL), `${state.best} in a row`),
      stdPart(CIRCUIT_STD_SPEC_V2, "sparks", ctSparksPoints(state.burns), state.burns === 0 ? "no burn-outs" : `${state.burns} burn-out${state.burns === 1 ? "" : "s"}`),
    ];
  }
  if (state.rev !== CIRCUIT_REV) return null;
  return [
    stdPart(CIRCUIT_STD_SPEC, "core", stdLine(CT_CORE_MAX, state.fresh, full), `${state.fresh} fresh tiles`),
    stdPart(CIRCUIT_STD_SPEC, "overdrive", stdEach(state.odFresh, CT_OD_EACH, CT_OD_MAX), `${state.odFresh} in overdrive`),
    stdPart(CIRCUIT_STD_SPEC, "streak", stdLine(CT_STREAK_MAX, state.best, CT_STREAK_FULL), `${state.best} in a row`),
    stdPart(CIRCUIT_STD_SPEC, "sparks", ctSparksPoints(state.burns), state.burns === 0 ? "no burn-outs" : `${state.burns} burn-out${state.burns === 1 ? "" : "s"}`),
  ];
}

export function circuitScore(state: CtState): number {
  return stdScore(circuitStdParts(state) ?? [], Boolean(state.acted));
}

export function circuitPartsSum(state: CtState): number {
  return stdSum(circuitStdParts(state) ?? []);
}

/* ============================== Checkpoints ============================== */

export const CT_CHECKPOINT_INTERVAL = 300;
export const CT_CHECKPOINT_KEYS = ["tick", "fresh", "ended", "checksum"] as const;
export interface CtCheckpoint {
  tick: number;
  fresh: number;
  ended: number;
  checksum: number;
}

export function ctCheckpoint(state: CtState): CtCheckpoint {
  const p = state.pulse;
  const flat = [
    state.tick, state.level, state.fresh, state.odFresh, state.loops, state.streak, state.best, state.sparks, state.burns, state.od, state.ended, state.wait,
    state.src.x, state.src.y, state.src.side, state.src.k,
    p ? 1 : 0, p?.x ?? 0, p?.y ?? 0, p?.from ?? 0, p?.to ?? 0, p?.p ?? 0,
    ...state.grid, ...state.spent, ...state.gen,
  ];
  return { tick: state.tick, fresh: state.fresh, ended: state.ended, checksum: hashInts(flat) };
}

/* ================================ The game ================================ */

export const CIRCUIT_INPUT_RANGES = [
  inputRange(CT_INPUT_TURN, [0, CT_COLS - 1], [0, CT_ROWS - 1]),
  inputRange(CT_INPUT_OVERDRIVE, [0, 1]),
] as const;

const games = new Map<string, ArcadeGame<CtState, ArcadeInputEvent | null>>();

/** The game at a level (Normal when absent) and stamp (circuitRev 1 when absent); one object for each. */
export function circuitGameFor(level?: Level | null, rev: number = CIRCUIT_REV): ArcadeGame<CtState, ArcadeInputEvent | null> {
  const name: Level = level ?? "normal";
  const key = `${name}/${rev}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "circuit",
      runTicks: CT_RUN_TICKS,
      init: (seed) => ctInit(seed, name, rev),
      step,
      isOver: (state) => state.ended !== 0,
      score: circuitScore,
      draw: () => {},
      inputRanges: CIRCUIT_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}

export const circuitGame = circuitGameFor("normal");
