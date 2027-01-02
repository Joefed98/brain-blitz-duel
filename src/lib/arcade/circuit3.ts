/**
 * Circuit Duel's reworked rules (circuitRev 3, 1 Jan 2027; docs/arcade-standard/circuit.md "circuitRev 3"): the prototype Joe
 * passed on 31 Dec 2026 (docs/design/mockups-dec-2026/circuit-prototype/), rebuilt on the arcade engine. 75 seconds, a
 * 6 × 8 board, three sparks; reaching the buzzer is the win.
 *
 *  - **Gold terminals** (three on the board) take the pulse from any side, straight through. A taken one is dealt again
 *    somewhere else.
 *  - **Dead squares** take no wire. A square on the rim or beside a dead one is always dealt a tile with a way on, so a
 *    burn-out is a turn not made in time, never a board that had you beaten.
 *  - **The split**: tap a crossing as the pulse comes up to it and the pulse splits there, one half left, one right. The
 *    halves speed up with every tile. When they meet, or one runs into the other's wire, the loop closes: every tile on
 *    it counts one, every tile shut inside counts two (C3_INSIDE), gold inside counts as two terminals, the lot is laid
 *    afresh, and the pulse waits a moment on an arrow a tap turns. A half that fails costs one spark and the loop; the
 *    other half runs on.
 *  - **Overdrive** runs the pulse 1.9 times as fast while held, and a fresh tile run at it is worth more wire the longer
 *    the hold (C3_HOLD).
 *
 * The board, each cell's next tile, the sources and the order of squares a terminal tries all come from the seed
 * (circuitBase.ts `ctHash`), so a room plays one deal. Whole numbers only; `step` copies the state and never changes its input.
 * `events` is the last few things that happened, for the picture, the sound and the reveal: no rule reads it.
 *
 * Inputs: k1 tap a tile (a column, b row: turns it, splits at a crossing, or turns the arrow), k2 overdrive (1 held, 0 let go).
 *
 * Scoring (the arcade standard, 200 in all): C3_SPEC.
 */
