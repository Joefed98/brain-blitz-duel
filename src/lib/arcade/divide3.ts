/**
 * The Divide on divideRev 3 (1 Jan 2027; docs/arcade-standard/divide.md): more sparks, fire and cages. Agreed with Joe on
 * 31 Dec 2026 (docs/build-dec-2026/races-final-dec31.md) and played by him as a rough prototype first
 * (docs/prototypes/divide-dec31/). divide.ts holds stamps 1 and 2, which play exactly as they did.
 *
 * The field is divideRev 2's: 20 × 34 open cells inside a thin rail that is yours from the start. Each deal stands three
 * beacons, a few solid blocks and its sparks in new places.
 *
 *  - **You** run along your own land and, off it, lay a wire. Home again the loop closes: the wire and every open pocket with
 *    no spark in it become yours. A turn is taken on a cell's centre; one asked for a moment after a centre still counts
 *    there (DIVIDE3_LATE), and a second turn can be asked for before the first is taken. A tap stops you on your own land.
 *  - **A solid block** counts for no land. A wire that reaches one is home, and a block your land touches is yours.
 *  - **Bouncers** fly straight. **Hunters** turn towards the nearest bit of an open wire. Both bounce off land, blocks and
 *    the wire, only mind a wire in their own open area, and fly faster as you claim more.
 *  - **Fire:** a spark's touch lights the wire there. It smoulders (`smoulder`), then burns towards you (`fire`). Home before
 *    it catches you and the cut is yours; caught, you lose a life and go back to where you left your land.
 *  - **A cage:** a spark shut in a pocket of `cage` cells or fewer goes out for good and the pocket is yours. If a wire shut
 *    it you are charged, and your next trip is **lightning**: one instant cut straight to your land on the far side, through
 *    blocks and all, which cages in pockets DIVIDE3_BOLT_CAGE times as big and never charges you again itself.
 *  - **The patrol** runs along the line between your land and the open ground and costs a life if it reaches you there.
 *  - Three lives, 75 s. The run ends with 75 % of the field claimed, the third life lost, or the buzzer.
 *
 * Scoring (the arcade standard, 200 in all): see DIVIDE_STD_SPEC_V3. A cut is worth its size squared, so twice the land pays
 * four times as much; the core is a straight line of those units.
 *
 * Input: as the older stamps (kind DIVIDE_INPUT, `a` = 1 up, 2 right, 3 down, 4 left, 5 a tap), one a tick.
 *
 * Whole numbers only: places in 1/256 world px, directions as vectors DIVIDE3_UNIT long, the engine's PRNG for the deal and
 * its integer root for lengths. `divide3Step` is pure; `divide3Advance` is the same step on a state nobody else holds.
 */
