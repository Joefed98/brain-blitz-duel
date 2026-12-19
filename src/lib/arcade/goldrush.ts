/**
 * Gold Rush (Retro, Dec 2026; docs/arcade-standard/goldrush.md): dig for gems in a pixel cave, dodge falling rocks and
 * beetles, then choose: escape with the haul, or go deeper. Born on the arcade scoring standard (`goldrushRev` 1), built
 * to the round-3 gallery Joe signed on 18 Dec 2026 (#752, docs/mockups/new-games-dec-2026/games/goldrush.md).
 *
 * The cave is a grid of whole cells (GR_COLS across, the level's rows down). The digger stands in one cell; a move into
 * dirt digs it (GR_DIG_TICKS), into an open cell walks (GR_WALK_TICKS). A gem moved into goes in the pack. A rock with
 * nothing under it wobbles for GR_WOBBLE_TICKS (the one-beat warning the art shows), then falls a cell every
 * GR_FALL_TICKS until something holds it; a rock falling into the digger's cell crushes him and ends the run. Beetles
 * walk fixed routes (back and forth, or on Expert one fixed loop) a cell every few ticks; touching one costs a life
 * (GR_LIVES, then GR_HURT_TICKS of grace). The lamp burns down on each depth; at 0 the run ends in the dark.
 *
 * Each depth's bottom row holds the exit chamber: a ladder (escape: the pack banks and the run ends) and, above the
 * last depth, a hatch (the next depth, a new cave and a fresh but shorter lamp; the pack stays at risk). Both stay
 * locked until this depth's quota of gems is in the pack. A crush, the last life or the lamp running out loses the pack.
 *
 * The tools (round 3): Prop ×GR_PROPS and TNT ×GR_TNT a depth. Armed, a prop goes in under a rock as the digger steps
 * off the cell beneath it (the rock stays up); armed TNT goes off in the cell the next move points at instead of
 * moving, clearing its 3 × 3 of dirt, rocks and props (gems are freed, never destroyed); rocks above the hole then
 * wobble and fall on the usual beat. Tools are never needed for 200 (the deal's witness never uses one).
 *
 * Rooms are identical for every player: every depth's cave (dirt, rocks, gems, the beetles' routes, the chamber) is
 * dealt from the seed and the level alone (`goldrushCave`); nothing aims at the player.
 *
 * Input (kind 10, ARCADE_INPUT_BUTTON, `a`): 1 up, 2 right, 3 down, 4 left (press: the digger keeps moving that way
 * while it is held, and moves at least once), 0 release, 5 arm / disarm the prop, 6 arm / disarm the TNT, 7 take the
 * exit, 8 take the hatch (7 and 8 only in the open chamber). One event a tick.
 *
 * Scoring (goldrushRev 1, 200 in all): Gems out 120, a straight line over the gem value carried out of the cave (a gem
 * is worth 4 at depth 1, 6 at depth 2, 9 at depth 3), full at every gem of all three depths; Escape 40, only on an
 * escape, full with the level's par lamp left, 0 with none; Lives 25 on an escape (12 a life lost); Depth 15, 5 a depth
 * reached (kept on a loss). Any run that played scores at least 1; no input scores 0.
 *
 * Integer maths only: cells and ticks, the engine's PRNG for the deal; no floats, no wall clock. `step` is pure.
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_BUTTON, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

/** goldrushRev 1: the stamp every dealt round carries. */
export const GOLDRUSH_REV = 1;

/* ================================ World ================================ */

/** The run's longest clock (90 s); each depth's lamp ends it sooner. */
export const GR_RUN_TICKS = 90 * 60;
export const GR_DEPTHS = 3;
export const GR_LIVES = 3;
/** Ticks a move takes: digging dirt or a gem, walking an open cell. */
export const GR_DIG_TICKS = 9;
export const GR_WALK_TICKS = 7;
/** Setting off TNT takes this long (the digger stands still). */
export const GR_BLAST_TICKS = 14;
/** A loosened rock wobbles this long before it drops (0.55 s), then falls a cell every GR_FALL_TICKS. */
export const GR_WOBBLE_TICKS = 33;
export const GR_FALL_TICKS = 6;
/** After a beetle's touch: this long before another can hurt. */
export const GR_HURT_TICKS = 90;
export const GR_PROPS = 2;
export const GR_TNT = 1;
/** Gem value a depth (×1.5 deeper). */
export const GR_GEM_VALUE: readonly number[] = [4, 6, 9];

/** Cells. */
export const GR_EMPTY = 0;
export const GR_DIRT = 1;
export const GR_ROCK = 2;
export const GR_GEM = 3;
export const GR_PROP = 4;
export const GR_LADDER = 5;
export const GR_HATCH = 6;
/** Solid rock the chamber is cut into (never dug). */
export const GR_BED = 7;