import type { Level } from "@/lib/levels/levels";
import { stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import {
  CT_BURN_DEAD_END, CT_BURN_EDGE, CT_BURN_SOURCE, CT_CELLS, CT_COLS, CT_CORNER, CT_CROSS, CT_DX, CT_DY, CT_E, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, CT_N, CT_OD_DEN, CT_OD_NUM, CT_OPP, CT_P_ONE,
  CT_ROWS, CT_RUN_TICKS, CT_S, CT_SIDES, CT_STRAIGHT, CT_W, ctAccepts, ctExitFor, ctHash, ctIndex, ctOnBoard, ctOnRim, ctRotate, type CtPulse, type CtSource, type CtState,
} from "./circuitBase";
import { CIRCUIT_LEVELS_V3, type Circuit3Level } from "./circuitLevels";
import { inputRange, type ArcadeGame, type ArcadeInputEvent } from "./engine";

/** What a square holds. */
export const C3_WIRE = 0;
export const C3_GOLD = 1;
export const C3_DEAD = 2;
/** The last stretch, 20 seconds: the speed climbs steeply. */
export const C3_RUSH_TICKS = 55 * 60;
export const C3_GOLDS = 3;
/** A tile inside a loop counts this many; one on it counts one. A terminal inside counts as this many terminals. */
export const C3_INSIDE = 2;
export const C3_GOLD_INSIDE = 2;
/** Each half runs this much faster for every tile it has run, in percent, up to C3_SURGE_TILES of them. */
export const C3_SURGE = 6;
export const C3_SURGE_TILES = 12;
/** What a fresh tile run at Overdrive is worth in wire, by how many tiles this hold has already run. */
export const C3_HOLD: readonly (readonly [from: number, worth: number])[] = [[0, 2], [2, 3], [5, 4]];
/** A crossing can be tapped this many ticks before the pulse is half way through it (the next tile always can). */
export const C3_SPLIT_TICKS = 90;
const HALF = CT_P_ONE / 2;
const GOLD_AGAIN = 45;

/* ================================ Scoring ================================ */

export const C3_SPEC: StdSpec = {
  field: "circuitRev",
  rev: 3,
  parts: [
    { key: "core", label: "Fresh wire", max: 50, of: CIRCUIT_LEVELS_V3.normal.coreFull, item: "tile", how: "the same for every fresh tile, two to four times as much at Overdrive" },
    { key: "loops", label: "Loops", max: 90, of: CIRCUIT_LEVELS_V3.normal.loopFull, item: "tile", how: "the same for every tile on a loop you close, double for every tile inside it" },
    { key: "gold", label: "Gold terminals", max: 40, of: CIRCUIT_LEVELS_V3.normal.goldFull, item: "terminal", how: "the same for each one, double inside a loop" },
    { key: "sparks", label: "Sparks left", max: 20, of: CIRCUIT_LEVELS_V3.normal.sparks, item: "spark", how: "an equal share for each spark left at the buzzer" },
  ],
};

/* ================================ State ================================ */

/** A tile the pulse has run or is running: the sides it came in and leaves by (0: it began or ended in the middle). */
export interface C3Step {
  x: number;
  y: number;
  from: number;
  to: number;
}
/** How the halves came together: the cell they met on, which half ran into what was there (−1: both), and the loop. */
export interface C3Hit {
  cell: number;
  who: number;
  ring: number[];
}
export interface C3Loop {
  ring: number[];
  inside: number[];
  golds: number[];
  /** What it counts: its ring, and its inside C3_INSIDE times over. */
  worth: number;
}
export interface C3Split {
  /** The crossing, and the cells each half has entered since. */
  c: number;
  a: number[];
  b: number[];
}
export type C3Event = { t: number } & (
  | { kind: "go" | "gold" | "goldNew" | "split" | "arm" | "aim" | "turn" | "early" | "locked"; i: number }
  | { kind: "tile"; i: number; worth: number; od: boolean; from: number; to: number }
  | ({ kind: "loop"; i: number } & C3Loop)
  | { kind: "burn"; i: number; side: number; cause: number; split: boolean; trail: C3Step[] }
);

export interface C3State extends CtState {
  lv: Circuit3Level;
  kind: number[];
  /** The second half while split. `pulse` is the one pulse, or the first half; both share their way through a tile. */
  twin: CtPulse | null;
  /** The live wire behind each, oldest first (display). */
  trail: C3Step[];
  twinTrail: C3Step[];
  /** The live wire up to the crossing of a split (display). */
  preTrail: C3Step[];
  split: C3Split | null;
  closing: C3Hit | null;
  /** The crossing tapped to split at (−1 none). */
  armed: number;
  /** After a loop: where the pulse waits and which way it will go. */
  launch: { x: number; y: number; dir: number } | null;
  waitFull: number;
  /** Tiles this Overdrive hold has run, and how much of this tile was run at it (1/65,536). */
  held: number;
  odPart: number;
  /** Wire, in tiles and what Overdrive adds. */
  charge: number;
  /** Terminals, those inside a loop counted double, and how many were inside. */
  golds: number;
  goldsIn: number;
  /** What the loops count, the best of them, splits made and loops lost. */
  loopTiles: number;
  bestLoop: number;
  splits: number;
  broken: number;
  longHold: number;
  goldK: number;
  goldDue: number[];
  events: C3Event[];
}

const LEVEL_INDEX: Readonly<Record<Level, number>> = { easy: 0, normal: 1, hard: 2, expert: 3 };
const LEFT: Readonly<Record<number, number>> = { [CT_N]: CT_W, [CT_E]: CT_N, [CT_S]: CT_E, [CT_W]: CT_S };
const RIGHT: Readonly<Record<number, number>> = { [CT_N]: CT_E, [CT_E]: CT_S, [CT_S]: CT_W, [CT_W]: CT_N };
/** The ways a split sends the halves of a pulse that came in by `from`: left, then right. */
export const c3Ways = (from: number): readonly [number, number] => [LEFT[CT_OPP[from]!]!, RIGHT[CT_OPP[from]!]!];
export const c3X = (i: number) => i % CT_COLS;
export const c3Y = (i: number) => Math.floor(i / CT_COLS);
const far = (i: number, j: number) => Math.abs(c3X(i) - c3X(j)) + Math.abs(c3Y(i) - c3Y(j));
const at = (h: { x: number; y: number }) => (ctOnBoard(h.x, h.y) ? ctIndex(h.x, h.y) : -1);

type Ground = Pick<C3State, "seed" | "lv" | "kind">;
/** The sides of a square no wire can leave by: off the board, or into a dead square. */
function shut(s: Pick<Ground, "kind">, i: number): number {
  let sides = 0;
  for (const d of CT_SIDES) {
    const j = at({ x: c3X(i) + CT_DX[d]!, y: c3Y(i) + CT_DY[d]! });
    if (j < 0 || s.kind[j] === C3_DEAD) sides |= d;
  }
  return sides;
}
const count4 = (sides: number) => CT_SIDES.filter((d) => sides & d).length;
/**
 * Cell i's k-th tile: the same for everyone on a deal. Beside the edge or a dead square it is always one that has a way on
 * from every side a pulse can come in by: a straight between two shut sides that face each other, else a bend.
 */
function tileFor(s: Ground, i: number, k: number): number {
  const h = ctHash([s.seed, 0x7117, c3X(i), c3Y(i), k]);
  const r = h % 100;
  let m = r < s.lv.straight ? CT_STRAIGHT : r < s.lv.straight + s.lv.cross ? CT_CROSS : CT_CORNER;
  const sides = shut(s, i);
  if (sides) m = CT_SIDES.some((d) => sides & d && sides & CT_OPP[d]!) ? CT_STRAIGHT : CT_CORNER;
  for (let n = (h >>> 12) & 3; n > 0; n--) m = ctRotate(m);
  return m;
}
/** The k-th source: a square on the rim and its outer side, never a dead one. */
function sourceFor(s: Ground, k: number): CtSource {
  for (let t = 0; ; t++) {
    const h = ctHash([s.seed, 0x5eed, k, t]);
    const side = CT_SIDES[h & 3]!;
    const along = (h >>> 4) % (side === CT_N || side === CT_S ? CT_COLS : CT_ROWS);
    const x = side === CT_W ? 0 : side === CT_E ? CT_COLS - 1 : along;
    const y = side === CT_N ? 0 : side === CT_S ? CT_ROWS - 1 : along;
    if (s.kind[ctIndex(x, y)] !== C3_DEAD) return { x, y, side, k };
  }
}
/** Dead squares: never touching each other nor a corner of the board, and never shutting a third side of any square. */
function dealDead(s: Ground): void {
  let left = s.lv.dead;
  for (let t = 0; left > 0 && t < 400; t++) {
    const i = ctHash([s.seed, 0xdead, t]) % CT_CELLS;
    const x = c3X(i);
    const y = c3Y(i);
    if (Math.min(x, CT_COLS - 1 - x) + Math.min(y, CT_ROWS - 1 - y) <= 1) continue;
    if (s.kind.some((g, j) => g === C3_DEAD && Math.abs(c3X(j) - x) <= 1 && Math.abs(c3Y(j) - y) <= 1)) continue;
    s.kind[i] = C3_DEAD;
    if (s.kind.some((g, j) => g !== C3_DEAD && count4(shut(s, j)) > 2)) s.kind[i] = C3_WIRE;
    else left--;
  }
}
/** The first `lv.lead` tiles from the first source, turned to join up, so every run starts on a wire that is already good. */
function leadIn(s: C3State): void {
  let best: { i: number; m: number }[] = [];
  const path: { i: number; m: number }[] = [];
  const go = (x: number, y: number, from: number): boolean => {
    const i = ctOnBoard(x, y) ? ctIndex(x, y) : -1;
    if (i < 0 || s.kind[i] === C3_DEAD || path.some((q) => q.i === i)) return false;
    if (path.length >= s.lv.lead) return true;
    const h = ctHash([s.seed, 0x1ead, i, from]);
    let m = s.grid[i]!;
    for (let k = h & 3; k > 0; k--) m = ctRotate(m);
    for (let k = 0; k < 4; k++, m = ctRotate(m)) {
      if (!ctAccepts(m, from)) continue;
      const to = ctExitFor(m, from);
      path.push({ i, m });
      if (path.length > best.length) best = path.slice();
      if (go(x + CT_DX[to]!, y + CT_DY[to]!, CT_OPP[to]!)) return true;
      path.pop();
    }
    return false;
  };
  go(s.src.x, s.src.y, s.src.side);
  for (const q of best) s.grid[q.i] = q.m;
}

export function c3Init(seed: number, level: Level = "normal"): C3State {
  const lv = CIRCUIT_LEVELS_V3[level];
  const full = (v: number) => new Array<number>(CT_CELLS).fill(v);
  const ground: Ground = { seed, lv, kind: full(C3_WIRE) };
  dealDead(ground);
  const grid: number[] = [];
  for (let i = 0; i < CT_CELLS; i++) grid.push(ground.kind[i] === C3_DEAD ? 0 : tileFor(ground, i, 0));
  const s: C3State = {
    rev: C3_SPEC.rev, seed, level: LEVEL_INDEX[level], lv, tick: 0,
    grid, kind: ground.kind, spent: full(-1), gen: full(0), turned: full(-1), laid: full(-1),
    pulse: null, twin: null, trail: [], twinTrail: [], preTrail: [], split: null, closing: null, armed: -1, launch: null,
    src: sourceFor(ground, 0), wait: lv.firstWait, waitFull: lv.firstWait,
    sparks: lv.sparks, burns: 0, fresh: 0, odFresh: 0, loops: 0, streak: 0, best: 0, od: 0, odTicks: 0, held: 0, odPart: 0,
    charge: 0, golds: 0, goldsIn: 0, loopTiles: 0, bestLoop: 0, splits: 0, broken: 0, longHold: 0, goldK: 0, goldDue: [],
    refused: 0, acted: 0, ended: 0, endTick: 0, burnTick: -1, burnX: 0, burnY: 0, burnCause: 0, freshTick: -1, events: [],
  };
  leadIn(s);
  for (let i = 0; i < C3_GOLDS; i++) dealGold(s);
  s.events = [];
  return s;
}

function copy(s: C3State): C3State {
  return {
    ...s, grid: s.grid.slice(), kind: s.kind.slice(), spent: s.spent.slice(), gen: s.gen.slice(), turned: s.turned.slice(), laid: s.laid.slice(), goldDue: s.goldDue.slice(),
    split: s.split && { c: s.split.c, a: s.split.a.slice(), b: s.split.b.slice() }, launch: s.launch && { ...s.launch },
  };
}
/** What happened, for display: the last two dozen. Everything below works on step's own copy. */
type Said<T> = T extends { t: number } ? Omit<T, "t"> : never;
function say(s: C3State, e: Said<C3Event>): void {
  s.events = [...s.events.slice(-23), { ...e, t: s.tick } as C3Event];
}

/* ================================ Reading the board ================================ */

/** The level's speed at a tick, in milli-tiles a second: a gentle climb, then a steep one. */
export function c3SpeedMilli(lv: Circuit3Level, tick: number): number {
  const t = Math.min(Math.max(tick, 0), CT_RUN_TICKS);
  if (t < C3_RUSH_TICKS) return lv.speedStart + Math.floor(((lv.speedRush - lv.speedStart) * t) / C3_RUSH_TICKS);
  return lv.speedRush + Math.floor(((lv.speedEnd - lv.speedRush) * (t - C3_RUSH_TICKS)) / (CT_RUN_TICKS - C3_RUSH_TICKS));
}
/** The pulse's progress a tick, in 1/65,536 tiles; `done` is how many tiles each half has run (−1: not split). */
export function c3Units(lv: Circuit3Level, tick: number, od: boolean, done = -1): number {
  let v = Math.floor((c3SpeedMilli(lv, tick) * CT_P_ONE) / 60_000);
  if (done >= 0) v = Math.floor((v * (100 + C3_SURGE * Math.min(done, C3_SURGE_TILES))) / 100);
  return od ? Math.floor((v * CT_OD_NUM) / CT_OD_DEN) : v;
}
const unitsNow = (s: C3State, od = s.od === 1) => c3Units(s.lv, s.tick, od, s.split ? s.split.a.length : -1);
/** What a fresh tile is worth at Overdrive when this hold has run `held` tiles. */
export function c3HoldWorth(held: number): number {
  let worth = 1;
  for (const [from, w] of C3_HOLD) if (held >= from) worth = w;
  return worth;
}

export interface C3Head {
  x: number;
  y: number;
  from: number;
}
const beyond = (q: { x: number; y: number; to: number }): C3Head => ({ x: q.x + CT_DX[q.to]!, y: q.y + CT_DY[q.to]!, from: CT_OPP[q.to]! });
/** The square each pulse is heading into, or the waiting one's first. */
export function c3Heads(s: C3State): C3Head[] {
  if (s.pulse) return s.twin ? [beyond(s.pulse), beyond(s.twin)] : [beyond(s.pulse)];
  if (s.ended) return [];
  if (s.launch) return [beyond({ ...s.launch, to: s.launch.dir })];
  return [{ x: s.src.x, y: s.src.y, from: s.src.side }];
}
export interface C3Cell extends C3Step {
  i: number;
}
/** The wire already joined ahead of a head, and where it stops (null: it runs round on itself, or past `cap`). */
export function c3Follow(s: C3State, head: C3Head, cap = 24): { cells: C3Cell[]; end: (C3Head & { cause: number }) | null } {
  const cells: C3Cell[] = [];
  let h = head;
  while (cells.length < cap) {
    const i = at(h);
    if (i < 0) return { cells, end: { ...h, cause: CT_BURN_EDGE } };
    const m = s.grid[i]!;
    if (!ctAccepts(m, h.from)) return { cells, end: { ...h, cause: CT_BURN_DEAD_END } };
    if (cells.some((q) => q.i === i && q.from === h.from)) return { cells, end: null };
    const q = { i, x: h.x, y: h.y, from: h.from, to: ctExitFor(m, h.from) };
    cells.push(q);
    h = beyond(q);
  }
  return { cells, end: null };
}
/** The crossings a tap would split at now: the next tile, one the pulse will reach soon, or the first half of its own. */
export function c3SplitCells(s: C3State): number[] {
  if (s.split || s.ended || (!s.pulse && !(s.launch && s.wait < 60))) return [];
  const out: number[] = [];
  const q = s.pulse;
  if (q && q.p < HALF && q.from && s.grid[ctIndex(q.x, q.y)] === CT_CROSS) out.push(ctIndex(q.x, q.y));
  const v = unitsNow(s);
  c3Follow(s, c3Heads(s)[0]!, 4).cells.forEach((c, k) => {
    const left = (q ? CT_P_ONE - q.p : s.wait * v) + k * CT_P_ONE + HALF;
    if (s.grid[c.i] === CT_CROSS && (k === 0 || left < C3_SPLIT_TICKS * v)) out.push(c.i);
  });
  return out;
}
/**
 * Do the halves come together as they step into `ia` and `ib` (−1: off the board)? They do on one tile, swapping tiles, and
 * when either runs into the other's wire or back into the crossing.
 */
function meet(s: C3State, c: number, a: readonly number[], b: readonly number[], ia: number, ib: number): C3Hit | null {
  if (ia >= 0 && ia === ib && s.kind[ia] !== C3_DEAD) return { cell: ia, who: -1, ring: [c, ...a, ia, ...b] };
  const touch = (i: number, own: readonly number[], other: readonly number[], who: number): C3Hit | null => {
    if (i < 0) return null;
    if (i === c && own.length > 1) return { cell: i, who, ring: [c, ...own] };
    const j = other.indexOf(i);
    return j < 0 ? null : { cell: i, who, ring: [c, ...own, ...other.slice(0, j + 1)] };
  };
  return touch(ia, a, b, 0) ?? touch(ib, b, a, 1);
}
/** The squares a ring shuts in (whatever can't reach the edge without crossing it), and what the loop counts. */
export function c3Enclose(s: Pick<C3State, "kind">, cells: readonly number[]): C3Loop {
  const ring = [...new Set(cells)];
  const seen = new Array<boolean>(CT_CELLS).fill(false);
  for (const i of ring) seen[i] = true;
  const queue: number[] = [];
  const open = (i: number) => {
    if (seen[i]) return;
    seen[i] = true;
    queue.push(i);
  };
  for (let i = 0; i < CT_CELLS; i++) if (ctOnRim(c3X(i), c3Y(i))) open(i);
  while (queue.length) {
    const i = queue.pop()!;
    for (const d of CT_SIDES) {
      const j = at({ x: c3X(i) + CT_DX[d]!, y: c3Y(i) + CT_DY[d]! });
      if (j >= 0) open(j);
    }
  }
  const inside: number[] = [];
  for (let i = 0; i < CT_CELLS; i++) if (!seen[i]) inside.push(i);
  return { ring, inside, golds: inside.filter((i) => s.kind[i] === C3_GOLD), worth: ring.length + inside.length * C3_INSIDE };
}
export interface C3Look {
  a: C3Cell[];
  b: C3Cell[];
  /** The loop the two arms already make, if they do. */
  loop: C3Loop | null;
}
function lookArms(s: C3State, c: number, heads: readonly [C3Head, C3Head], ranA: readonly number[], ranB: readonly number[]): C3Look {
  const a = c3Follow(s, heads[0], 30).cells;
  const b = c3Follow(s, heads[1], 30).cells;
  const la = ranA.slice();
  const lb = ranB.slice();
  let [ha, hb] = heads;
  for (let k = 0; ; k++) {
    const ia = at(ha);
    const ib = at(hb);
    const hit = meet(s, c, la, lb, ia, ib);
    if (hit) return { a, b, loop: c3Enclose(s, hit.ring) };
    if (k >= a.length || k >= b.length) return { a, b, loop: null };
    la.push(ia);
    lb.push(ib);
    ha = beyond(a[k]!);
    hb = beyond(b[k]!);
  }
}
/** What a split at crossing (x, y), entered by `from`, would do on the board as it stands. */
export function c3LookLoop(s: C3State, x: number, y: number, from: number): C3Look {
  const [l, r] = c3Ways(from);
  return lookArms(s, ctIndex(x, y), [beyond({ x, y, to: l }), beyond({ x, y, to: r })], [], []);
}
/** The same for two halves already running. */
export function c3LookTwins(s: C3State): C3Look | null {
  if (!s.split || s.closing || !s.pulse || !s.twin) return null;
  return lookArms(s, s.split.c, [beyond(s.pulse), beyond(s.twin)], s.split.a, s.split.b);
}

/* ================================ Taps ================================ */

const inSplit = (s: C3State, i: number) => s.split !== null && (s.split.c === i || s.split.a.includes(i) || s.split.b.includes(i));

function tap(s: C3State, x: number, y: number): void {
  s.acted = 1;
  const i = ctIndex(x, y);
  const no = (kind: "early" | "locked") => {
    s.refused++;
    say(s, { kind, i });
  };
  if (s.launch && s.launch.x === x && s.launch.y === y) {
    for (let k = 0; k < 4; k++) {
      s.launch.dir = ctRotate(s.launch.dir);
      const j = at(beyond({ x, y, to: s.launch.dir }));
      if (j >= 0 && s.kind[j] !== C3_DEAD) break;
    }
    return say(s, { kind: "aim", i });
  }
  if (s.kind[i] === C3_DEAD || inSplit(s, i) || s.laid[i]! > s.tick) return no("locked");
  if (s.grid[i] === CT_CROSS) {
    if (s.split || s.armed === i) return no("locked");
    if (!c3SplitCells(s).includes(i)) return no("early");
    s.armed = i;
    return say(s, { kind: "arm", i });
  }
  if (s.pulse && s.pulse.x === x && s.pulse.y === y) return no("locked");
  s.grid[i] = ctRotate(s.grid[i]!);
  s.turned[i] = s.tick;
  say(s, { kind: "turn", i });
}

/* ================================ The run ================================ */

/** Lays cell i's next tile; it can't be used or turned until `delay` ticks are up. */
function lay(s: C3State, i: number, delay = 0): void {
  s.gen[i] = s.gen[i]! + 1;
  s.kind[i] = C3_WIRE;
  s.grid[i] = tileFor(s, i, s.gen[i]!);
  s.spent[i] = -1;
  s.laid[i] = s.tick + delay;
}
/** The next terminal: an inside square off the wire ahead and clear of the pulse, the dead squares and the other terminals. */
function dealGold(s: C3State): void {
  const heads = c3Heads(s);
  const busy = new Set<number>(heads.flatMap((h) => c3Follow(s, h, 6).cells.map((c) => c.i)));
  if (s.split) for (const i of [s.split.c, ...s.split.a, ...s.split.b]) busy.add(i);
  if (s.pulse) busy.add(ctIndex(s.pulse.x, s.pulse.y));
  if (s.launch) busy.add(ctIndex(s.launch.x, s.launch.y));
  const k = s.goldK++;
  for (let gap = 3; gap > 0; gap--)
    for (let t = 0; t < 40; t++) {
      const h = ctHash([s.seed, 0x601d, k, t]);
      const x = 1 + (h % (CT_COLS - 2));
      const y = 1 + ((h >>> 8) % (CT_ROWS - 2));
      const i = ctIndex(x, y);
      if (s.kind[i] !== C3_WIRE || s.spent[i]! >= 0 || busy.has(i) || shut(s, i)) continue;
      if (heads.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < gap)) continue;
      if (s.kind.some((g, j) => g === C3_GOLD && far(i, j) < gap)) continue;
      s.kind[i] = C3_GOLD;
      s.grid[i] = CT_CROSS;
      s.laid[i] = s.tick;
      return say(s, { kind: "goldNew", i });
    }
  s.goldDue.push(s.tick + 30);
}
function park(s: C3State, wait: number): void {
  s.pulse = s.twin = s.split = s.closing = null;
  s.armed = -1;
  s.wait = s.waitFull = wait;
  s.held = s.odPart = 0;
}
/** The loop is off: its wire starts to fade like any other. */
function dropSplit(s: C3State): void {
  const back = s.tick - Math.floor((s.lv.fadeTicks * 3) / 4);
  for (const i of [s.split!.c, ...s.split!.a, ...s.split!.b]) if (s.spent[i]! >= 0) s.spent[i] = Math.max(s.spent[i]!, back);
  s.split = null;
  s.preTrail = [];
}
/** One or both pulses are out. Two out in the same tick cost one spark. */
function burn(s: C3State, out: readonly (C3Step & { cause: number; who: number })[]): void {
  s.burns++;
  s.sparks--;
  s.held = s.streak = 0;
  s.burnTick = s.tick;
  const split = s.split !== null;
  for (const q of out) {
    s.burnX = q.x;
    s.burnY = q.y;
    s.burnCause = q.cause;
    say(s, { kind: "burn", i: ctIndex(q.x, q.y), side: q.from, cause: q.cause, split, trail: q.who ? s.twinTrail : s.trail });
  }
  if (split) {
    s.broken++;
    dropSplit(s);
    const left = out.length > 1 ? null : out[0]!.who === 0 ? s.twin : s.pulse;
    s.trail = out[0]!.who === 0 ? s.twinTrail : s.trail;
    s.pulse = left;
    s.twin = null;
    s.twinTrail = [];
  } else s.pulse = null;
  if (s.sparks <= 0) {
    park(s, 0);
    s.ended = 2;
    s.endTick = s.tick;
  } else if (!s.pulse) {
    park(s, s.lv.relaunchWait);
    s.src = sourceFor(s, s.src.k + 1);
  }
}
/** A finished tile: fresh wire counts once, and for more at Overdrive (held for over half of what was `run` of it). */
function count(s: C3State, q: C3Step, run = CT_P_ONE): void {
  const i = ctIndex(q.x, q.y);
  if (s.spent[i]! >= 0) return;
  const od = s.odPart * 2 > run;
  const worth = od ? c3HoldWorth(s.held) : 1;
  s.spent[i] = s.tick;
  s.fresh++;
  s.charge += worth;
  s.best = Math.max(s.best, ++s.streak);
  s.freshTick = s.tick;
  if (od) {
    s.odFresh++;
    s.longHold = Math.max(s.longHold, ++s.held);
  }
  say(s, { kind: "tile", i, worth, od, from: q.from, to: q.to });
}
function takeGold(s: C3State, i: number): void {
  if (s.kind[i] !== C3_GOLD || s.spent[i]! >= 0) return;
  s.kind[i] = C3_WIRE;
  s.golds++;
  s.goldDue.push(s.tick + GOLD_AGAIN);
  say(s, { kind: "gold", i });
}
const starting = (x: number, y: number, to: number): CtPulse => ({ x, y, from: 0, to, p: HALF });