import type { Level } from "@/lib/levels/levels";
import { inputRange, isqrt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSpeedInt, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import type { DivideLevel, DivideLoop, DividePlan, DividePop, DivideState } from "./divide";
import { DIVIDE_LEVELS_V3, type Divide3Level } from "./divide3Levels";

export { DIVIDE_LEVELS_V3, type Divide3Level };

/** divideRev 3 (1 Jan 2027). */
export const DIVIDE_REV_CAGE = 3;

/* ================================ The field ================================ */

/** The lattice: 20 × 34 open cells and the rail round them (divide.ts DIVIDE_GRID_V2, the same field). */
export const DIVIDE3_COLS = 22;
export const DIVIDE3_ROWS = 36;
const COLS = DIVIDE3_COLS;
const ROWS = DIVIDE3_ROWS;
const N = COLS * ROWS;
/** A cell and the rail, 1/256 px. */
const CU = 24 * 256;
const EDGE = 8 * 256;
const FIELD = (COLS - 2) * (ROWS - 2);

export const DIVIDE3_RUN_TICKS = 75 * 60;
export const DIVIDE3_LIVES = 3;
/** You, 1/256 px a tick: 7 cells a second out on the wire, 11 on your own land. */
export const DIVIDE3_SPEED = 717;
export const DIVIDE3_RUN = 1126;
/** A turn asked for this soon after a centre is still taken there (1/256 px past it: 50 ms on the wire). */
export const DIVIDE3_LATE = 3 * DIVIDE3_SPEED;
/** A turn that cannot be taken is forgotten after this many ticks. */
const WANT_TICKS = 12;
/** A spark's core and the wire's half width, world px: a touch is the one reaching the other. */
export const DIVIDE3_SPARK_R = 7;
export const DIVIDE3_WIRE_W = 3;
const R = DIVIDE3_SPARK_R * 256;
const REACH = (DIVIDE3_SPARK_R + DIVIDE3_WIRE_W) * 256;
/** The patrol's middle this close to yours costs a life. */
const PATROL_REACH = 15 * 256;
/** Lightning cages in pockets this many times as big as a wire can. */
export const DIVIDE3_BOLT_CAGE = 3;
/** Nothing can hurt you for this long after lightning, and after a life lost. */
export const DIVIDE3_BOLT_SHIELD = 45;
export const DIVIDE3_HIT_SHIELD = 90;
/** Hunters leave a fresh wire alone for this long. */
export const DIVIDE3_HUNT_AFTER = 21;
/** The patrol takes this long to slide to a new line when its own has gone. */
export const DIVIDE3_GLIDE = 24;
/** A direction's length; the least a bounce off the wire leaves of either axis (so no spark ever runs dead straight). */
export const DIVIDE3_UNIT = 16384;
const UNIT = DIVIDE3_UNIT;
const LEAST = 2949;
/** A life lost: to the fire, or to the patrol. */
export const DIVIDE3_BY_FIRE = 1;
export const DIVIDE3_BY_PATROL = 2;

/** Up, right, down, left as 1 to 4 (0 none), as the inputs. */
const DC = [0, 0, 1, 0, -1];
const DR = [0, -1, 0, 1, 0];
const STEP = [0, -COLS, 1, COLS, -1];
const BACK = [0, 3, 4, 1, 2];
const TAP = 5;

const isRail = (i: number) => i % COLS === 0 || i % COLS === COLS - 1 || i < COLS || i >= N - COLS;
const mid = (i: number, n: number) => (i === 0 ? EDGE / 2 : i === n - 1 ? EDGE + (n - 2) * CU + EDGE / 2 : EDGE + (i - 1) * CU + CU / 2);
const X: number[] = [];
const Y: number[] = [];
for (let i = 0; i < N; i++) {
  X.push(mid(i % COLS, COLS));
  Y.push(mid(Math.floor(i / COLS), ROWS));
}
/** A cell's centre, 1/256 px. */
export const divide3X = (cell: number): number => X[cell]!;
export const divide3Y = (cell: number): number => Y[cell]!;
const line1 = (p: number, n: number) => (p < EDGE ? 0 : Math.min(n - 1, 1 + Math.floor((p - EDGE) / CU)));
/** The cell a place (1/256 px) is in. */
export const divide3CellAt = (x: number, y: number): number => line1(y, ROWS) * COLS + line1(x, COLS);
/** The next cell that way, or -1 off the board. */
export function divide3Next(cell: number, dir: number): number {
  const c = (cell % COLS) + DC[dir]!;
  const r = Math.floor(cell / COLS) + DR[dir]!;
  return c < 0 || r < 0 || c >= COLS || r >= ROWS ? -1 : r * COLS + c;
}
const gap = (a: number, b: number) => Math.abs(X[a]! - X[b]!) + Math.abs(Y[a]! - Y[b]!);
const q14 = (v: number) => Math.floor((v + UNIT / 2) / UNIT);
function unit(x: number, y: number): [number, number] {
  const len = isqrt(x * x + y * y);
  return len ? [Math.round((x * UNIT) / len), Math.round((y * UNIT) / len)] : [UNIT, 0];
}

/* ================================ State ================================ */

export interface DivideSpark {
  /** 0 a bouncer, 1 a hunter. */
  k: number;
  x: number;
  y: number;
  /** Its direction, DIVIDE3_UNIT long. */
  vx: number;
  vy: number;
  /** Its own speed, percent of the level's. */
  f: number;
  /** The tick it was caged (0 while it flies). */
  out: number;
  /** 1 while a hunter is turning towards your wire. */
  awake: number;
}

/** The patrol: on the edge between the open cell `o` and the land in direction `d` of it, `p` (1/256 px) along that edge. */
export interface DividePatrol {
  o: number;
  d: number;
  /** 1 keeps the land on its left, -1 on its right. */
  sense: number;
  p: number;
  x: number;
  y: number;
  /** Ticks left of a slide to a new line, and where the slide began. */
  glide: number;
  gx: number;
  gy: number;
}

/** A fire on the wire: how far along it has come (1/256 cells from where you left) and the ticks it still smoulders. */
export interface DivideFire {
  at: number;
  hold: number;
}

export interface DivideBlock {
  /** Its top left cell on the lattice, and its size in cells. */
  c: number;
  r: number;
  w: number;
  h: number;
}

export interface Divide3Plan extends DividePlan {
  blocks: readonly DivideBlock[];
  /** Per lattice cell: 0, or its block's number from 1. */
  blk: readonly number[];
}

/** A closed cut on divideRev 3. */
export interface Divide3Loop extends DivideLoop {
  /** What it added to the cuts' units (divide3CutUnits). */
  units: number;
  /** Sparks it caged, whether it was lightning, and whether the wire was alight as it closed. */
  caged: number;
  bolt: number;
  saved: number;
}

/**
 * divideRev 3's state: the older stamps' fields, which every reader of a Divide run shares, and its own. `cuts` is lives lost
 * and `chain` stays 0. Pops: 1 a cut closed (v cells), 2 a life lost (v why), 4 a beacon (v which), 6 the target, 8 a spark
 * caged (v which), 9 the wire lit (v how many fires now), 10 charged, 11 lightning (v cells), 12 home ahead of the fire.
 */
export interface Divide3State extends Omit<DivideState, "plan" | "lv" | "loops"> {
  rev: 3;
  lv: Divide3Level & DivideLevel;
  plan: Divide3Plan;
  loops: readonly Divide3Loop[];
  /** The open field less the blocks. */
  field: number;
  /** The cell you are on or have just left, the one you are running to (-1 standing), and how far towards it. */
  cell: number;
  to: number;
  prog: number;
  /** The turn after `want`, the tick `want` was asked at, and a stop asked for. */
  want2: number;
  wantT: number;
  halt: number;
  /** The tick the wire left your land. */
  wireT: number;
  sparks: readonly DivideSpark[];
  fires: readonly DivideFire[];
  patrol: DividePatrol;
  /** Ticks for which nothing can hurt you. */
  shield: number;
  /** 1 when your next trip is lightning. */
  charge: number;
  /** The cuts' units, the sparks caged and the cuts brought home alight. */
  units: number;
  cages: number;
  saves: number;
  /** The last lightning. */
  bolt: { t: number; from: number; to: number } | null;
  /** The last life lost: where you were and why. */
  hit: { t: number; why: number; x: number; y: number; fire: number } | null;
}

/** Whether a Divide state is divideRev 3's. */
export const isDivide3 = (s: { rev: number }): s is Divide3State => s.rev === DIVIDE_REV_CAGE;

function pushPop(pops: readonly DividePop[], t: number, k: number, x: number, y: number, v: number): readonly DividePop[] {
  return [...(pops.length >= 14 ? pops.slice(pops.length - 13) : pops), { t, k, x: x >> 8, y: y >> 8, v }];
}

/* ---------- what a board and a wire work out to (kept per array, never in the state) ---------- */

interface Ground {
  /** Land or block. */
  solid: Uint8Array;
  /** Each open cell's area (cells joined through open ground share one), -1 on land. */
  area: Int16Array;
}
const grounds = new WeakMap<readonly number[], Ground>();
const SCRATCH = new Int32Array(N);
/** Names the open areas of `solid` in `area` and gives their sizes. */
function flood(solid: Uint8Array, area: Int16Array): number[] {
  area.fill(-1);
  const sizes: number[] = [];
  for (let i = 0; i < N; i++) {
    if (solid[i] || area[i]! >= 0) continue;
    const id = sizes.length;
    let n = 0;
    let top = 0;
    SCRATCH[top++] = i;
    area[i] = id;
    while (top) {
      const c = SCRATCH[--top]!;
      n++;
      // An open cell is never on the lattice's outer ring, so its four neighbours always exist.
      for (let d = 1; d <= 4; d++) {
        const m = c + STEP[d]!;
        if (!solid[m] && area[m]! < 0) {
          area[m] = id;
          SCRATCH[top++] = m;
        }
      }
    }
    sizes.push(n);
  }
  return sizes;
}
function groundOf(s: Pick<Divide3State, "owned" | "plan">): Ground {
  let g = grounds.get(s.owned);
  if (!g) {
    const solid = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (s.owned[i] || s.plan.blk[i]) solid[i] = 1;
    g = { solid, area: new Int16Array(N) };
    flood(solid, g.area);
    grounds.set(s.owned, g);
  }
  return g;
}
const wires = new WeakMap<readonly number[], Uint16Array>();
/** Each wire cell's place along it, from 1 (0: not on it). */
function wireIndex(trail: readonly number[]): Uint16Array {
  let w = wires.get(trail);
  if (!w) {
    w = new Uint16Array(N);
    for (let i = 0; i < trail.length; i++) w[trail[i]!] = i + 1;
    wires.set(trail, w);
  }
  return w;
}

/** How many cells of the wire are laid (the one you are running into is on it already). */
export const divide3Laid = (s: Pick<Divide3State, "trail" | "cell">): number => (s.trail.length ? wireIndex(s.trail)[s.cell]! : 0);
/** How far along the wire you are, 1/256 cells from where you left your land. */
export function divide3Head(s: Pick<Divide3State, "trail" | "cell" | "to" | "prog">): number {
  if (!s.trail.length) return 0;
  return wireIndex(s.trail)[s.cell]! * 256 + (s.to >= 0 ? Math.floor((s.prog * 256) / gap(s.cell, s.to)) : 0);
}
/** The foremost fire on the wire, 1/256 cells along it (-1: none). */
export function divide3Front(s: Pick<Divide3State, "fires">): number {
  let f = -1;
  for (const q of s.fires) if (q.at > f) f = q.at;
  return f;
}
/** Percent faster than at the start everything that hunts you moves (0 to the level's `rush`). */
function paceOf(s: Divide3State, v: number): number {
  const goal = divide3Goal(s);
  return v + Math.floor((v * s.lv.rush * Math.min(goal, s.land)) / (100 * goal));
}
/** Cells that win the run. */
export function divide3Goal(s: Pick<Divide3State, "lv" | "field">): number {
  return Math.ceil((s.lv.target * s.field) / 100);
}

/* ================================ The deal ================================ */

const SHAPES: readonly (readonly [number, number])[] = [[2, 4], [4, 2], [3, 3], [2, 3], [3, 2], [5, 2], [2, 5]];

export function divide3Init(seed: number, level: Level = "normal"): Divide3State {
  const own = DIVIDE_LEVELS_V3[level];
  const lv: Divide3State["lv"] = { ...own, loops: 0, loopSpeed: [0, 0], bounceSpeed: [0, 0], patrolSpeed: own.patrol, patrolFrom: 0, par: DIVIDE3_TIME_FULL };
  let rng = seed | 0;
  const draw = (n: number) => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  // A beacon in each third of the field.
  const beacons: number[] = [];
  for (let k = 0; k < 3; k++) {
    const c = 3 + draw(16);
    beacons.push((3 + k * 11 + draw(k === 2 ? 7 : 9)) * COLS + c);
  }
  // Solid blocks, three cells clear of the walls, of one another and of the way in, and off the beacons.
  const blocks: DivideBlock[] = [];
  const blk = new Array<number>(N).fill(0);
  let field = FIELD;
  for (let tries = 0; tries < 400 && blocks.length < own.blocks; tries++) {
    const [w, h] = SHAPES[draw(SHAPES.length)]!;
    const c = 4 + draw(COLS - 7 - w);
    const r = 4 + draw(ROWS - 10 - h);
    if (blocks.some((b) => c <= b.c + b.w + 2 && c + w + 2 >= b.c && r <= b.r + b.h + 2 && r + h + 2 >= b.r)) continue;
    if (beacons.some((b) => b % COLS >= c - 1 && b % COLS <= c + w && Math.floor(b / COLS) >= r - 1 && Math.floor(b / COLS) <= r + h)) continue;
    blocks.push({ c, r, w, h });
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) blk[(r + j) * COLS + c + i] = blocks.length;
    field -= w * h;
  }
  // Sparks spread down the field, the hunters among them anywhere, none near where you start.
  const total = own.bouncers + own.hunters;
  const kinds: number[] = [];
  for (let i = 0; i < total; i++) kinds.push(i < own.hunters ? 1 : 0);
  for (let i = total - 1; i > 0; i--) {
    const j = draw(i + 1);
    [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!];
  }
  const sparks: DivideSpark[] = [];
  const deep = (ROWS - 2 - 9) * CU;
  for (let i = 0; i < total; i++) {
    let x = 0;
    let y = 0;
    for (let t = 0; t < 200; t++) {
      x = EDGE + (3 * CU) / 2 + draw((COLS - 5) * CU);
      y = EDGE + (3 * CU) / 2 + Math.floor((i * deep + draw(deep)) / total);
      const clear = [[0, 0], [CU / 2, 0], [-CU / 2, 0], [0, CU / 2], [0, -CU / 2]].every(([dx, dy]) => !blk[divide3CellAt(x + dx!, y + dy!)]);
      if (clear && (t >= 120 || sparks.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 >= (3 * CU) ** 2))) break;
    }
    // Between 18 and 72 degrees off the level, any of the four ways.
    const a = 325 + draw(626);
    const [vx, vy] = unit(draw(2) ? a : -a, draw(2) ? 1275 - a : a - 1275);
    sparks.push({ k: kinds[i]!, x, y, vx, vy, f: 90 + draw(21), out: 0, awake: 0 });
  }
  const owned: number[] = [];
  for (let i = 0; i < N; i++) owned.push(isRail(i) ? 1 : 0);
  const cell = (ROWS - 1) * COLS + (COLS >> 1);
  // The patrol starts at the far end, going either way round.
  const patrol: DividePatrol = { o: COLS + 4 + draw(COLS - 8), d: 1, sense: draw(2) ? 1 : -1, p: 0, x: 0, y: 0, glide: 0, gx: 0, gy: 0 };
  placePatrol(patrol);
  return {
    rev: DIVIDE_REV_CAGE,
    ...(level === "normal" ? {} : { level }),
    lv,
    plan: { hazards: [], beacons, blocks, blk },
    tick: 0,
    rng,
    owned,
    land: 0,
    trail: [],
    anchor: -1,
    px: X[cell]!,
    py: Y[cell]!,
    dir: 0,
    want: 0,
    lives: DIVIDE3_LIVES,
    cuts: 0,
    bmask: 0,
    beacons: 0,
    chain: 0,
    chainAt: -100000,
    chainPts: 0,
    nears: 0,
    nearMask: 0,
    targetTick: 0,
    ended: 0,
    endTick: 0,
    acted: 0,
    claimHash: 0,
    pops: [],
    claim: null,
    cut: null,
    loops: [],
    field,
    cell,
    to: -1,
    prog: 0,
    want2: 0,
    wantT: 0,
    halt: 0,
    wireT: 0,
    sparks,
    fires: [],
    patrol,
    shield: 0,
    charge: 0,
    units: 0,
    cages: 0,
    saves: 0,
    bolt: null,
    hit: null,
  };
}