/** Input `a` values (kind 10). */
export const GR_INPUT = ARCADE_INPUT_BUTTON;
export const GR_RELEASE = 0;
export const GR_UP = 1;
export const GR_RIGHT = 2;
export const GR_DOWN = 3;
export const GR_LEFT = 4;
export const GR_ARM_PROP = 5;
export const GR_ARM_TNT = 6;
export const GR_TAKE_EXIT = 7;
export const GR_TAKE_HATCH = 8;
export const GR_DX: readonly number[] = [0, 0, 1, 0, -1];
export const GR_DY: readonly number[] = [0, -1, 0, 1, 0];

/* ================================ Levels ================================ */

/** A level's caves and lamp, as plain data (Joe tunes these himself). */
export interface GoldrushLevel {
  cols: number;
  rows: number;
  gems: number;
  rocks: number;
  /** Patrolling beetles, and of them how many walk a fixed loop (Expert). */
  beetles: number;
  loops: number;
  /** Ticks a beetle takes to move a cell. */
  beetleTicks: number;
  /** Each depth's lamp, ticks. */
  lamp: readonly [number, number, number];
  /** The escape part is full with this much lamp left (ticks). */
  parLamp: number;
}

export const GOLDRUSH_LEVELS: Readonly<Record<Level, GoldrushLevel>> = {
  easy: { cols: 10, rows: 14, gems: 6, rocks: 8, beetles: 0, loops: 0, beetleTicks: 24, lamp: [1320, 1260, 1200], parLamp: 300 },
  normal: { cols: 12, rows: 18, gems: 8, rocks: 14, beetles: 2, loops: 0, beetleTicks: 20, lamp: [1500, 1440, 1380], parLamp: 360 },
  hard: { cols: 12, rows: 22, gems: 10, rocks: 22, beetles: 3, loops: 0, beetleTicks: 17, lamp: [1620, 1560, 1500], parLamp: 360 },
  expert: { cols: 12, rows: 26, gems: 12, rocks: 30, beetles: 4, loops: 1, beetleTicks: 15, lamp: [1800, 1680, 1560], parLamp: 360 },
};

/** The level a run was dealt at (absent on a deal = Normal). */
export function goldrushLevelOf(level?: Level | null): Level {
  return level && level !== "normal" && level in GOLDRUSH_LEVELS ? level : "normal";
}

/** The quota that opens the chamber: all of a depth's gems but one. */
export function goldrushQuota(lv: GoldrushLevel): number {
  return lv.gems - 1;
}

/* ================================ The deal ================================ */

export interface GoldrushBeetle {
  /** The route's cells as y * cols + x, in walking order. */
  route: readonly number[];
  /** 1: walks the route round and round; 0: back and forth. */
  loop: number;
}

/** One depth's cave as dealt (never changed: the run's grid starts as a copy). */
export interface GoldrushCave {
  cols: number;
  rows: number;
  grid: readonly number[];
  /** The digger's start cell, the ladder's and the hatch's (-1: none, the last depth). */
  start: number;
  ladder: number;
  hatch: number;
  beetles: readonly GoldrushBeetle[];
  /** The witness's route (cells in order, start to chamber door): the deal's proof walks it (never shown in play). */
  path: readonly number[];
}

function pick(rng: number, n: number): { rng: number; v: number } {
  const r = rngBelow(rng, n);
  return { rng: r.state, v: r.value };
}

/**
 * Depth `depth` (0, 1, 2) of a seed's run. The cave is cut round a winding route from the shaft to the chamber that
 * holds every gem: rocks are only ever placed over dirt that route never digs, and beetle tunnels are dug across it,
 * so the route is a proof that every gem can be had without a tool (the deal's oracle walks it through the real sim).
 */