/** Half way through a tile: a terminal is taken, a tapped crossing splits the pulse, halves that came together close. */
function middle(s: C3State): void {
  if (s.closing) return close(s);
  const q = s.pulse!;
  takeGold(s, ctIndex(q.x, q.y));
  if (s.twin) takeGold(s, ctIndex(s.twin.x, s.twin.y));
  const c = ctIndex(q.x, q.y);
  if (s.twin || s.armed !== c || s.grid[c] !== CT_CROSS || !q.from) return;
  const [l, r] = c3Ways(q.from);
  count(s, { x: q.x, y: q.y, from: q.from, to: CT_OPP[q.from]! }, HALF);
  s.split = { c, a: [], b: [] };
  s.preTrail = s.trail;
  s.trail = [{ x: q.x, y: q.y, from: 0, to: l }];
  s.twinTrail = [{ x: q.x, y: q.y, from: 0, to: r }];
  s.pulse = { ...q, from: 0, to: l };
  s.twin = { ...q, from: 0, to: r };
  s.splits++;
  s.armed = -1;
  say(s, { kind: "split", i: c });
}
/** The end of a tile: count it and step on, or come together, or burn out. */
function onward(s: C3State): void {
  const now = s.twin ? [s.pulse!, s.twin] : [s.pulse!];
  const p = s.pulse!.p - CT_P_ONE;
  for (const q of now) {
    if (q.from) count(s, q);
    // The square a pulse was launched from is swapped for new soon after it leaves.
    else if (!s.split) s.spent[ctIndex(q.x, q.y)] = s.tick - s.lv.fadeTicks + 24;
  }
  s.odPart = 0;
  const heads = now.map(beyond);
  const idx = heads.map(at);
  if (s.split) {
    const hit = meet(s, s.split.c, s.split.a, s.split.b, idx[0]!, idx[1]!);
    if (hit) {
      s.closing = hit;
      const into = (q: CtPulse, k: number): CtPulse => (hit.who >= 0 && hit.who !== k ? { ...q, p } : { ...heads[k]!, to: 0, p });
      if (hit.who !== 1) s.trail = [...s.trail, { ...heads[0]!, to: 0 }];
      if (hit.who !== 0) s.twinTrail = [...s.twinTrail, { ...heads[1]!, to: 0 }];
      s.pulse = into(now[0]!, 0);
      s.twin = into(now[1]!, 1);
      return;
    }
  }
  const out: (C3Step & { cause: number; who: number })[] = [];
  const next = now.map((q, who): CtPulse => {
    const h = heads[who]!;
    const i = idx[who]!;
    if (i < 0) out.push({ x: q.x, y: q.y, from: q.to, to: 0, cause: CT_BURN_EDGE, who });
    else if (!ctAccepts(s.grid[i]!, h.from)) out.push({ ...h, to: 0, cause: CT_BURN_DEAD_END, who });
    else {
      if (s.split) (who ? s.split.b : s.split.a).push(i);
      const step = { ...h, to: ctExitFor(s.grid[i]!, h.from) };
      if (who) s.twinTrail = [...s.twinTrail.slice(-40), step];
      else s.trail = [...s.trail.slice(-40), step];
      return { ...step, p };
    }
    return q;
  });
  s.pulse = next[0]!;
  s.twin = next[1] ?? null;
  if (out.length) burn(s, out);
  if (s.armed >= 0 && !(s.pulse && ctIndex(s.pulse.x, s.pulse.y) === s.armed) && !c3SplitCells(s).includes(s.armed)) s.armed = -1;
}
/** The loop closes: everything on it and in it is counted and laid afresh, and the pulse waits where the halves met. */
function close(s: C3State): void {
  const { ring, cell } = s.closing!;
  const x = c3X(cell);
  const y = c3Y(cell);
  takeGold(s, cell);
  count(s, { x, y, from: 0, to: 0 }, HALF);
  const loop = c3Enclose(s, ring);
  s.loops++;
  s.loopTiles += loop.worth;
  s.bestLoop = Math.max(s.bestLoop, loop.worth);
  s.golds += loop.golds.length * C3_GOLD_INSIDE;
  s.goldsIn += loop.golds.length;
  loop.golds.forEach((_, k) => s.goldDue.push(s.tick + 60 + k * 20));
  say(s, { kind: "loop", i: cell, ...loop });
  const tails = [...s.split!.a, ...s.split!.b].filter((i) => !loop.ring.includes(i));
  park(s, s.lv.loopWait);
  s.trail = [];
  s.twinTrail = [];
  s.preTrail = [];
  for (const i of [...loop.ring, ...loop.inside]) if (s.kind[i] !== C3_DEAD) lay(s, i, 28 + far(i, cell) * 2);
  for (const i of tails) if (s.spent[i]! >= 0) s.spent[i] = Math.max(s.spent[i]!, s.tick - Math.floor((s.lv.fadeTicks * 3) / 5));
  s.grid[cell] = 0;
  s.laid[cell] = -1;
  // It first points at the nearest terminal, off the rim and used wire where it can.
  let best = Number.MAX_SAFE_INTEGER;
  s.launch = { x, y, dir: CT_N };
  for (const d of CT_SIDES) {
    const j = at(beyond({ x, y, to: d }));
    if (j < 0 || s.kind[j] === C3_DEAD) continue;
    let near = 99;
    s.kind.forEach((g, i) => {
      if (g === C3_GOLD) near = Math.min(near, far(i, j));
    });
    const v = near * 4 + (ctOnRim(c3X(j), c3Y(j)) ? 3 : 0) + (s.spent[j]! >= 0 ? 20 : 0);
    if (v < best) {
      best = v;
      s.launch.dir = d;
    }
  }
}
function release(s: C3State): void {
  const from = s.launch;
  s.wait = 0;
  s.twinTrail = [];
  s.preTrail = [];
  if (from) {
    s.launch = null;
    s.pulse = starting(from.x, from.y, from.dir);
    s.trail = [{ x: from.x, y: from.y, from: 0, to: from.dir }];
    return say(s, { kind: "go", i: ctIndex(from.x, from.y) });
  }
  const { x, y, side } = s.src;
  const i = ctIndex(x, y);
  if (!ctAccepts(s.grid[i]!, side)) {
    s.trail = [];
    return burn(s, [{ x, y, from: side, to: 0, cause: CT_BURN_SOURCE, who: 0 }]);
  }
  const to = ctExitFor(s.grid[i]!, side);
  s.pulse = { x, y, from: side, to, p: 0 };
  s.trail = [{ x, y, from: side, to }];
  say(s, { kind: "go", i });
}
/** Used wire is swapped for new once its time is up: never under a pulse, just ahead of one or in a loop being made. */
function replaceSpent(s: C3State): void {
  const keep = (i: number) =>
    (s.pulse && ctIndex(s.pulse.x, s.pulse.y) === i) || (s.twin && ctIndex(s.twin.x, s.twin.y) === i) || inSplit(s, i) || (s.closing?.ring.includes(i) ?? false) || c3Heads(s).some((h) => at(h) === i);
  for (let i = 0; i < CT_CELLS; i++) if (s.spent[i]! >= 0 && s.tick - s.spent[i]! >= s.lv.fadeTicks && !keep(i)) lay(s, i);
}