/* ================================ A cut ================================ */

/** What closing a wire through `cells` would do now: each open pocket it leaves, its sparks and what becomes of it. */
export interface Divide3Verdict {
  area: Int16Array;
  sizes: readonly number[];
  /** Per pocket: stays open, is claimed, or is a cage. */
  fate: readonly ("open" | "claim" | "cage")[];
  /** The sparks it cages. */
  caged: readonly number[];
  /** Cells it claims, the wire's own included. */
  gain: number;
}
export function divide3Judge(s: Divide3State, cells: readonly number[], bolt: boolean): Divide3Verdict {
  const was = groundOf(s).solid;
  const solid = was.slice();
  let gain = 0;
  for (const c of cells) {
    if (!was[c]) gain++;
    solid[c] = 1;
  }
  const area = new Int16Array(N);
  const sizes = flood(solid, area);
  const held: number[][] = sizes.map(() => []);
  let live = 0;
  s.sparks.forEach((p, i) => {
    if (p.out) return;
    live++;
    let c = divide3CellAt(p.x, p.y);
    if (area[c]! < 0) c = nearestOpen(solid, p.x, p.y);
    if (c >= 0) held[area[c]!]!.push(i);
  });
  // With every spark out the biggest pocket stays open, so one cut never takes the whole field.
  let keep = -1;
  if (!live) for (let i = 0; i < sizes.length; i++) if (keep < 0 || sizes[i]! > sizes[keep]!) keep = i;
  const most = s.lv.cage * (bolt ? DIVIDE3_BOLT_CAGE : 1);
  const caged: number[] = [];
  const fate = sizes.map((n, i) => {
    if (!held[i]!.length) return i === keep ? "open" as const : "claim" as const;
    if (n > most) return "open" as const;
    caged.push(...held[i]!);
    return "cage" as const;
  });
  fate.forEach((f, i) => {
    if (f !== "open") gain += sizes[i]!;
  });
  return { area, sizes, fate, caged, gain };
}
function nearestOpen(solid: Uint8Array, x: number, y: number): number {
  let best = -1;
  let bd = Number.MAX_SAFE_INTEGER;
  for (let i = 0; i < N; i++) {
    if (solid[i]) continue;
    const d = (X[i]! - x) ** 2 + (Y[i]! - y) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}
/** The cells lightning crosses from `cell` that way, blocks and all, and your land it ends on. */
export function divide3Line(s: Pick<Divide3State, "owned">, cell: number, dir: number): { cells: number[]; end: number } | null {
  const cells: number[] = [];
  for (let c = divide3Next(cell, dir); c >= 0; c = divide3Next(c, dir)) {
    if (s.owned[c]) return { cells, end: c };
    cells.push(c);
  }
  return null;
}

/** The cuts' full figure: about two cuts of a quarter of the field, or three of a fifth. */
export const DIVIDE3_UNITS_FULL = 1200;
/** What a cut of `cells` is worth: its percent of the field, squared (a quarter of it is 625). */
export function divide3CutUnits(cells: number, field: number): number {
  return Math.floor((cells * cells * 10000) / (field * field));
}

function close(s: Divide3State, cells: readonly number[], end: number, bolt: boolean): void {
  const j = divide3Judge(s, cells, bolt);
  const owned = s.owned.slice();
  const took: number[] = [];
  const before = groundOf(s).solid;
  for (const c of cells) {
    if (!before[c]) took.push(c);
    owned[c] = 1;
  }
  for (let i = 0; i < N; i++) if (j.area[i]! >= 0 && j.fate[j.area[i]!] !== "open") {
    owned[i] = 1;
    took.push(i);
  }
  // A block your land touches is yours, all of it.
  s.plan.blocks.forEach((b, k) => {
    const mine: number[] = [];
    let touch = false;
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const c = (b.r + y) * COLS + b.c + x;
      mine.push(c);
      if (owned[c]) touch = true;
      for (let d = 1; d <= 4; d++) if (owned[c + STEP[d]!] && s.plan.blk[c + STEP[d]!] !== k + 1) touch = true;
    }
    if (touch) for (const c of mine) owned[c] = 1;
  });
  const t = s.tick;
  const sparks = s.sparks.map((p, i) => (j.caged.includes(i) ? { ...p, out: t, awake: 0 } : p));
  const units = divide3CutUnits(took.length, s.field);
  const saved = s.fires.length > 0 && !bolt ? 1 : 0;
  let c0 = COLS;
  let r0 = ROWS;
  let c1 = 0;
  let r1 = 0;
  for (const c of took) {
    c0 = Math.min(c0, c % COLS);
    c1 = Math.max(c1, c % COLS);
    r0 = Math.min(r0, Math.floor(c / COLS));
    r1 = Math.max(r1, Math.floor(c / COLS));
  }
  s.owned = owned;
  s.land += took.length;
  s.units += units;
  s.cages += j.caged.length;
  s.saves += saved;
  s.claimHash = hashInts([s.claimHash, t, took.length, end, j.caged.length]);
  s.claim = { t, at: end, cells: took };
  s.loops = [...s.loops, { t, n: took.length, c0, r0, c1, r1, at: end, chain: 0, near: 0, units, caged: j.caged.length, bolt: bolt ? 1 : 0, saved }];
  s.pops = pushPop(s.pops, t, 1, X[end]!, Y[end]!, took.length);
  for (const i of j.caged) s.pops = pushPop(s.pops, t, 8, s.sparks[i]!.x, s.sparks[i]!.y, i);
  if (saved) s.pops = pushPop(s.pops, t, 12, X[end]!, Y[end]!, took.length);
  s.plan.beacons.forEach((b, i) => {
    if ((s.bmask >> i) & 1 || !owned[b]) return;
    s.bmask |= 1 << i;
    s.beacons++;
    s.pops = pushPop(s.pops, t, 4, X[b]!, Y[b]!, i);
  });
  s.trail = [];
  s.anchor = -1;
  s.fires = [];
  // A spark the new land caught on its line is set back in the nearest open cell.
  const { solid } = groundOf(s);
  s.sparks = sparks.map((p) => {
    if (p.out || !solid[divide3CellAt(p.x, p.y)]) return p;
    const c = nearestOpen(solid, p.x, p.y);
    return c < 0 ? p : { ...p, x: X[c]!, y: Y[c]! };
  });
  if (j.caged.length && !bolt) {
    s.charge = 1;
    s.pops = pushPop(s.pops, t, 10, X[end]!, Y[end]!, 0);
  }
  rehome(s);
  if (s.land >= divide3Goal(s)) {
    s.targetTick = t;
    s.pops = pushPop(s.pops, t, 6, X[end]!, Y[end]!, s.land);
    finish(s, 1);
  }
}
function finish(s: Divide3State, how: number): void {
  s.ended = how;
  s.endTick = s.tick;
}