export function goldrushCave(seed: number, levelName: Level, depth: number): GoldrushCave {
  const lv = GOLDRUSH_LEVELS[goldrushLevelOf(levelName)];
  const W = lv.cols;
  const H = lv.rows;
  let rng = (seed ^ Math.imul(depth + 1, 0x9e3779b1) ^ 0x60d0) | 0;
  const grid: number[] = new Array(W * H).fill(GR_DIRT);
  const at = (x: number, y: number) => y * W + x;

  // The start: the shaft's foot in the top row, with a small cut either side.
  let r = pick(rng, W - 4);
  rng = r.rng;
  const sx = 2 + r.v;
  const start = at(sx, 0);
  grid[start] = GR_EMPTY;
  grid[at(sx - 1, 0)] = GR_EMPTY;
  grid[at(sx + 1, 0)] = GR_EMPTY;

  // The chamber along the bottom row: ladder, three open cells, hatch; solid rock round it.
  r = pick(rng, W - 6);
  rng = r.rng;
  const lx = 1 + r.v;
  const last = depth === GR_DEPTHS - 1;
  for (let x = 0; x < W; x++) grid[at(x, H - 1)] = GR_BED;
  const ladder = at(lx, H - 1);
  const hatch = last ? -1 : at(lx + 4, H - 1);
  grid[ladder] = GR_LADDER;
  for (let x = lx + 1; x <= lx + 3; x++) grid[at(x, H - 1)] = GR_EMPTY;
  grid[at(lx + 4, H - 1)] = last ? GR_BED : GR_HATCH;
  const door = at(lx + 2, H - 2);

  // The route: from the start, across to a random column, down one to three rows, again, until the row over the
  // chamber, then across to the door's column and down into the chamber.
  const path: number[] = [start];
  let x = sx;
  let y = 0;
  const walkTo = (tx: number) => {
    while (x !== tx) {
      x += tx > x ? 1 : -1;
      path.push(at(x, y));
    }
  };
  const down = () => {
    y += 1;
    path.push(at(x, y));
  };
  down();
  while (y < H - 3) {
    r = pick(rng, W);
    rng = r.rng;
    walkTo(r.v);
    r = pick(rng, 3);
    rng = r.rng;
    for (let k = 0; k <= r.v && y < H - 3; k++) down();
  }
  walkTo(lx + 2);
  down(); // the door (row H - 2)
  // (the chamber's own cells are open already)

  const onPath = new Set(path);

  // Gems: on the route, never the first three cells or the door.
  const slots = path.slice(3, -1);
  const gemCells: number[] = [];
  for (let i = 0; i < lv.gems && slots.length; i++) {
    r = pick(rng, slots.length);
    rng = r.rng;
    gemCells.push(slots[r.v]!);
    slots.splice(r.v, 1);
  }
  for (const c of gemCells) grid[c] = GR_GEM;

  // Beetle tunnels: horizontal runs of 4–6 open cells in rows 3 … H - 4, kept apart; a loop is a 4 × 3 ring.
  const beetles: GoldrushBeetle[] = [];
  const reserved = new Set<number>();
  const free = (c: number) => !reserved.has(c) && c !== start && Math.floor(c / W) > 1;
  for (let b = 0; b < lv.beetles; b++) {
    const isLoop = b < lv.loops;
    for (let tries = 0; tries < 60; tries++) {
      if (isLoop) {
        r = pick(rng, W - 4);
        rng = r.rng;
        const bx = r.v + 1;
        r = pick(rng, Math.max(1, H - 9));
        rng = r.rng;
        const by = 4 + r.v;
        const ring: number[] = [];
        for (let i = 0; i < 4; i++) ring.push(at(bx + i, by));
        ring.push(at(bx + 3, by + 1));
        for (let i = 3; i >= 0; i--) ring.push(at(bx + i, by + 2));
        ring.push(at(bx, by + 1));
        const halo: number[] = [];
        for (let yy = by - 1; yy <= by + 3; yy++) for (let xx = bx - 1; xx <= bx + 4; xx++) if (xx >= 0 && xx < W && yy >= 0 && yy < H - 1) halo.push(at(xx, yy));
        // The route may cross a ring at most twice (in and out of one column), never run along it.
        if (!halo.every(free) || ring.some((c) => grid[c] === GR_GEM) || ring.filter((c) => onPath.has(c)).length > 2) continue;
        for (const c of halo) reserved.add(c);
        for (const c of ring) grid[c] = GR_EMPTY;
        // The ring's middle stays dirt (two cells), so the loop is a real ring.
        beetles.push({ route: ring, loop: 1 });
        break;
      }
      r = pick(rng, 3);
      rng = r.rng;
      const len = 4 + r.v;
      r = pick(rng, W - len + 1);
      rng = r.rng;
      const bx = r.v;
      r = pick(rng, Math.max(1, H - 7));
      rng = r.rng;
      const by = 3 + r.v;
      const run: number[] = [];
      for (let i = 0; i < len; i++) run.push(at(bx + i, by));
      const halo: number[] = [];
      for (let yy = by - 1; yy <= by + 1; yy++) for (let xx = bx - 1; xx <= bx + len; xx++) if (xx >= 0 && xx < W && yy >= 0 && yy < H - 1) halo.push(at(xx, yy));
      // The route crosses a tunnel in one cell at most (straight down through it), never along it.
      if (!halo.every(free) || run.some((c) => grid[c] === GR_GEM) || run.filter((c) => onPath.has(c)).length > 1) continue;
      for (const c of halo) reserved.add(c);
      for (const c of run) grid[c] = GR_EMPTY;
      beetles.push({ route: run, loop: 0 });
      break;
    }
  }

  // Rocks: over dirt the route never digs, with dirt under them too (so they rest), clear of the start's row.
  const canRock = (c: number) => {
    const cy = Math.floor(c / W);
    if (cy < 1 || cy >= H - 2) return false;
    if (grid[c] !== GR_DIRT || onPath.has(c)) return false;
    const below = c + W;
    return grid[below] === GR_DIRT && !onPath.has(below);
  };
  let placed = 0;
  for (let tries = 0; placed < lv.rocks && tries < 400; tries++) {
    r = pick(rng, W * (H - 1));
    rng = r.rng;
    if (!canRock(r.v)) continue;
    grid[r.v] = GR_ROCK;
    placed += 1;
  }

  // The route ends in the chamber, under the door.
  if (path[path.length - 1] !== door) throw new Error("goldrushCave: the route missed the door");
  return { cols: W, rows: H, grid, start, ladder, hatch, beetles, path: [...path, at(lx + 2, H - 1)] };
}