function step(state: C3State, input: ArcadeInputEvent | null): C3State {
  if (state.ended) return state;
  const s = copy(state);
  s.tick++;
  if (input?.k === CT_INPUT_TURN) tap(s, input.a, input.b);
  else if (input?.k === CT_INPUT_OVERDRIVE) {
    s.acted = 1;
    s.od = input.a ? 1 : 0;
    if (!s.od) s.held = 0;
  }
  replaceSpent(s);
  const due = s.goldDue.filter((t) => s.tick >= t).length;
  if (due) {
    s.goldDue = s.goldDue.filter((t) => s.tick < t);
    for (let k = 0; k < due; k++) dealGold(s);
  }
  if (!s.pulse) {
    if (--s.wait <= 0) release(s);
  } else {
    const v = unitsNow(s);
    const was = s.pulse.p;
    s.pulse = { ...s.pulse, p: was + v };
    if (s.twin) s.twin = { ...s.twin, p: was + v };
    if (s.od) {
      s.odPart += v;
      s.odTicks++;
    }
    if (was < HALF && s.pulse.p >= HALF) middle(s);
    if (s.pulse && s.pulse.p >= CT_P_ONE) onward(s);
  }
  if (!s.ended && s.tick >= CT_RUN_TICKS) {
    s.ended = 1;
    s.endTick = s.tick;
  }
  return s;
}