/* ================================ The patrol ================================ */

const ahead = (q: DividePatrol) => ((q.d - 1 + (q.sense > 0 ? 1 : 3)) % 4) + 1;
function placePatrol(q: DividePatrol): void {
  const t = ahead(q);
  q.x = X[q.o]! + (DC[q.d]! * CU) / 2 + DC[t]! * (q.p - CU / 2);
  q.y = Y[q.o]! + (DR[q.d]! * CU) / 2 + DR[t]! * (q.p - CU / 2);
}
const onEdge = (s: Divide3State, solid: Uint8Array, o: number, d: number) => !solid[o] && s.owned[o + STEP[d]!] === 1;
/** Its line has gone: on to the nearest one left, never one on top of you. */
function rehome(s: Divide3State): void {
  const { solid } = groundOf(s);
  if (onEdge(s, solid, s.patrol.o, s.patrol.d)) return;
  const { x: fx, y: fy } = s.patrol;
  let to = -1;
  let bd = Number.MAX_SAFE_INTEGER;
  for (let i = 0; i < N; i++) {
    if (solid[i]) continue;
    for (let d = 1; d <= 4; d++) {
      if (s.owned[i + STEP[d]!] !== 1) continue;
      const x = X[i]! + (DC[d]! * CU) / 2;
      const y = Y[i]! + (DR[d]! * CU) / 2;
      const near = (x - s.px) ** 2 + (y - s.py) ** 2 < (6 * CU) ** 2;
      const k = (x - fx) ** 2 + (y - fy) ** 2 + (near ? 1e13 : 0);
      if (k < bd) {
        bd = k;
        to = i * 8 + d;
      }
    }
  }
  if (to < 0) return;
  const q: DividePatrol = { ...s.patrol, o: to >> 3, d: to & 7, p: CU / 2, glide: DIVIDE3_GLIDE, gx: fx, gy: fy };
  placePatrol(q);
  s.patrol = q;
}
function stepPatrol(s: Divide3State): void {
  const { solid } = groundOf(s);
  const q = { ...s.patrol };
  s.patrol = q;
  if (q.glide > 0 && --q.glide > 0) return;
  walkPatrol(s, solid, q, paceOf(s, s.lv.patrol));
  if (onEdge(s, solid, q.o, q.d)) placePatrol(q);
  else rehome(s);
}
/** `v` further along its line, in place. */
function walkPatrol(s: Divide3State, solid: Uint8Array, q: DividePatrol, v: number): void {
  q.p += v;
  while (q.p >= CU) {
    q.p -= CU;
    const t = ahead(q);
    const a = q.o + STEP[t]!;
    const b = a + STEP[q.d]!;
    if (solid[a]) {
      if (s.owned[a]) q.d = t;
      else {
        // A block that is not yours: it turns round.
        q.sense = -q.sense;
        q.p = CU - q.p;
        break;
      }
    } else if (!solid[b]) {
      q.o = b;
      q.d = BACK[t]!;
    } else if (s.owned[b]) q.o = a;
    else {
      q.sense = -q.sense;
      break;
    }
  }
}
/** Points along the patrol's line, `cells` of them each `step` (1/256 px) on: where it is going, or (`back`) where it came
 * from. Display only. */