/* ================================ State ================================ */

export interface GoldrushRock {
  c: number;
  /** 0 resting, 1 wobbling (t ticks left), 2 falling (t ticks to the next cell). */
  st: number;
  t: number;
}

export interface GoldrushBug {
  /** Index on the route, and the way it walks (1 / -1). */
  i: number;
  dir: number;
  /** Ticks to its next step. */
  t: number;
  /** 0 once a rock or a blast has killed it. */
  alive: number;
}

/** A display event the art and sounds read (never read back by the sim). */
export interface GoldrushPop {
  t: number;
  /** 1 gem, 2 dig, 3 rock landed, 4 prop in, 5 blast, 6 hurt, 7 crush, 8 deeper, 9 escape, 10 dark, 11 wobble start. */
  k: number;
  c: number;
}

export interface GoldrushState {
  rev: number;
  tick: number;
  seed: number;
  level: Level;
  lv: GoldrushLevel;
  depth: number;
  cave: GoldrushCave;
  grid: number[];
  rocks: GoldrushRock[];
  bugs: GoldrushBug[];
  /** The digger's cell, the cell he came from and the tick his move ends. */
  at: number;
  from: number;
  busy: number;
  moveTicks: number;
  /** Facing: 2 right, 4 left (the lamp's cone). */
  face: number;
  /** The direction held (0 none) and one move asked for that has not happened yet. */
  want: number;
  queued: number;
  lives: number;
  hurt: number;
  lamp: number;
  props: number;
  tnt: number;
  /** 0 nothing armed, 5 the prop, 6 the TNT. */
  armed: number;
  /** Gems in the pack (all depths), their value, and this depth's count. */
  pack: number;
  packValue: number;
  depthGems: number;
  /** Deepest depth reached (1 … 3). */
  reached: number;
  /** Props that went in, blasts set off, beetle touches. */
  propsUsed: number;
  blasts: number;
  touches: number;
  /** 0 playing, 1 escaped, 2 lost. `why`: 1 crushed, 2 out of lives, 3 the lamp went out, 4 the clock. */
  ended: number;
  why: number;
  endTick: number;
  /** The escape's lamp left (ticks) and the pack that banked. */
  lampLeft: number;
  banked: number;
  bankedValue: number;
  acted: number;
  /** The last few display events. */
  pops: GoldrushPop[];
  /** Every cell dug or walked this depth, as a bit per cell (the reveal's route; display only, folded in the checksum). */
  trail: number[];
}

function bugsFor(cave: GoldrushCave): GoldrushBug[] {
  return cave.beetles.map((b, i) => ({ i: b.loop ? 0 : (i * 2) % b.route.length, dir: 1, t: 0, alive: 1 }));
}

function rocksFor(grid: readonly number[]): GoldrushRock[] {
  const out: GoldrushRock[] = [];
  for (let c = 0; c < grid.length; c++) if (grid[c] === GR_ROCK) out.push({ c, st: 0, t: 0 });
  return out;
}

function trailFor(cells: number): number[] {
  return new Array(Math.ceil(cells / 30)).fill(0);
}

function markTrail(trail: number[], c: number): number[] {
  const w = Math.floor(c / 30);
  const bit = 1 << c % 30;
  if (trail[w]! & bit) return trail;
  const out = trail.slice();
  out[w] = out[w]! | bit;
  return out;
}

export function goldrushTrailHas(trail: readonly number[], c: number): boolean {
  return ((trail[Math.floor(c / 30)] ?? 0) & (1 << c % 30)) !== 0;
}