/* ================================ The score, checkpoints and the game ================================ */

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function c3Parts(s: C3State): StdPart[] {
  const sparks = s.ended === 2 ? 0 : s.sparks;
  const max = (k: number) => C3_SPEC.parts[k]!.max;
  return [
    stdPart(C3_SPEC, "core", stdLine(max(0), s.charge, s.lv.coreFull), `${many(s.fresh, "tile")}, ${s.odFresh} at Overdrive`),
    stdPart(C3_SPEC, "loops", stdLine(max(1), s.loopTiles, s.lv.loopFull), s.loops ? `${many(s.loops, "loop")}, the best counting ${s.bestLoop}` : s.splits ? "none closed" : "no splits"),
    stdPart(C3_SPEC, "gold", stdLine(max(2), s.golds, s.lv.goldFull), `${s.golds - s.goldsIn * C3_GOLD_INSIDE} run through, ${s.goldsIn} inside a loop`),
    stdPart(C3_SPEC, "sparks", stdLine(max(3), sparks, s.lv.sparks), s.ended === 2 ? "burnt out" : `${sparks} of ${s.lv.sparks}`),
  ];
}

const cell = (q: { x: number; y: number } | null) => (q ? ctIndex(q.x, q.y) : -1);

export function c3Checkpoint(s: C3State): { tick: number; fresh: number; ended: number; checksum: number } {
  const flat = [
    s.tick, s.level, s.fresh, s.odFresh, s.loops, s.streak, s.best, s.sparks, s.burns, s.od, s.ended, s.wait, s.held, s.odPart, s.charge, s.golds, s.goldsIn, s.loopTiles, s.armed, s.goldK,
    s.src.k, cell(s.pulse), s.pulse?.from ?? 0, s.pulse?.to ?? 0, s.pulse?.p ?? 0, cell(s.twin), s.twin?.from ?? 0, s.twin?.to ?? 0, cell(s.launch), s.launch?.dir ?? 0,
    s.split?.c ?? -1, ...(s.split?.a ?? []), -1, ...(s.split?.b ?? []), -1, s.closing?.cell ?? -1, ...s.goldDue, -1,
    ...s.grid, ...s.kind, ...s.spent, ...s.gen, ...s.laid,
  ];
  return { tick: s.tick, fresh: s.fresh, ended: s.ended, checksum: hashInts(flat) };
}

const games = new Map<Level, ArcadeGame<CtState, ArcadeInputEvent | null>>();
/** circuitRev 3's game at a level; one object for each. Typed on the shared state, like the older stamps' (circuit.ts). */
export function c3Game(level: Level): ArcadeGame<CtState, ArcadeInputEvent | null> {
  let g = games.get(level);
  if (!g) {
    g = {
      key: "circuit",
      runTicks: CT_RUN_TICKS,
      init: (seed) => c3Init(seed, level),
      step: (s, input) => step(s as C3State, input),
      isOver: (s) => s.ended !== 0,
      score: (s) => stdScore(c3Parts(s as C3State), Boolean(s.acted)),
      draw: () => {},
      inputRanges: [inputRange(CT_INPUT_TURN, [0, CT_COLS - 1], [0, CT_ROWS - 1]), inputRange(CT_INPUT_OVERDRIVE, [0, 1])],
    };
    games.set(level, g);
  }
  return g;
}