export function divide3PatrolPath(s: Divide3State, cells: number, step: number, back = false): { x: number; y: number }[] {
  const q = { ...s.patrol };
  if (q.glide) return [];
  const { solid } = groundOf(s);
  if (back) {
    q.sense = -q.sense;
    q.p = CU - q.p;
  }
  const out = [{ x: s.patrol.x, y: s.patrol.y }];
  for (let i = 0; i < cells; i++) {
    walkPatrol(s, solid, q, step);
    if (!onEdge(s, solid, q.o, q.d)) break;
    placePatrol(q);
    out.push({ x: q.x, y: q.y });
  }
  return out;
}
/** Where the patrol is drawn and where it can touch you (sliding, it can't). */
export function divide3PatrolAt(q: DividePatrol): { x: number; y: number } {
  if (!q.glide) return { x: q.x, y: q.y };
  const k = DIVIDE3_GLIDE - q.glide;
  return { x: q.gx + Math.floor(((q.x - q.gx) * k) / DIVIDE3_GLIDE), y: q.gy + Math.floor(((q.y - q.gy) * k) / DIVIDE3_GLIDE) };
}

/* ================================ Sparks ================================ */

/** The wire's nearest point to (x, y) within a cell or so: its squared distance, the point and how far along (1/256 cells). */
function nearWire(s: Divide3State, x: number, y: number): { d: number; x: number; y: number; at: number } {
  const idx = wireIndex(s.trail);
  const here = idx[s.cell]!;
  const best = { d: Number.MAX_SAFE_INTEGER, x: 0, y: 0, at: 0 };
  const look = (ax: number, ay: number, bx: number, by: number, from: number, to: number) => {
    const qx = x < Math.min(ax, bx) ? Math.min(ax, bx) : x > Math.max(ax, bx) ? Math.max(ax, bx) : x;
    const qy = y < Math.min(ay, by) ? Math.min(ay, by) : y > Math.max(ay, by) ? Math.max(ay, by) : y;
    const d = (x - qx) ** 2 + (y - qy) ** 2;
    if (d >= best.d) return;
    const len = Math.abs(bx - ax) + Math.abs(by - ay);
    best.d = d;
    best.x = qx;
    best.y = qy;
    best.at = len ? from + Math.floor(((Math.abs(qx - ax) + Math.abs(qy - ay)) * (to - from)) / len) : from;
  };
  const c = divide3CellAt(x, y);
  for (let dy = -COLS; dy <= COLS; dy += COLS)
    for (let dx = -1; dx <= 1; dx++) {
      const m = c + dy + dx;
      const i = m >= 0 && m < N ? idx[m]! : 0;
      if (!i || i > here) continue;
      const p = i === 1 ? s.anchor : s.trail[i - 2]!;
      look(X[p]!, Y[p]!, X[m]!, Y[m]!, (i - 1) * 256, i * 256);
    }
  if (Math.abs(s.px - x) < 2 * CU && Math.abs(s.py - y) < 2 * CU) look(X[s.cell]!, Y[s.cell]!, s.px, s.py, here * 256, divide3Head(s));
  return best;
}
/** The bit of wire a hunter goes for: the nearest. */
function quarry(s: Divide3State, x: number, y: number): [number, number] {
  let bd = (s.px - x) ** 2 + (s.py - y) ** 2;
  let bx = s.px;
  let by = s.py;
  const n = Math.min(s.trail.length, wireIndex(s.trail)[s.cell]!);
  for (let i = 0; i < n; i++) {
    const c = s.trail[i]!;
    const d = (X[c]! - x) ** 2 + (Y[c]! - y) ** 2;
    if (d < bd) {
      bd = d;
      bx = X[c]!;
      by = Y[c]!;
    }
  }
  return [bx, by];
}
/** One tick of one spark, in place. Gives how far along the wire it touched, or -1. */
function stepSpark(s: Divide3State, p: DivideSpark, speed: number, ground: Ground): number {
  const { solid, area } = ground;
  const wired = s.trail.length > 0 && area[s.trail[0]!] === area[divide3CellAt(p.x, p.y)];
  p.awake = 0;
  if (p.k && wired && s.tick - s.wireT > DIVIDE3_HUNT_AFTER) {
    p.awake = 1;
    const [qx, qy] = quarry(s, p.x, p.y);
    if (qx !== p.x || qy !== p.y) {
      const [tx, ty] = unit(qx - p.x, qy - p.y);
      const cross = q14(p.vx * ty - p.vy * tx);
      const sin = s.lv.turn;
      if (p.vx * tx + p.vy * ty > 0 && Math.abs(cross) <= sin) {
        p.vx = tx;
        p.vy = ty;
      } else {
        const cos = isqrt(UNIT * UNIT - sin * sin);
        const w = cross >= 0 ? sin : -sin;
        [p.vx, p.vy] = unit(p.vx * cos - p.vy * w, p.vy * cos + p.vx * w);
      }
    }
  }
  const v = Math.floor((speed * p.f) / 100);
  const nx = p.x + q14(p.vx * v);
  if (solid[divide3CellAt(nx + (p.vx < 0 ? -R : R), p.y)]) p.vx = -p.vx;
  else p.x = nx;
  const ny = p.y + q14(p.vy * v);
  if (solid[divide3CellAt(p.x, ny + (p.vy < 0 ? -R : R))]) p.vy = -p.vy;
  else p.y = ny;
  if (!wired) return -1;
  const near = nearWire(s, p.x, p.y);
  if (near.d >= REACH * REACH) return -1;
  // Off the wire, as off a wall.
  const [ax, ay] = near.d ? unit(p.x - near.x, p.y - near.y) : [-p.vx, -p.vy];
  const dot = q14(p.vx * ax + p.vy * ay);
  let vx = p.vx;
  let vy = p.vy;
  if (dot < 0) {
    vx -= 2 * q14(dot * ax);
    vy -= 2 * q14(dot * ay);
  }
  if (Math.abs(vx) < LEAST) vx = vx < 0 ? -LEAST : LEAST;
  if (Math.abs(vy) < LEAST) vy = vy < 0 ? -LEAST : LEAST;
  [p.vx, p.vy] = unit(vx, vy);
  const ox = near.x + q14(ax * REACH);
  const oy = near.y + q14(ay * REACH);
  if (!solid[divide3CellAt(ox, oy)]) {
    p.x = ox;
    p.y = oy;
  }
  return near.at;
}