/** A depth's cave as the run first meets it. */
function enterDepth(state: Omit<GoldrushState, "cave" | "grid" | "rocks" | "bugs" | "at" | "from" | "lamp" | "props" | "tnt" | "depthGems" | "trail">, depth: number): GoldrushState {
  const cave = goldrushCave(state.seed, state.level, depth);
  return {
    ...state,
    depth,
    cave,
    grid: cave.grid.slice(),
    rocks: rocksFor(cave.grid),
    bugs: bugsFor(cave),
    at: cave.start,
    from: cave.start,
    busy: 0,
    moveTicks: 0,
    lamp: state.lv.lamp[depth]!,
    props: GR_PROPS,
    tnt: GR_TNT,
    armed: 0,
    depthGems: 0,
    reached: Math.max(state.reached, depth + 1),
    trail: markTrail(trailFor(cave.cols * cave.rows), cave.start),
  };
}

export function goldrushInit(seed: number, levelName?: Level | null): GoldrushState {
  const level = goldrushLevelOf(levelName);
  const lv = GOLDRUSH_LEVELS[level];
  const base = {
    rev: GOLDRUSH_REV,
    tick: 0,
    seed,
    level,
    lv,
    depth: 0,
    busy: 0,
    moveTicks: 0,
    face: 2,
    want: 0,
    queued: 0,
    lives: GR_LIVES,
    hurt: 0,
    armed: 0,
    pack: 0,
    packValue: 0,
    reached: 0,
    propsUsed: 0,
    blasts: 0,
    touches: 0,
    ended: 0,
    why: 0,
    endTick: 0,
    lampLeft: 0,
    banked: 0,
    bankedValue: 0,
    acted: 0,
    pops: [] as GoldrushPop[],
  };
  return enterDepth(base, 0);
}

/* ================================ Rules ================================ */

/** The beetle's cell now. */
export function goldrushBugCell(cave: GoldrushCave, bug: GoldrushBug, index: number): number {
  const route = cave.beetles[index]!.route;
  return route[bug.i]!;
}

/** The chamber is open (the quota is in the pack). */
export function goldrushOpen(state: Pick<GoldrushState, "depthGems" | "lv">): boolean {
  return state.depthGems >= goldrushQuota(state.lv);
}

/** The digger stands in the chamber row (the bottom one). */
export function goldrushInChamber(state: Pick<GoldrushState, "at" | "cave">): boolean {
  return Math.floor(state.at / state.cave.cols) === state.cave.rows - 1;
}

function pushPop(pops: GoldrushPop[], p: GoldrushPop): GoldrushPop[] {
  const out = pops.length >= 12 ? pops.slice(pops.length - 11) : pops.slice();
  out.push(p);
  return out;
}

/** A cell that holds a rock up (or stops a fall). */
function holds(cell: number): boolean {
  return cell !== GR_EMPTY;
}

/** The digger can step into this cell (an open chamber's ladder and hatch count). */
function enterable(cell: number, open: boolean): boolean {
  if (cell === GR_EMPTY || cell === GR_DIRT || cell === GR_GEM || cell === GR_PROP) return true;
  if ((cell === GR_LADDER || cell === GR_HATCH) && open) return true;
  return false;
}

function finish(state: GoldrushState, ended: number, why: number): GoldrushState {
  if (ended === 1) {
    return { ...state, ended, why, endTick: state.tick, lampLeft: state.lamp, banked: state.pack, bankedValue: state.packValue, pops: pushPop(state.pops, { t: state.tick, k: 9, c: state.at }) };
  }
  const k = why === 1 ? 7 : why === 3 ? 10 : 6;
  return { ...state, ended, why, endTick: state.tick, pops: pushPop(state.pops, { t: state.tick, k, c: state.at }) };
}

export function goldrushStep(prev: GoldrushState, input: ArcadeInputEvent | null): GoldrushState {
  if (prev.ended) return prev;
  let s: GoldrushState = { ...prev, tick: prev.tick + 1 };
  const W = s.cave.cols;

  // Input.
  if (input && input.k === GR_INPUT) {
    const a = input.a;
    s.acted = 1;
    if (a >= GR_UP && a <= GR_LEFT) {
      s.want = a;
      s.queued = a;
    } else if (a === GR_RELEASE) {
      s.want = 0;
    } else if (a === GR_ARM_PROP) {
      s.armed = s.armed === GR_ARM_PROP ? 0 : s.props > 0 ? GR_ARM_PROP : s.armed;
    } else if (a === GR_ARM_TNT) {
      s.armed = s.armed === GR_ARM_TNT ? 0 : s.tnt > 0 ? GR_ARM_TNT : s.armed;
    } else if ((a === GR_TAKE_EXIT || a === GR_TAKE_HATCH) && s.busy <= s.tick && goldrushOpen(s) && goldrushInChamber(s)) {
      if (a === GR_TAKE_EXIT) return finish(s, 1, 0);
      if (s.cave.hatch >= 0) return descend(s);
    }
  }

  // The digger's move.
  if (s.busy <= s.tick) {
    const dir = s.queued || s.want;
    if (dir) {
      s.queued = 0;
      const x = s.at % W;
      const y = Math.floor(s.at / W);
      const nx = x + GR_DX[dir]!;
      const ny = y + GR_DY[dir]!;
      if (dir === GR_LEFT || dir === GR_RIGHT) s.face = dir;
      if (nx >= 0 && nx < W && ny >= 0 && ny < s.cave.rows) {
        const target = ny * W + nx;
        if (s.armed === GR_ARM_TNT) {
          s = blast(s, target);
        } else {
          const cell = s.grid[target]!;
          if (enterable(cell, goldrushOpen(s)) && !s.rocks.some((r) => r.c === target)) {
            if (cell === GR_LADDER) return finish(s, 1, 0);
            if (cell === GR_HATCH) return descend(s);
            const grid = s.grid.slice();
            const left = s.at;
            // The prop goes in as he steps off a cell with a rock over it.
            if (s.armed === GR_ARM_PROP && left >= W && grid[left - W] === GR_ROCK && grid[left] === GR_EMPTY) {
              grid[left] = GR_PROP;
              s.props -= 1;
              s.armed = 0;
              s.propsUsed += 1;
              s.pops = pushPop(s.pops, { t: s.tick, k: 4, c: left });
            }
            if (cell === GR_GEM) {
              s.pack += 1;
              s.packValue += GR_GEM_VALUE[s.depth]!;
              s.depthGems += 1;
              s.pops = pushPop(s.pops, { t: s.tick, k: 1, c: target });
            } else if (cell === GR_DIRT) {
              s.pops = pushPop(s.pops, { t: s.tick, k: 2, c: target });
            }
            const ticks = cell === GR_EMPTY || cell === GR_PROP ? GR_WALK_TICKS : GR_DIG_TICKS;
            if (cell !== GR_PROP) grid[target] = GR_EMPTY;
            s.grid = grid;
            s.from = left;
            s.at = target;
            s.busy = s.tick + ticks;
            s.moveTicks = ticks;
            s.trail = markTrail(s.trail, target);
          }
        }
      }
    }
  }

  // Rocks, lowest first: a rock with nothing under it wobbles, then falls a cell at a time.
  s = rocksTick(s);
  if (s.ended) return s;

  // Beetles.
  s = bugsTick(s);
  if (s.ended) return s;

  // The lamp and the clock.
  s.lamp -= 1;
  if (s.lamp <= 0) return finish({ ...s, lamp: 0 }, 2, 3);
  if (s.tick >= GR_RUN_TICKS) return finish(s, 2, 4);
  return s;
}

function descend(s: GoldrushState): GoldrushState {
  const next = enterDepth({ ...s, want: 0, queued: 0 }, s.depth + 1);
  return { ...next, busy: s.tick + GR_WALK_TICKS, pops: pushPop(s.pops, { t: s.tick, k: 8, c: s.at }) };
}

function blast(s: GoldrushState, centre: number): GoldrushState {
  const W = s.cave.cols;
  const H = s.cave.rows;
  const cx = centre % W;
  const cy = Math.floor(centre / W);
  const grid = s.grid.slice();
  const gone = new Set<number>();
  for (let y = cy - 1; y <= cy + 1; y++) {
    for (let x = cx - 1; x <= cx + 1; x++) {
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      const c = y * W + x;
      const cell = grid[c]!;
      if (cell === GR_DIRT || cell === GR_ROCK || cell === GR_PROP) {
        grid[c] = GR_EMPTY;
        gone.add(c);
      }
    }
  }
  const bugs = s.bugs.map((b, i) => {
    const c = s.cave.beetles[i]!.route[b.i]!;
    const bx = c % W;
    const by = Math.floor(c / W);
    return b.alive && Math.abs(bx - cx) <= 1 && Math.abs(by - cy) <= 1 ? { ...b, alive: 0 } : b;
  });
  return {
    ...s,
    grid,
    rocks: s.rocks.filter((r) => !gone.has(r.c)),
    bugs,
    tnt: s.tnt - 1,
    armed: 0,
    blasts: s.blasts + 1,
    busy: s.tick + GR_BLAST_TICKS,
    moveTicks: GR_BLAST_TICKS,
    from: s.at,
    pops: pushPop(s.pops, { t: s.tick, k: 5, c: centre }),
  };
}