/** Where a spark is about to go: its own next `ticks`, bounces and all, a point every `every`. Display only. */
export function divide3Ahead(s: Divide3State, spark: DivideSpark, ticks: number, every: number): { x: number; y: number }[] {
  const ground = groundOf(s);
  const speed = paceOf(s, s.lv.speed);
  const q = { ...spark };
  const out = [{ x: q.x, y: q.y }];
  for (let i = 1; i <= ticks; i++) {
    stepSpark(s, q, speed, ground);
    if (i % every === 0) out.push({ x: q.x, y: q.y });
  }
  return out;
}

/* ================================ You ================================ */

/** Whether you can head that way from a cell's centre: on the board, never into your own wire or straight back along it. */
export function divide3CanGo(s: Pick<Divide3State, "trail" | "anchor" | "dir">, cell: number, dir: number): boolean {
  const m = divide3Next(cell, dir);
  if (m < 0) return false;
  if (!s.trail.length) return true;
  return !wireIndex(s.trail)[m] && !(m === s.anchor && s.trail.length < 3) && dir !== BACK[s.dir];
}
function takeWant(s: Divide3State): void {
  s.dir = s.want;
  s.want = s.want2;
  s.want2 = 0;
  s.wantT = s.tick;
}
/** Standing on a centre: take the turn asked for, else carry on. */
function choose(s: Divide3State): void {
  if (s.want) {
    const ok = divide3CanGo(s, s.cell, s.want);
    // A turn with nowhere to go gives way at once to the one asked for after it, and is forgotten soon enough by itself.
    if (!ok && (s.want2 || s.tick - s.wantT > WANT_TICKS)) {
      s.want = s.want2;
      s.want2 = 0;
      s.wantT = s.tick;
    }
    if (s.want && (ok || divide3CanGo(s, s.cell, s.want))) takeWant(s);
  }
  if (!s.dir) return;
  if (!divide3CanGo(s, s.cell, s.dir)) {
    if (!s.trail.length) s.dir = 0;
    s.to = -1;
    return;
  }
  const m = divide3Next(s.cell, s.dir);
  if (!s.trail.length && !s.owned[m]) {
    if (s.charge) {
      strike(s);
      return;
    }
    s.anchor = s.cell;
    s.wireT = s.tick;
  }
  if (!s.owned[m] && !s.plan.blk[m]) s.trail = [...s.trail, m];
  s.to = m;
  s.prog = 0;
}
/** Lightning: one cut straight across, and you at its far end. */
function strike(s: Divide3State): void {
  const from = s.cell;
  const way = divide3Line(s, from, s.dir);
  if (!way) return;
  s.charge = 0;
  s.bolt = { t: s.tick, from, to: way.end };
  s.cell = way.end;
  s.px = X[way.end]!;
  s.py = Y[way.end]!;
  s.to = -1;
  s.prog = 0;
  s.dir = 0;
  s.want = 0;
  s.want2 = 0;
  s.shield = Math.max(s.shield, DIVIDE3_BOLT_SHIELD);
  s.pops = pushPop(s.pops, s.tick, 11, s.px, s.py, way.cells.length);
  close(s, way.cells, way.end, true);
}
/** A turn asked for just after a centre: taken there after all, the little way gone spent on the new heading. */
function late(s: Divide3State): void {
  if (!s.want || s.to < 0 || s.prog > DIVIDE3_LATE || s.want === s.dir || s.want === BACK[s.dir]) return;
  const first = s.trail.length === 1 && s.trail[0] === s.to;
  const laid = s.trail.length > 0 && s.trail[s.trail.length - 1] === s.to;
  const was = { trail: s.trail, anchor: s.anchor, dir: s.dir };
  if (laid) s.trail = s.trail.slice(0, -1);
  if (first) s.anchor = -1;
  const m = divide3Next(s.cell, s.want);
  // Lightning is never let off by a late turn, and a wire never starts from one: both wait for the next centre.
  if (!divide3CanGo(s, s.cell, s.want) || (!s.trail.length && !s.owned[m])) {
    Object.assign(s, was);
    return;
  }
  takeWant(s);
  if (!s.owned[m] && !s.plan.blk[m]) s.trail = [...s.trail, m];
  s.to = m;
  s.prog = Math.min(s.prog, gap(s.cell, m) - 1);
}
function lose(s: Divide3State, why: number): void {
  s.lives--;
  s.cuts++;
  s.hit = { t: s.tick, why, x: s.px, y: s.py, fire: divide3Front(s) };
  s.pops = pushPop(s.pops, s.tick, 2, s.px, s.py, why);
  if (s.trail.length) {
    s.cut = { t: s.tick, x: s.px >> 8, y: s.py >> 8, trail: s.trail.slice(0, divide3Laid(s)), anchor: s.anchor };
    s.cell = s.anchor;
  }
  s.trail = [];
  s.anchor = -1;
  s.fires = [];
  s.to = -1;
  s.prog = 0;
  s.dir = 0;
  s.want = 0;
  s.want2 = 0;
  s.halt = 0;
  s.px = X[s.cell]!;
  s.py = Y[s.cell]!;
  s.shield = DIVIDE3_HIT_SHIELD;
  if (s.lives <= 0) finish(s, 2);
}

/** One tick on a state nobody else holds (divide3Thaw); `input` as the events' `a`, 0 for none. */
export function divide3Advance(s: Divide3State, input: number): void {
  if (s.ended) return;
  s.tick++;
  if (input) s.acted = 1;
  if (input === TAP) {
    if (!s.trail.length) {
      s.want = 0;
      s.want2 = 0;
      if (s.to >= 0) s.halt = 1;
    }
  } else if (input) {
    s.halt = 0;
    // A second turn waits for the first, so two quick swipes make two turns.
    if (s.want && s.want !== input && s.to >= 0) s.want2 = input;
    else {
      s.want = input;
      s.want2 = 0;
      s.wantT = s.tick;
    }
    late(s);
  }
  if (s.shield > 0) s.shield--;
  if (s.to < 0) choose(s);
  if (s.ended) return;
  let left = s.trail.length ? DIVIDE3_SPEED : DIVIDE3_RUN;
  while (s.to >= 0 && left > 0) {
    const need = gap(s.cell, s.to) - s.prog;
    if (left < need) {
      s.prog += left;
      break;
    }
    left -= need;
    const m = s.to;
    s.cell = m;
    s.to = -1;
    s.prog = 0;
    if (s.trail.length && (s.owned[m] || s.plan.blk[m])) {
      s.px = X[m]!;
      s.py = Y[m]!;
      close(s, s.trail, m, false);
      // A swipe made as you came home counts only along your own land: never a second trip by accident.
      const on = s.want ? divide3Next(m, s.want) : -1;
      s.dir = 0;
      s.want2 = 0;
      if (on < 0 || !s.owned[on] || s.tick - s.wantT >= 8) s.want = 0;
      if (s.ended) return;
      break;
    }
    if (s.halt && !s.trail.length) {
      s.halt = 0;
      s.dir = 0;
      break;
    }
    choose(s);
    if (s.ended) return;
  }
  const to = s.to >= 0 ? s.to : s.cell;
  s.px = X[s.cell]! + Math.sign(X[to]! - X[s.cell]!) * s.prog;
  s.py = Y[s.cell]! + Math.sign(Y[to]! - Y[s.cell]!) * s.prog;

  // Sparks, and the fires they light: one each time a touch is nearer you than any fire so far.
  const ground = groundOf(s);
  const speed = paceOf(s, s.lv.speed);
  s.sparks = s.sparks.map((was) => {
    if (was.out) return was;
    const p = { ...was };
    const at = stepSpark(s, p, speed, ground);
    if (at >= 0 && !s.fires.some((f) => f.at >= at - 256)) {
      s.fires = [...s.fires, { at, hold: s.lv.smoulder }];
      s.pops = pushPop(s.pops, s.tick, 9, p.x, p.y, s.fires.length);
    }
    return p;
  });
  if (s.fires.length) {
    s.fires = s.fires.map((f) => (f.hold > 0 ? { at: f.at, hold: f.hold - 1 } : { at: f.at + s.lv.fire, hold: 0 }));
    const head = divide3Head(s);
    if (s.fires.some((f) => !f.hold && f.at >= head)) lose(s, DIVIDE3_BY_FIRE);
    if (s.ended) return;
  }
  stepPatrol(s);
  if (!s.trail.length && !s.shield && !s.patrol.glide && (s.patrol.x - s.px) ** 2 + (s.patrol.y - s.py) ** 2 < PATROL_REACH * PATROL_REACH) lose(s, DIVIDE3_BY_PATROL);
  if (!s.ended && s.tick >= DIVIDE3_RUN_TICKS) finish(s, 3);
}
/** A copy to advance in place: every array and object in it is replaced, never written to. */
export const divide3Thaw = (s: Divide3State): Divide3State => ({ ...s });