function rocksTick(s: GoldrushState): GoldrushState {
  if (!s.rocks.length) return s;
  const W = s.cave.cols;
  const H = s.cave.rows;
  const order = s.rocks.map((r, i) => i).sort((a, b) => s.rocks[b]!.c - s.rocks[a]!.c);
  let grid = s.grid;
  let copied = false;
  const rocks = s.rocks.map((r) => ({ ...r }));
  let pops = s.pops;
  const bugs = s.bugs.slice();
  let bugsChanged = false;
  for (const i of order) {
    const r = rocks[i]!;
    const below = r.c + W;
    const floor = Math.floor(r.c / W) >= H - 1;
    const held = floor || holds(grid[below]!) || s.at === below;
    if (r.st === 0) {
      if (!held) {
        r.st = 1;
        r.t = GR_WOBBLE_TICKS;
        pops = pushPop(pops, { t: s.tick, k: 11, c: r.c });
      }
      continue;
    }
    if (r.st === 1) {
      if (held) {
        r.st = 0;
        r.t = 0;
        continue;
      }
      r.t -= 1;
      if (r.t <= 0) {
        r.st = 2;
        r.t = GR_FALL_TICKS;
      }
      continue;
    }
    // Falling.
    r.t -= 1;
    if (r.t > 0) continue;
    if (held && s.at !== below) {
      r.st = 0;
      r.t = 0;
      pops = pushPop(pops, { t: s.tick, k: 3, c: r.c });
      continue;
    }
    if (s.at === below) {
      // Crushed.
      if (!copied) {
        grid = grid.slice();
        copied = true;
      }
      grid[r.c] = GR_EMPTY;
      grid[below] = GR_ROCK;
      r.c = below;
      return finish({ ...s, grid, rocks, pops }, 2, 1);
    }
    if (!copied) {
      grid = grid.slice();
      copied = true;
    }
    grid[r.c] = GR_EMPTY;
    grid[below] = GR_ROCK;
    r.c = below;
    r.t = GR_FALL_TICKS;
    // A beetle under it is squashed.
    for (let b = 0; b < bugs.length; b++) {
      if (bugs[b]!.alive && s.cave.beetles[b]!.route[bugs[b]!.i] === below) {
        bugs[b] = { ...bugs[b]!, alive: 0 };
        bugsChanged = true;
      }
    }
    const nb = below + W;
    const nowHeld = Math.floor(below / W) >= H - 1 || holds(grid[nb]!);
    if (nowHeld && s.at !== nb) {
      r.st = 0;
      r.t = 0;
      pops = pushPop(pops, { t: s.tick, k: 3, c: below });
    }
  }
  return { ...s, grid, rocks, pops, bugs: bugsChanged ? bugs : s.bugs };
}

function bugsTick(s: GoldrushState): GoldrushState {
  if (!s.bugs.length) return s;
  let touched = false;
  const bugs = s.bugs.map((b, idx) => {
    if (!b.alive) return b;
    const route = s.cave.beetles[idx]!.route;
    const loop = s.cave.beetles[idx]!.loop === 1;
    const prevCell = route[b.i]!;
    let { i, dir, t } = b;
    t -= 1;
    if (t <= 0) {
      t = s.lv.beetleTicks;
      const tryStep = (d: number): number => {
        let j = i + d;
        if (loop) j = (j + route.length) % route.length;
        if (j < 0 || j >= route.length) return -1;
        const cell = s.grid[route[j]!]!;
        return cell === GR_EMPTY || cell === GR_PROP ? j : -1;
      };
      let j = tryStep(dir);
      if (j < 0 && !loop) {
        dir = -dir;
        j = tryStep(dir);
      }
      if (j >= 0) i = j;
    }
    const cell = route[i]!;
    if (cell === s.at || (cell === s.from && prevCell === s.at && s.busy > s.tick)) touched = true;
    return { i, dir, t, alive: 1 };
  });
  let out: GoldrushState = { ...s, bugs };
  if (touched && s.hurt <= s.tick) {
    const lives = s.lives - 1;
    out = { ...out, lives, touches: s.touches + 1, hurt: s.tick + GR_HURT_TICKS, pops: pushPop(s.pops, { t: s.tick, k: 6, c: s.at }) };
    if (lives <= 0) return finish(out, 2, 2);
  }
  return out;
}

/** Ticks to the run's end as the art reads it (the lamp, in whole seconds rounded up). */
export function goldrushLampSeconds(state: Pick<GoldrushState, "lamp">): number {
  return Math.ceil(state.lamp / 60);
}

/* ================================ Scoring ================================ */

export const GR_CORE_MAX = 120;
export const GR_ESCAPE_MAX = 40;
export const GR_LIVES_MAX = 25;
export const GR_DEPTH_MAX = 15;

/** The value of every gem of all three depths (the core's full mark). */
export function goldrushFullValue(lv: GoldrushLevel): number {
  return lv.gems * (GR_GEM_VALUE[0]! + GR_GEM_VALUE[1]! + GR_GEM_VALUE[2]!);
}