export function divide3Step(state: Divide3State, input: ArcadeInputEvent | null): Divide3State {
  if (state.ended) return state;
  const s = divide3Thaw(state);
  divide3Advance(s, input && input.k === 11 && input.a >= 1 && input.a <= 5 ? input.a : 0);
  return s;
}

/* ================================ Scoring ================================ */

export const DIVIDE3_CUTS_MAX = 110;
export const DIVIDE3_BEACON = 10;
export const DIVIDE3_CAGE = 10;
export const DIVIDE3_CAGES = 3;
export const DIVIDE3_TIME_MAX = 20;
export const DIVIDE3_LIFE = 5;
/** Time is full with the target reached this soon (ticks), to 0 at the buzzer. */
export const DIVIDE3_TIME_FULL = 40 * 60;

export const DIVIDE_STD_SPEC_V3: StdSpec = {
  field: "divideRev",
  rev: DIVIDE_REV_CAGE,
  parts: [
    { key: "core", label: "Cuts", max: DIVIDE3_CUTS_MAX, of: DIVIDE3_UNITS_FULL, item: "unit", how: "a cut counts its size squared, so twice the land pays four times as much; two cuts of a quarter of the board fill it" },
    { key: "cages", label: "Cages", max: DIVIDE3_CAGE * DIVIDE3_CAGES, of: DIVIDE3_CAGES, item: "spark", how: `${DIVIDE3_CAGE} for each spark you cage, the first ${DIVIDE3_CAGES}` },
    { key: "beacons", label: "Gold beacons", max: 3 * DIVIDE3_BEACON, of: 3, item: "beacon", how: `${DIVIDE3_BEACON} for each of the three gold beacons you take` },
    { key: "time", label: "Time", max: DIVIDE3_TIME_MAX, of: 1, item: "run", how: `claim three quarters: full by ${DIVIDE3_TIME_FULL / 60} seconds, to 0 at the buzzer` },
    { key: "lives", label: "Lives left", max: 2 * DIVIDE3_LIFE, of: 2, item: "life", items: "lives", how: `claim three quarters: ${DIVIDE3_LIFE} for each life you never needed` },
  ],
};

export function divide3StdParts(s: Divide3State): StdPart[] {
  const spec = DIVIDE_STD_SPEC_V3;
  const won = s.ended === 1;
  const secs = (t: number) => `${Math.floor(t / 60)}.${Math.floor((t % 60) / 6)} s`;
  const best = s.loops.reduce((n, l) => Math.max(n, l.n), 0);
  return [
    stdPart(spec, "core", stdLine(DIVIDE3_CUTS_MAX, s.units, DIVIDE3_UNITS_FULL), s.loops.length ? `best ${Math.floor((best * 100) / s.field)} %` : "no cuts"),
    stdPart(spec, "cages", stdEach(Math.min(s.cages, DIVIDE3_CAGES), DIVIDE3_CAGE, DIVIDE3_CAGE * DIVIDE3_CAGES), `${s.cages} caged`),
    stdPart(spec, "beacons", stdEach(s.beacons, DIVIDE3_BEACON, 3 * DIVIDE3_BEACON), `${s.beacons} of 3`),
    stdPart(spec, "time", won ? stdSpeedInt(DIVIDE3_TIME_MAX, s.endTick, DIVIDE3_TIME_FULL, DIVIDE3_RUN_TICKS) : 0, won ? secs(s.endTick) : "target not reached"),
    stdPart(spec, "lives", won ? stdEach(s.lives - 1, DIVIDE3_LIFE, 2 * DIVIDE3_LIFE) : 0, won ? `${s.lives - 1} to spare` : "target not reached"),
  ];
}
export const divide3Score = (s: Divide3State): number => stdScore(divide3StdParts(s), Boolean(s.acted));

/* ============================== Checkpoints and game ============================== */

export function divide3Checksum(s: Divide3State): number {
  const q = s.patrol;
  return hashInts([
    s.tick, s.px, s.py, s.cell, s.to, s.prog, s.dir, s.want, s.want2, s.wantT, s.halt, s.lives, s.land, s.units, s.cages, s.saves, s.charge, s.shield, s.bmask, s.targetTick, s.ended, s.acted, s.anchor, s.claimHash,
    q.o, q.d, q.sense, q.p, q.glide, ...s.sparks.flatMap((p) => [p.x, p.y, p.vx, p.vy, p.out]), ...s.fires.flatMap((f) => [f.at, f.hold]), ...s.trail,
  ]);
}

const RANGES = [inputRange(11, [1, 5])] as const;
const games = new Map<Level, ArcadeGame<Divide3State, ArcadeInputEvent | null>>();
export function divide3GameFor(level: Level): ArcadeGame<Divide3State, ArcadeInputEvent | null> {
  let g = games.get(level);
  if (!g) {
    g = { key: "divide", runTicks: DIVIDE3_RUN_TICKS, init: (seed) => divide3Init(seed, level), step: divide3Step, isOver: (s) => s.ended !== 0, score: divide3Score, draw: () => {}, inputRanges: RANGES };
    games.set(level, g);
  }
  return g;
}