export const GOLDRUSH_STD_SPEC: StdSpec = {
  field: "goldrushRev",
  rev: GOLDRUSH_REV,
  parts: [
    { key: "core", label: "Gems out", max: GR_CORE_MAX, of: GOLDRUSH_LEVELS.normal.gems * GR_DEPTHS, item: "gem", how: `the gems you carry out of the cave, all ${GR_CORE_MAX} for every gem of all three depths (deeper gems are worth more: 4, 6, 9)` },
    { key: "escape", label: "Escape", max: GR_ESCAPE_MAX, of: 1, item: "escape", how: "climb out by the ladder: all of it with the level's par lamp left, none with the lamp out" },
    { key: "lives", label: "Lives", max: GR_LIVES_MAX, of: 2, item: "life", how: `on an escape, ${GR_LIVES_MAX} with all three lives, 12 with two` },
    { key: "depth", label: "Depth", max: GR_DEPTH_MAX, of: GR_DEPTHS, item: "depth", how: `5 for each depth you reach, ${GR_DEPTH_MAX} at the third` },
  ],
};

export function goldrushStdParts(state: GoldrushState): StdPart[] | null {
  if (!state || state.rev !== GOLDRUSH_REV) return null;
  const escaped = state.ended === 1;
  const full = goldrushFullValue(state.lv);
  const value = escaped ? state.bankedValue : 0;
  return [
    stdPart(GOLDRUSH_STD_SPEC, "core", stdLine(GR_CORE_MAX, value, full), escaped ? `${state.banked} gems out (${value} of ${full})` : state.ended ? `pack of ${state.pack} lost` : `${state.pack} in the pack`),
    stdPart(GOLDRUSH_STD_SPEC, "escape", escaped ? stdSpeedInt(GR_ESCAPE_MAX, state.lampLeft, state.lv.parLamp, 0) : 0, escaped ? `${goldrushLampSeconds({ lamp: state.lampLeft })} s of lamp left` : "no escape"),
    stdPart(GOLDRUSH_STD_SPEC, "lives", escaped ? stdLine(GR_LIVES_MAX, state.lives - 1, GR_LIVES - 1) : 0, escaped ? `${state.lives} of ${GR_LIVES} kept` : "no escape"),
    stdPart(GOLDRUSH_STD_SPEC, "depth", stdLine(GR_DEPTH_MAX, state.reached, GR_DEPTHS), `depth ${state.reached} of ${GR_DEPTHS}`),
  ];
}

export function goldrushScore(state: GoldrushState): number {
  return stdScore(goldrushStdParts(state) ?? [], Boolean(state.acted));
}

/** The parts' sum before the at-least-1 rule (the live HUD). */
export function goldrushPartsSum(state: GoldrushState): number {
  return stdSum(goldrushStdParts(state) ?? []);
}

/* ============================== Checkpoints ============================== */

export const GR_CHECKPOINT_INTERVAL = 300;
export const GR_CHECKPOINT_KEYS = ["tick", "pack", "ended", "checksum"] as const;
export interface GoldrushCheckpoint {
  tick: number;
  pack: number;
  ended: number;
  checksum: number;
}

export function goldrushChecksum(state: GoldrushState): number {
  const rocks: number[] = [];
  for (const r of state.rocks) rocks.push(r.c, r.st, r.t);
  const bugs: number[] = [];
  for (const b of state.bugs) bugs.push(b.i, b.dir, b.t, b.alive);
  return hashInts([
    state.tick, state.depth, state.at, state.from, state.busy, state.want, state.queued, state.lives, state.hurt, state.lamp,
    state.props, state.tnt, state.armed, state.pack, state.packValue, state.depthGems, state.reached, state.ended, state.acted,
    hashInts(state.grid), hashInts(rocks), hashInts(bugs), hashInts(state.trail),
  ]);
}

export function goldrushCheckpoint(state: GoldrushState): GoldrushCheckpoint {
  return { tick: state.tick, pack: state.pack, ended: state.ended, checksum: goldrushChecksum(state) };
}

/* ================================ Game ================================ */

export const GR_INPUT_RANGES = [inputRange(GR_INPUT, [GR_RELEASE, GR_TAKE_HATCH])] as const;

const games = new Map<Level, ArcadeGame<GoldrushState, ArcadeInputEvent | null>>();

/** Gold Rush at a level (Normal when absent): what the phone plays and the server replays. */
export function goldrushGameFor(levelName?: Level | null): ArcadeGame<GoldrushState, ArcadeInputEvent | null> {
  const level = goldrushLevelOf(levelName);
  let g = games.get(level);
  if (!g) {
    g = {
      key: "goldrush",
      runTicks: GR_RUN_TICKS,
      init: (seed: number) => goldrushInit(seed, level),
      step: goldrushStep,
      isOver: (state) => state.ended !== 0,
      score: goldrushScore,
      draw: () => {},
      inputRanges: GR_INPUT_RANGES,
    };
    games.set(level, g);
  }
  return g;
}

export const goldrushGame = goldrushGameFor("normal");
