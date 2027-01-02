/**
 * Night Shift (Dec 2026, first half; docs/arcade-standard/nightshift.md): a top-down sneak on the arcade engine, born on
 * the arcade scoring standard (`shiftRev` 1). Not registered yet: nothing in the app imports it.
 *
 * Three floors of a building at night. On each, guards walk fixed routes with torch beams; slip from cover to cover, grab
 * the battery and reach the exit (it opens only with the battery). A guard who sees you sends you back to the floor's
 * start (the battery goes back to its spot) and the floor no longer counts as unseen. Scored on floors, time and never
 * being seen.
 *
 * The sim runs on beats of NS_BEAT ticks, counted from each floor's start: on a beat the player moves at most one tile
 * (towards the tile last tapped, by the shortest walk), the guards step on every `guardBeats`-th beat, and then the
 * player is seen or not. Between beats nothing moves, so the rules are exactly a grid game, and the art only slides
 * between tiles.
 *
 * Everything a player meets comes from the seed: the three floors (walls, crates, start, battery, exit, every guard's
 * route and phase) are built at init by `nsBuildFloor`, which keeps a floor only when the oracle search (`nsOracleFloor`,
 * the same rules) proves it can be cleared unseen from the floor's start, and only when the start can never be seen
 * (so a player sent back can always wait for the guards' cycle and go again). Guard routes are loops whose lengths
 * divide 24 steps, so a floor repeats every 24 × guardBeats beats.
 *
 * Input (the phone's log): k1 GO TO a tile (a = column, b = row). Tapping your own tile stops.
 *
 * Integer maths only; the floors' random draws come from the seed's own stream (rngBelow), never Math.random.
 *
 * Scoring (shiftRev 1, the arcade standard; 200 in all): Floors (the core) 90 on a straight line over 9 steps, 1 for a
 * floor's battery and 2 for its exit; Time 60 for a run that clears all three floors, full when it ends by the run's par
 * and 0 at the buzzer; Unseen 50: 15 for each floor cleared without being seen, 5 more for all three. Any run that
 * played scores at least 1; no input scores 0.
 *
 * shiftRev 2 (22 Dec 2026, the bank heist; docs/gameplay/games/nightshift.md): the same beats, taps, clocks and guards, with
 * a gold bar on a pedestal in place of the battery. Taking it unlocks the exit and starts the second security pattern:
 * shutters open a shortcut and close another way, and rotating security lights come on `NS2.warm` beats later. Sentries,
 * rotating cameras, automatic doors and conveyor walkways join the walking guards. A floor's order on a beat: the walk, the
 * conveyor, the pickup, the escape, sight; then the buzzer. See "The heist" below; everything else here is rev 1's too.
 */
import type { Level } from "@/lib/levels/levels";
import { clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

export const SHIFT_REV = 1;
/** The bank heist (22 Dec 2026). */
export const SHIFT_REV_HEIST = 2;
/** The same heist with its speed paid against the floors' own fastest way (2 Jan 2027). */
export const SHIFT_REV_PACE = 3;
/** The stamp rooms deal. */
export const SHIFT_REV_DEALT = SHIFT_REV_PACE;

export const NS_COLS = 12;
export const NS_ROWS = 19;
export const NS_TILES = NS_COLS * NS_ROWS;
export const NS_BEAT = 8;
export const NS_FLOORS = 3;
/** Every guard route's length divides this many steps, so a floor's guards repeat every NS_CYCLE_STEPS × guardBeats beats. */
export const NS_CYCLE_STEPS = 24;
export const NS_INPUT_GO = 1;
/** After being seen: beats the player can't move (the alarm). */
export const NS_FREEZE_BEATS = 3;

export const T_FLOOR = 0;
export const T_WALL = 1;
export const T_CRATE = 2;

/* ================================ Levels ================================ */

export interface NsLevel {
  /** Guards on floors 1, 2, 3. */
  guards: readonly [number, number, number];
  /** Beats between a guard's steps (more is slower). */
  guardBeats: number;
  /** Torch reach in tiles, and its spread: a tile f tiles ahead is lit up to floor(f × spread ÷ 4) tiles to the side. */
  reach: number;
  spread: number;
  /** Crate blocks placed a floor (cover). */
  crates: number;
  /** The run's length in ticks. */
  runTicks: number;
  /** Par: the oracle's clearing time × parPct ÷ 100 (Time is full by then). */
  parPct: number;
  /** shiftRev 3: nothing for speed from the oracle's clearing time × this ÷ 100 (absent: the buzzer). */
  nonePct?: number;
  /** shiftRev 2: the bank's security. */
  heist?: NsHeistLevel;
}

type PerFloor = readonly [number, number, number];
/** shiftRev 2's security, a number a floor (bank lobby, security facility, central treasury). */
export interface NsHeistLevel {
  /** Guards standing still, sweeping their torch between two directions. */
  sentries: PerFloor;
  /** Long-range cameras, turning all the time. */
  cameras: PerFloor;
  /** Security lights: on only once the gold is taken. */
  lights: PerFloor;
  /** Shutters that open a shortcut when the gold is taken, and ones that close. */
  opens: PerFloor;
  closes: PerFloor;
  /** Automatic doors, and conveyor walkways. */
  doors: PerFloor;
  belts: PerFloor;
  cameraReach: number;
  cameraSpread: number;
  lightReach: number;
  lightSpread: number;
}

export const NS_LEVELS: Readonly<Record<Level, NsLevel>> = {
  easy: { guards: [1, 2, 2], guardBeats: 4, reach: 3, spread: 1, crates: 12, runTicks: 120 * 60, parPct: 250 },
  normal: { guards: [2, 2, 3], guardBeats: 3, reach: 4, spread: 2, crates: 11, runTicks: 105 * 60, parPct: 220 },
  hard: { guards: [2, 3, 4], guardBeats: 2, reach: 4, spread: 2, crates: 10, runTicks: 100 * 60, parPct: 200 },
  expert: { guards: [3, 4, 4], guardBeats: 2, reach: 5, spread: 3, crates: 9, runTicks: 90 * 60, parPct: 180 },
};

/** shiftRev 2's other numbers, all trial values for Joe's tuning. */
export const NS2 = {
  /** Beats from taking the gold until the security lights see (0.8 s): the shutters move at once, the lights warm up. */
  warm: 6,
  /** An automatic door's cycle and the part of it that it stands open, in beats (3.2 s, open for 1.9 s). */
  doorCycle: 24,
  doorOpen: 14,
  /** Guard steps a sentry, a camera and a security light hold each direction. */
  sentryHold: 4,
  cameraHold: 3,
  lightHold: 2,
  /** A conveyor's length in tiles (the shortest and how much longer). */
  beltMin: 3,
  beltMore: 2,
} as const;

/** shiftRev 2's levels (trial values): rev 1's clocks, torches and paces; what is on each floor is the heist's. */
export const NS_HEIST_LEVELS: Readonly<Record<Level, NsLevel>> = {
  easy: {
    ...NS_LEVELS.easy, guards: [1, 1, 1], crates: 13,
    heist: { sentries: [0, 1, 1], cameras: [0, 0, 1], lights: [0, 1, 1], opens: [1, 1, 1], closes: [0, 0, 1], doors: [0, 0, 0], belts: [0, 0, 0], cameraReach: 5, cameraSpread: 1, lightReach: 4, lightSpread: 1 },
  },
  normal: {
    ...NS_LEVELS.normal, guards: [1, 1, 2], crates: 11,
    heist: { sentries: [1, 1, 1], cameras: [0, 1, 1], lights: [1, 1, 1], opens: [1, 1, 1], closes: [0, 1, 1], doors: [1, 1, 1], belts: [1, 1, 1], cameraReach: 6, cameraSpread: 1, lightReach: 5, lightSpread: 1 },
  },
  hard: {
    ...NS_LEVELS.hard, guards: [1, 2, 3], crates: 10,
    heist: { sentries: [1, 1, 1], cameras: [1, 1, 1], lights: [1, 1, 2], opens: [1, 1, 1], closes: [1, 1, 1], doors: [1, 1, 2], belts: [1, 1, 1], cameraReach: 6, cameraSpread: 2, lightReach: 5, lightSpread: 2 },
  },
  expert: {
    ...NS_LEVELS.expert, guards: [2, 2, 3], crates: 9,
    heist: { sentries: [1, 2, 2], cameras: [1, 1, 1], lights: [1, 2, 2], opens: [1, 1, 1], closes: [1, 1, 1], doors: [1, 2, 2], belts: [1, 1, 1], cameraReach: 7, cameraSpread: 2, lightReach: 6, lightSpread: 2 },
  },
};

/**
 * shiftRev 3's levels. Easy and Normal keep rev 2's floors; Hard stands half way between rev 2's Normal and Hard, and Expert has rev 2's
 * Hard floors on its own shorter clock. Speed is full near the floors' fastest way out and gone at about twice it.
 */
export const NS_PACE_LEVELS: Readonly<Record<Level, NsLevel>> = {
  easy: { ...NS_HEIST_LEVELS.easy, parPct: 108, nonePct: 200 },
  normal: { ...NS_HEIST_LEVELS.normal, parPct: 115, nonePct: 200 },
  hard: {
    ...NS_HEIST_LEVELS.hard, guards: [1, 2, 2], parPct: 125, nonePct: 250,
    heist: { ...NS_HEIST_LEVELS.hard.heist!, cameras: [0, 1, 1], lights: [1, 1, 1], doors: [1, 1, 1], cameraSpread: 1, lightSpread: 1 },
  },
  expert: { ...NS_HEIST_LEVELS.hard, runTicks: NS_LEVELS.expert.runTicks, parPct: 125, nonePct: 250 },
};

/** The levels' numbers on a stamp (none: 1). */
export function nsLevelsFor(rev?: number | null): Readonly<Record<Level, NsLevel>> {
  return (rev ?? SHIFT_REV) >= SHIFT_REV_PACE ? NS_PACE_LEVELS : rev === SHIFT_REV_HEIST ? NS_HEIST_LEVELS : NS_LEVELS;
}

export function nsLevelOf(level?: Level | null): Level {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/* ================================ Scoring spec ================================ */

export const NS_CORE_MAX = 90;
export const NS_CORE_UNITS = NS_FLOORS * 3;
export const NS_TIME_MAX = 60;
export const NS_UNSEEN_MAX = 50;
export const NS_UNSEEN_FLOOR = 15;
export const NS_UNSEEN_ALL = 5;

export const NIGHTSHIFT_STD_SPEC: StdSpec = {
  field: "shiftRev",
  rev: SHIFT_REV,
  parts: [
    { key: "core", label: "Floors", max: NS_CORE_MAX, of: NS_CORE_UNITS, item: "step", how: "1 for each floor's battery, 2 for each exit, out of 9" },
    { key: "time", label: "Time", max: NS_TIME_MAX, of: 1, item: "clear", how: "clear all three floors; full by the run's par, nothing at the buzzer" },
    { key: "unseen", label: "Unseen", max: NS_UNSEEN_MAX, of: NS_FLOORS, item: "floor", how: `${NS_UNSEEN_FLOOR} for each floor cleared without being seen, ${NS_UNSEEN_ALL} more for all three` },
  ],
};

/** shiftRev 2: the same points, on the gold and the escapes (10 a bar and 20 an escape, 90 in all). */
export const NIGHTSHIFT_STD_SPEC_HEIST: StdSpec = {
  field: "shiftRev",
  rev: SHIFT_REV_HEIST,
  parts: [
    { key: "core", label: "Gold and escapes", max: NS_CORE_MAX, of: NS_CORE_UNITS, item: "step", how: "10 for each gold bar held or carried out, 20 for each floor escaped with its gold" },
    { key: "time", label: "Speed", max: NS_TIME_MAX, of: 1, item: "clear", how: "all three floors escaped; full by the deal’s target time, nothing at the buzzer" },
    { key: "unseen", label: "Unseen", max: NS_UNSEEN_MAX, of: NS_FLOORS, item: "floor", how: `${NS_UNSEEN_FLOOR} for each floor escaped without being spotted, ${NS_UNSEEN_ALL} more for a perfect heist, all three` },
  ],
};
/** shiftRev 3: the same parts; speed runs out long before the buzzer. */
export const NIGHTSHIFT_STD_SPEC_PACE: StdSpec = {
  field: "shiftRev",
  rev: SHIFT_REV_PACE,
  parts: [
    NIGHTSHIFT_STD_SPEC_HEIST.parts[0]!,
    { key: "time", label: "Speed", max: NS_TIME_MAX, of: 1, item: "clear", how: "all three floors escaped; full by the deal’s target time, which is just over the quickest way through, and less for every moment after it" },
    NIGHTSHIFT_STD_SPEC_HEIST.parts[2]!,
  ],
};
export const nightshiftStdSpec = (rev?: number | null): StdSpec => ((rev ?? SHIFT_REV) >= SHIFT_REV_PACE ? NIGHTSHIFT_STD_SPEC_PACE : rev === SHIFT_REV_HEIST ? NIGHTSHIFT_STD_SPEC_HEIST : NIGHTSHIFT_STD_SPEC);

/* ================================ Floors ================================ */

export interface NsGuard {
  /** The route as tiles, one a step, looping (a back-and-forth walk lists its way back). */
  route: readonly number[];
  /** The step it is on at the floor's beat 0. */
  phase: number;
  /** shiftRev 2: it stays on route[0] and turns: the direction (NS_DIRS) it faces on each step, looping. */
  faces?: readonly number[];
  /** shiftRev 2: a sentry, a camera, or a security light (seeing only once the gold is taken). Absent: a walking guard. */
  kind?: "sentry" | "camera" | "light";
  /** Its own reach and spread (absent: the level's torch). */
  reach?: number;
  spread?: number;
}

/** shiftRev 2: an automatic door, open for NS2.doorOpen beats of every NS2.doorCycle. */
export interface NsDoor {
  tile: number;
  phase: number;
}
/** shiftRev 2: a security shutter: shut until the gold is taken (opens 1), or open until then (0). */
export interface NsShutter {
  tile: number;
  opens: 0 | 1;
}
/** shiftRev 2: a conveyor's tile, carrying whoever stands on it one tile in `dir` (NS_DIRS) a beat, on top of a step. */
export interface NsBelt {
  tile: number;
  dir: number;
}

export interface NsFloor {
  grid: readonly number[];
  start: number;
  battery: number;
  exit: number;
  guards: readonly NsGuard[];
  /** The oracle's clearing time on this floor, in beats (proved from beat 0). */
  oracleBeats: number;
  /** shiftRev 2: the draws it took (the proved deal keeps seeds that build quickly). */
  tries?: number;
  /** shiftRev 2 (`battery` is then the gold's pedestal). */
  doors?: readonly NsDoor[];
  shutters?: readonly NsShutter[];
  belts?: readonly NsBelt[];
}

export const nsCol = (tile: number) => tile % NS_COLS;
export const nsRow = (tile: number) => Math.trunc(tile / NS_COLS);
export const nsTile = (col: number, row: number) => row * NS_COLS + col;

/** A guard's tile and facing (dx, dy) at floor beat `beat`. */
export function nsGuardAt(g: NsGuard, beat: number, guardBeats: number): { tile: number; dx: number; dy: number } {
  if (g.faces) {
    const [dx, dy] = NS_DIRS[g.faces[(g.phase + Math.trunc(beat / guardBeats)) % g.faces.length]!]!;
    return { tile: g.route[0]!, dx, dy };
  }
  const n = g.route.length;
  const i = (g.phase + Math.trunc(beat / guardBeats)) % n;
  const tile = g.route[i]!;
  const next = g.route[(i + 1) % n]!;
  return { tile, dx: Math.sign(nsCol(next) - nsCol(tile)), dy: Math.sign(nsRow(next) - nsRow(tile)) };
}

const blocks = (grid: readonly number[], tile: number) => grid[tile] !== T_FLOOR;

/** Clear line of sight between two tile centres: no wall or crate on any tile strictly between (Bresenham). */
export function nsClearLine(grid: readonly number[], from: number, to: number): boolean {
  let x0 = nsCol(from);
  let y0 = nsRow(from);
  const x1 = nsCol(to);
  const y1 = nsRow(to);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    if (x0 === x1 && y0 === y1) return true;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
    if (x0 === x1 && y0 === y1) return true;
    if (blocks(grid, nsTile(x0, y0))) return false;
  }
}

/** Does a guard at `g` facing (dx, dy) see `tile`? Its own tile, and the torch's cone in clear sight. */
export function nsSees(grid: readonly number[], lv: Pick<NsLevel, "reach" | "spread">, g: { tile: number; dx: number; dy: number }, tile: number): boolean {
  if (tile === g.tile) return true;
  const ox = nsCol(tile) - nsCol(g.tile);
  const oy = nsRow(tile) - nsRow(g.tile);
  const f = ox * g.dx + oy * g.dy;
  if (f < 1 || f > lv.reach) return false;
  const side = Math.abs(ox * g.dy - oy * g.dx);
  if (side > Math.trunc((f * lv.spread) / 4)) return false;
  return nsClearLine(grid, g.tile, tile);
}

/** shiftRev 2: the security's state. Quiet (the gold in place), just taken (the lights warming up), and all of it on. */
export const NS_QUIET = 0;
export const NS_WARMING = 1;
export const NS_LIVE = 2;

/** What a guard, sentry, camera or light sees with: its own reach, or the level's torch. */
const eyes = (g: NsGuard, lv: NsLevel): Pick<NsLevel, "reach" | "spread"> => (g.reach === undefined ? lv : { reach: g.reach, spread: g.spread ?? lv.spread });

/** Is `tile` seen by any guard at floor beat `beat`? (`mode`: shiftRev 2's security, quiet unless said.) */
export function nsSeenAt(floor: NsFloor, lv: NsLevel, beat: number, tile: number, mode = NS_QUIET): boolean {
  const grid = nsGridAt(floor, beat, mode !== NS_QUIET);
  for (const g of floor.guards) {
    if (g.kind === "light" && mode !== NS_LIVE) continue;
    if (nsSees(grid, eyes(g, lv), nsGuardAt(g, beat, lv.guardBeats), tile)) return true;
  }
  return false;
}

/** The tiles one guard, sentry, camera or light covers at `beat` (a light whether or not it is on yet). */
export function nsLitBy(floor: NsFloor, lv: NsLevel, guard: NsGuard, beat: number, mode = NS_QUIET): number[] {
  const out: number[] = [];
  const grid = nsGridAt(floor, beat, mode !== NS_QUIET);
  const g = nsGuardAt(guard, beat, lv.guardBeats);
  const eye = eyes(guard, lv);
  // Its own tile, then the cone, row by row away from it (nsSees decides).
  for (let f = 0; f <= eye.reach; f++) {
    const w = Math.trunc((f * eye.spread) / 4);
    for (let side = -w; side <= w; side++) {
      const c = nsCol(g.tile) + g.dx * f + g.dy * side;
      const r = nsRow(g.tile) + g.dy * f + g.dx * side;
      if (c < 0 || r < 0 || c >= NS_COLS || r >= NS_ROWS) continue;
      const t = nsTile(c, r);
      if (floor.grid[t] === T_FLOOR && !shutAt(floor, t, mode !== NS_QUIET) && nsSees(grid, eye, g, t)) out.push(t);
    }
  }
  return out;
}

/** Every tile lit by any guard's torch at `beat` (the renderer draws exactly these). */
export function nsLitTiles(floor: NsFloor, lv: NsLevel, beat: number, mode = NS_QUIET): Set<number> {
  const lit = new Set<number>();
  for (const guard of floor.guards) if (guard.kind !== "light" || mode === NS_LIVE) for (const t of nsLitBy(floor, lv, guard, beat, mode)) lit.add(t);
  return lit;
}

/** Up, left, right, down. */
export const NS_DIRS = [
  [0, -1],
  [-1, 0],
  [1, 0],
  [0, 1],
] as const;
const DIRS = NS_DIRS;

/* ---------------------------------------------- shiftRev 2: doors, shutters and conveyors */

/** A door or a shutter that is shut: blocks the walk and the light. */
export const T_SHUT = 3;

export const nsDoorOpen = (d: NsDoor, beat: number): boolean => (beat + d.phase) % NS2.doorCycle < NS2.doorOpen;
export const nsShutterOpen = (x: NsShutter, taken: boolean): boolean => (x.opens === 1) === taken;
function shutAt(floor: NsFloor, tile: number, taken: boolean): boolean {
  return Boolean(floor.shutters?.some((x) => x.tile === tile && !nsShutterOpen(x, taken)));
}

const grids = new WeakMap<NsFloor, Map<number, number[]>>();
/** The floor's tiles at `beat`, its shut doors and shutters among them. `doorsOpen`: every automatic door as if open. */
export function nsGridAt(floor: NsFloor, beat: number, taken: boolean, doorsOpen = false): readonly number[] {
  if (!floor.doors && !floor.shutters) return floor.grid;
  let key = taken ? 1 : 0;
  floor.doors?.forEach((d, i) => {
    if (doorsOpen || nsDoorOpen(d, beat)) key |= 2 << i;
  });
  let m = grids.get(floor);
  if (!m) grids.set(floor, (m = new Map()));
  let g = m.get(key);
  if (!g) {
    g = [...floor.grid];
    floor.doors?.forEach((d, i) => {
      if (!(key & (2 << i))) g![d.tile] = T_SHUT;
    });
    for (const x of floor.shutters ?? []) if (!nsShutterOpen(x, taken)) g[x.tile] = T_SHUT;
    m.set(key, g);
  }
  return g;
}

/** Where standing on `tile` at the end of a step leaves the player: the conveyor carries them one tile on. */
export function nsCarried(floor: NsFloor, tile: number): number {
  const b = floor.belts?.find((x) => x.tile === tile);
  return b ? tile + NS_DIRS[b.dir]![0] + NS_DIRS[b.dir]![1] * NS_COLS : tile;
}

const walks = new WeakMap<NsFloor, Map<number, Int16Array>>();
/**
 * Beats to walk to `target` from every tile (−1: no way), conveyors carrying and shutters as they stand; an automatic door
 * counts as open (the walk waits at it).
 */
export function nsWalkBeats(floor: NsFloor, taken: boolean, target: number): Int16Array {
  let m = walks.get(floor);
  if (!m) walks.set(floor, (m = new Map()));
  const key = target * 2 + (taken ? 1 : 0);
  let d = m.get(key);
  if (d) return d;
  d = new Int16Array(NS_TILES).fill(-1);
  const grid = nsGridAt(floor, 0, taken, true);
  if (grid[target] === T_FLOOR) {
    d[target] = 0;
    // The tiles a step may end on, by where it leaves the player.
    const into = new Map<number, number[]>();
    for (let t = 0; t < NS_TILES; t++) if (grid[t] === T_FLOOR && t !== target) into.set(nsCarried(floor, t), [...(into.get(nsCarried(floor, t)) ?? []), t]);
    const q = [target];
    for (let i = 0; i < q.length; i++) {
      const at = q[i]!;
      const steps = at === target ? [target, ...(into.get(target) ?? [])] : (into.get(at) ?? []);
      for (const to of steps)
        for (const from of nsNeighbours(grid, to))
          if (d[from] === -1) {
            d[from] = d[at]! + 1;
            q.push(from);
          }
    }
  }
  m.set(key, d);
  return d;
}

/** The tile a walk from `from` to `target` steps onto at `beat` (from itself: there, no way, or waiting at a shut door). */
export function nsWalkStep(floor: NsFloor, beat: number, taken: boolean, from: number, target: number): number {
  if (from === target) return from;
  const d = nsWalkBeats(floor, taken, target);
  if (d[from]! < 0) return from;
  const grid = nsGridAt(floor, beat, taken, true);
  let best = from;
  let left = d[from]!;
  for (const n of nsNeighbours(grid, from)) {
    const k = n === target ? 0 : d[nsCarried(floor, n)]!;
    if (k >= 0 && k < left) {
      best = n;
      left = k;
    }
  }
  return nsGridAt(floor, beat, taken)[best] === T_FLOOR ? best : from;
}

/** The tiles of the walk from `from` to `target`, for the dotted line (each step's tile and where a conveyor leaves it). */
export function nsWalkPath(floor: NsFloor, taken: boolean, from: number, target: number): number[] {
  const out = [from];
  let at = from;
  const d = nsWalkBeats(floor, taken, target);
  const grid = nsGridAt(floor, 0, taken, true);
  for (let i = 0; i < NS_TILES && at !== target && d[at]! > 0; i++) {
    let to = at;
    let left = d[at]!;
    for (const n of nsNeighbours(grid, at)) {
      const k = n === target ? 0 : d[nsCarried(floor, n)]!;
      if (k >= 0 && k < left) {
        to = n;
        left = k;
      }
    }
    if (to === at) break;
    out.push(to);
    at = to === target ? to : nsCarried(floor, to);
    if (at !== to) out.push(at);
  }
  return out;
}

export function nsNeighbours(grid: readonly number[], tile: number): number[] {
  const out: number[] = [];
  const c = nsCol(tile);
  const r = nsRow(tile);
  for (const [dx, dy] of DIRS) {
    const x = c + dx;
    const y = r + dy;
    if (x < 0 || y < 0 || x >= NS_COLS || y >= NS_ROWS) continue;
    const t = nsTile(x, y);
    if (!blocks(grid, t)) out.push(t);
  }
  return out;
}

/** Walking distances from `from` over open floor (−1 where unreachable). */
export function nsDistances(grid: readonly number[], from: number): Int16Array {
  const d = new Int16Array(NS_TILES).fill(-1);
  if (blocks(grid, from)) return d;
  const q = [from];
  d[from] = 0;
  for (let i = 0; i < q.length; i++) {
    const t = q[i]!;
    for (const n of nsNeighbours(grid, t)) {
      if (d[n] !== -1) continue;
      d[n] = d[t]! + 1;
      q.push(n);
    }
  }
  return d;
}

/** The first tile of a shortest walk from `from` to `to` (from itself when there or unreachable). */
export function nsStepToward(grid: readonly number[], from: number, to: number): number {
  if (from === to || blocks(grid, to)) return from;
  const d = nsDistances(grid, to);
  if (d[from]! < 0) return from;
  let best = from;
  for (const n of nsNeighbours(grid, from)) if (d[n]! >= 0 && d[n]! < d[best]! && d[n] === d[from]! - 1) best = n;
  return best;
}

/** The floor's cycle in beats: every guard is back where it started. */
export function nsCycleBeats(lv: NsLevel): number {
  return NS_CYCLE_STEPS * lv.guardBeats;
}

/**
 * The oracle: a search over (tile, beat in the cycle, battery) with the sim's own rules (move or wait on each beat, pick
 * up, exit, then sight), from the floor's start at beat `fromBeat`. Returns the tiles a beat, or null when there is no
 * unseen way out within `maxBeats`.
 */
export function nsOracleFloor(floor: NsFloor, lv: NsLevel, fromBeat = 0, maxBeats = 600): number[] | null {
  const cycle = nsCycleBeats(lv);
  const seenCache = new Map<number, boolean>();
  const seen = (beat: number, tile: number) => {
    const k = (beat % cycle) * NS_TILES + tile;
    let v = seenCache.get(k);
    if (v === undefined) {
      v = nsSeenAt(floor, lv, beat, tile);
      seenCache.set(k, v);
    }
    return v;
  };
  const key = (tile: number, beat: number, bat: number) => ((beat % cycle) * NS_TILES + tile) * 2 + bat;
  const visited = new Set<number>();
  type Node = { tile: number; bat: number; prev: Node | null };
  let layer: Node[] = [{ tile: floor.start, bat: 0, prev: null }];
  visited.add(key(floor.start, fromBeat, 0));
  for (let b = fromBeat; b < fromBeat + maxBeats && layer.length; b++) {
    const next: Node[] = [];
    for (const node of layer) {
      const options = [node.tile, ...nsNeighbours(floor.grid, node.tile)];
      for (const to of options) {
        const bat = node.bat || to === floor.battery ? 1 : 0;
        if (bat && to === floor.exit) {
          const path: number[] = [to];
          for (let n: Node | null = node; n && n.prev; n = n.prev) path.push(n.tile);
          return path.reverse();
        }
        if (seen(b + 1, to)) continue;
        const k = key(to, b + 1, bat);
        if (visited.has(k)) continue;
        visited.add(k);
        next.push({ tile: to, bat, prev: node });
      }
    }
    layer = next;
  }
  return null;
}

/* ---------------------------------------------- shiftRev 2: the heist's searches */

/** The four steps as tile offsets (every floor is walled in, so a step from open floor stays on the grid). */
const BESIDE = [-NS_COLS, -1, 1, NS_COLS] as const;
const carries = new WeakMap<NsFloor, Int16Array>();
/** nsCarried for every tile, kept a floor. */
function carriedMap(floor: NsFloor): Int16Array {
  let m = carries.get(floor);
  if (!m) carries.set(floor, (m = Int16Array.from({ length: NS_TILES }, (_, t) => nsCarried(floor, t))));
  return m;
}

const litMaps = new WeakMap<NsFloor, Map<number, Uint8Array>>();
/** The seen tiles at a beat of the cycle (1), kept a floor: the sight rule, for the searches. */
function seenMap(floor: NsFloor, lv: NsLevel, beat: number, mode: number): Uint8Array {
  let m = litMaps.get(floor);
  if (!m) litMaps.set(floor, (m = new Map()));
  const key = (beat % nsCycleBeats(lv)) * 3 + mode;
  let a = m.get(key);
  if (!a) {
    a = new Uint8Array(NS_TILES);
    for (const t of nsLitTiles(floor, lv, beat % nsCycleBeats(lv), mode)) a[t] = 1;
    m.set(key, a);
  }
  return a;
}

/** The security's state `since` beats after the gold was taken (−1: not taken). */
export const nsModeAt = (since: number): number => (since < 0 ? NS_QUIET : since >= NS2.warm ? NS_LIVE : NS_WARMING);

/**
 * shiftRev 2's oracle: the fastest unseen way out of a floor, from `from` (the start at beat 0 unless said). Returns the
 * tile to step onto on each beat (its own tile: wait), or null when there is none within `maxBeats`.
 */
export function nsHeistPath(floor: NsFloor, lv: NsLevel, from: { tile: number; beat: number; since: number } = { tile: floor.start, beat: 0, since: -1 }, maxBeats = 600): number[] | null {
  const cycle = nsCycleBeats(lv);
  const deep = NS2.warm + 2;
  // A state is (beat of the cycle, tile, beats since the gold was taken); each keeps the state and the step it came by.
  const size = cycle * NS_TILES * deep;
  const cameFrom = new Int32Array(size).fill(-1);
  const by = new Int16Array(size);
  const carried = carriedMap(floor);
  const first = ((from.beat % cycle) * NS_TILES + from.tile) * deep + from.since + 1;
  let layer: number[] = [first];
  let steps = 0;
  for (let b = from.beat; b < from.beat + maxBeats && layer.length; b++) {
    const next: number[] = [];
    const base = ((b + 1) % cycle) * NS_TILES;
    steps += 1;
    for (const node of layer) {
      const at = Math.trunc(node / deep) % NS_TILES;
      const had = (node % deep) - 1;
      const grid = nsGridAt(floor, b + 1, had >= 0);
      for (let i = -1; i < 4; i++) {
        const to = i < 0 ? at : at + BESIDE[i]!;
        if (i >= 0 && grid[to] !== T_FLOOR) continue;
        const tile = carried[to]!;
        const since = had >= 0 ? Math.min(NS2.warm, had + 1) : tile === floor.battery ? 0 : -1;
        if (since >= 0 && tile === floor.exit) {
          const path: number[] = [to];
          for (let n = node, k = steps - 1; k > 0; k--) {
            path.push(by[n]!);
            n = cameFrom[n]!;
          }
          return path.reverse();
        }
        const seen = seenMap(floor, lv, b + 1, nsModeAt(since));
        if (seen[tile] || seen[to]) continue;
        const k = (base + tile) * deep + since + 1;
        if (cameFrom[k] !== -1) continue;
        cameFrom[k] = node;
        by[k] = to;
        next.push(k);
      }
    }
    layer = next;
  }
  return null;
}

/**
 * Taking the gold is never a trap: from every beat of the cycle at which its pedestal is unlit, there is an unseen way out
 * after it. Worked back from the exit over (tile, beat of the cycle) with every light on, then forward over the warm-up.
 */
export function nsPickupsSafe(floor: NsFloor, lv: NsLevel): boolean {
  const cycle = nsCycleBeats(lv);
  const safe = new Uint8Array(cycle * NS_TILES);
  // The tiles a step may end on, by where it leaves the player.
  const into: number[][] = Array.from({ length: NS_TILES }, () => []);
  for (let t = 0; t < NS_TILES; t++) if (floor.grid[t] === T_FLOOR) into[nsCarried(floor, t)]!.push(t);
  const q: number[] = [];
  const back = (tile: number, b: number, exit: boolean) => {
    // Everything that can step so as to stand on `tile` at beat b.
    const grid = nsGridAt(floor, b, true);
    const seen = seenMap(floor, lv, b, NS_LIVE);
    if (!exit && seen[tile]) return;
    const pb = (b + cycle - 1) % cycle;
    for (const to of into[tile]!) {
      if (!exit && seen[to]) continue;
      if (grid[to] === T_FLOOR) for (const f of nsNeighbours(floor.grid, to)) mark(f, pb);
      mark(to, pb);
    }
  };
  const mark = (tile: number, b: number) => {
    const k = b * NS_TILES + tile;
    if (safe[k]) return;
    safe[k] = 1;
    q.push(k);
  };
  for (let b = 0; b < cycle; b++) back(floor.exit, b, true);
  for (let i = 0; i < q.length; i++) back(q[i]! % NS_TILES, Math.trunc(q[i]! / NS_TILES), false);
  for (let b = 0; b < cycle; b++) {
    if (seenMap(floor, lv, b, NS_QUIET)[floor.battery]) continue;
    if (seenMap(floor, lv, b, NS_WARMING)[floor.battery]) return false;
    let at = new Set<number>([floor.battery]);
    let out = false;
    for (let w = 1; w <= NS2.warm && !out; w++) {
      const next = new Set<number>();
      const grid = nsGridAt(floor, b + w, true);
      const seen = seenMap(floor, lv, b + w, nsModeAt(w));
      for (const t of at)
        for (const to of [t, ...nsNeighbours(grid, t)]) {
          const land = nsCarried(floor, to);
          if (land === floor.exit) out = true;
          if (!seen[to] && !seen[land]) next.add(land);
        }
      at = next;
    }
    if (!out && ![...at].some((t) => safe[((b + NS2.warm) % cycle) * NS_TILES + t])) return false;
  }
  return true;
}

/* ================================ Building a floor ================================ */

interface Rng {
  s: number;
}
function draw(rng: Rng, bound: number): number {
  const r = rngBelow(rng.s, Math.max(1, bound));
  rng.s = r.state;
  return r.value;
}

const INNER_C0 = 1;
const INNER_C1 = NS_COLS - 2;
const INNER_R0 = 1;
const INNER_R1 = NS_ROWS - 2;

/** Ping-pong segment lengths whose loop (2 × (n − 1) steps) divides NS_CYCLE_STEPS. */
const SEGMENTS = [3, 4, 5, 7] as const;

function pingPong(tiles: number[]): number[] {
  const back = tiles.slice(1, -1).reverse();
  return [...tiles, ...back];
}

/** A loop round a crate block: the ring of tiles about it, clockwise from its top-left corner. */
function ringAround(c0: number, r0: number, w: number, h: number): number[] {
  const out: number[] = [];
  const x0 = c0 - 1;
  const y0 = r0 - 1;
  const x1 = c0 + w;
  const y1 = r0 + h;
  for (let x = x0; x < x1; x++) out.push(nsTile(x, y0));
  for (let y = y0; y < y1; y++) out.push(nsTile(x1, y));
  for (let x = x1; x > x0; x--) out.push(nsTile(x, y1));
  for (let y = y1; y > y0; y--) out.push(nsTile(x0, y));
  return out;
}

const inInner = (c: number, r: number) => c >= INNER_C0 && c <= INNER_C1 && r >= INNER_R0 && r <= INNER_R1;

/** One attempt at a floor from the stream; null when this draw breaks a rule. */
function tryFloor(rng: Rng, lv: NsLevel, guardCount: number): NsFloor | null {
  const grid = new Array<number>(NS_TILES).fill(T_FLOOR);
  for (let c = 0; c < NS_COLS; c++) {
    grid[nsTile(c, 0)] = T_WALL;
    grid[nsTile(c, NS_ROWS - 1)] = T_WALL;
  }
  for (let r = 0; r < NS_ROWS; r++) {
    grid[nsTile(0, r)] = T_WALL;
    grid[nsTile(NS_COLS - 1, r)] = T_WALL;
  }
  // Two partition walls across the floor, each with a gap or two: the building's rooms.
  for (const row of [5 + draw(rng, 2), 11 + draw(rng, 2)]) {
    const gapA = INNER_C0 + draw(rng, INNER_C1 - INNER_C0 + 1);
    const gapB = INNER_C0 + draw(rng, INNER_C1 - INNER_C0 + 1);
    for (let c = INNER_C0; c <= INNER_C1; c++) if (c !== gapA && c !== gapB) grid[nsTile(c, row)] = T_WALL;
  }
  const start = nsTile(INNER_C0 + 2 + draw(rng, INNER_C1 - INNER_C0 - 3), INNER_R1);
  const exit = nsTile(INNER_C0 + 1 + draw(rng, INNER_C1 - INNER_C0 - 1), INNER_R0);
  // Crate blocks (cover), kept off the start and exit rows.
  const blocksPlaced: { c: number; r: number; w: number; h: number }[] = [];
  for (let i = 0; i < lv.crates; i++) {
    const w = 1 + draw(rng, 2);
    const h = 1 + draw(rng, 2);
    const c = INNER_C0 + draw(rng, INNER_C1 - INNER_C0 - w + 2);
    const r = INNER_R0 + 2 + draw(rng, INNER_R1 - INNER_R0 - h - 2);
    let ok = true;
    for (let y = r; y < r + h && ok; y++) for (let x = c; x < c + w; x++) if (!inInner(x, y) || grid[nsTile(x, y)] !== T_FLOOR) ok = false;
    if (!ok) continue;
    for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) grid[nsTile(x, y)] = T_CRATE;
    blocksPlaced.push({ c, r, w, h });
  }
  const fromStart = nsDistances(grid, start);
  if (fromStart[exit]! < 0) return null;
  // The battery: an open tile in the middle of the floor that the start reaches.
  const spots: number[] = [];
  for (let r = 6; r <= 12; r++) for (let c = INNER_C0; c <= INNER_C1; c++) if (grid[nsTile(c, r)] === T_FLOOR && fromStart[nsTile(c, r)]! > 0) spots.push(nsTile(c, r));
  if (!spots.length) return null;
  const battery = spots[draw(rng, spots.length)]!;
  // Guards: loops round a 1×1 or 2×2 crate block when its ring is open, else back-and-forth walks on open floor.
  const guards: NsGuard[] = [];
  const nearStart = (t: number) => Math.abs(nsCol(t) - nsCol(start)) + Math.abs(nsRow(t) - nsRow(start)) <= 2;
  for (let gi = 0; gi < guardCount; gi++) {
    let route: number[] | null = null;
    for (let tries = 0; tries < 30 && !route; tries++) {
      if (draw(rng, 3) === 0 && blocksPlaced.length) {
        const b = blocksPlaced[draw(rng, blocksPlaced.length)]!;
        if (b.w !== b.h) continue;
        const ring = ringAround(b.c, b.r, b.w, b.h);
        if (NS_CYCLE_STEPS % ring.length !== 0) continue;
        if (ring.every((t) => inInner(nsCol(t), nsRow(t)) && grid[t] === T_FLOOR && !nearStart(t) && t !== exit)) route = ring;
      } else {
        const n = SEGMENTS[draw(rng, SEGMENTS.length)]!;
        const across = draw(rng, 2) === 0;
        const c = INNER_C0 + draw(rng, INNER_C1 - INNER_C0 + 1);
        const r = INNER_R0 + 1 + draw(rng, INNER_R1 - INNER_R0 - 2);
        const tiles: number[] = [];
        for (let k = 0; k < n; k++) {
          const x = across ? c + k : c;
          const y = across ? r : r + k;
          if (!inInner(x, y) || grid[nsTile(x, y)] !== T_FLOOR) break;
          tiles.push(nsTile(x, y));
        }
        if (tiles.length === n && !tiles.some(nearStart) && !tiles.includes(exit)) route = pingPong(tiles);
      }
    }
    if (!route) return null;
    guards.push({ route, phase: draw(rng, route.length) });
  }
  const floor: NsFloor = { grid, start, battery, exit, guards, oracleBeats: 0 };
  // The start is never seen, at any beat of the cycle.
  const cycle = nsCycleBeats(lv);
  for (let b = 0; b < cycle; b++) if (nsSeenAt(floor, lv, b, start)) return null;
  const path = nsOracleFloor(floor, lv);
  if (!path) return null;
  // The guards must matter: walking straight to the battery and the exit from beat 0 is seen.
  let tile = start;
  let bat = 0;
  let naiveSeen = false;
  for (let b = 0; b < 400 && !(bat && tile === exit); b++) {
    tile = nsStepToward(grid, tile, bat ? exit : battery);
    if (tile === battery) bat = 1;
    if (!(bat && tile === exit) && nsSeenAt(floor, lv, b + 1, tile)) {
      naiveSeen = true;
      break;
    }
  }
  if (!naiveSeen) return null;
  return { ...floor, oracleBeats: path.length };
}

/** One attempt at a bank floor (shiftRev 2) from the stream; null when this draw breaks a rule. */
function tryHeistFloor(rng: Rng, lv: NsLevel, index: number): NsFloor | null {
  const h = lv.heist!;
  const grid = new Array<number>(NS_TILES).fill(T_FLOOR);
  for (let c = 0; c < NS_COLS; c++) grid[nsTile(c, 0)] = grid[nsTile(c, NS_ROWS - 1)] = T_WALL;
  for (let r = 0; r < NS_ROWS; r++) grid[nsTile(0, r)] = grid[nsTile(NS_COLS - 1, r)] = T_WALL;
  // Two walls: the way in below the vault room, the ways out above it.
  const up = 5 + draw(rng, 2);
  const low = 11 + draw(rng, 2);
  const gaps = (n: number): number[] | null => {
    const out: number[] = [];
    for (let i = 0; i < 24 && out.length < n; i++) {
      const c = INNER_C0 + draw(rng, INNER_C1 - INNER_C0 + 1);
      if (out.every((x) => Math.abs(x - c) >= 2)) out.push(c);
    }
    return out.length === n ? out : null;
  };
  const doorsN = h.doors[index]!;
  const lowGaps = gaps(doorsN > 0 ? 2 : 1 + draw(rng, 2));
  const upGaps = gaps(1 + h.opens[index]! + h.closes[index]!);
  if (!lowGaps || !upGaps) return null;
  for (let c = INNER_C0; c <= INNER_C1; c++) {
    if (!upGaps.includes(c)) grid[nsTile(c, up)] = T_WALL;
    if (!lowGaps.includes(c)) grid[nsTile(c, low)] = T_WALL;
  }
  // The way out that is always there comes first (an automatic door on the floors with two); then the shutters.
  const doors: NsDoor[] = [];
  if (doorsN > 0) doors.push({ tile: nsTile(lowGaps[1]!, low), phase: draw(rng, NS2.doorCycle) });
  if (doorsN > 1) doors.push({ tile: nsTile(upGaps[0]!, up), phase: draw(rng, NS2.doorCycle) });
  const shutters: NsShutter[] = upGaps.slice(1).map((c, i) => ({ tile: nsTile(c, up), opens: i < h.opens[index]! ? 1 : 0 }));
  const start = nsTile(INNER_C0 + 2 + draw(rng, INNER_C1 - INNER_C0 - 3), INNER_R1);
  const exit = nsTile(INNER_C0 + 1 + draw(rng, INNER_C1 - INNER_C0 - 1), INNER_R0);
  const gold = nsTile(INNER_C0 + 1 + draw(rng, INNER_C1 - INNER_C0 - 1), up + 2 + draw(rng, low - up - 3));
  // Kept clear of crates: both sides of every gap, the gold, the start, the exit and the conveyors.
  const clear = new Set<number>([start, exit, exit + NS_COLS, start - NS_COLS, gold, gold - 1, gold + 1]);
  for (const c of upGaps) for (const r of [up - 1, up, up + 1]) clear.add(nsTile(c, r));
  for (const c of lowGaps) for (const r of [low - 1, low, low + 1]) clear.add(nsTile(c, r));
  const belts: NsBelt[] = [];
  for (let i = 0; i < h.belts[index]!; i++) {
    let run: NsBelt[] | null = null;
    for (let tries = 0; tries < 20 && !run; tries++) {
      const n = NS2.beltMin + draw(rng, NS2.beltMore);
      // The top or the bottom room; across it either way, or up it.
      const top = draw(rng, 2) === 0;
      const dir = draw(rng, 3);
      const [dx, dy] = NS_DIRS[dir]!;
      const c = INNER_C0 + draw(rng, INNER_C1 - INNER_C0 + 1);
      const r = top ? INNER_R0 + 1 + draw(rng, up - INNER_R0 - 2) : low + 2 + draw(rng, INNER_R1 - low - 2);
      const tiles = Array.from({ length: n + 1 }, (_, k) => [c + dx * k, r + dy * k] as const);
      const lo = top ? INNER_R0 + 1 : low + 2;
      const hi = top ? up - 1 : INNER_R1 - 1;
      if (tiles.every(([x, y]) => x >= INNER_C0 && x <= INNER_C1 && y >= lo && y <= hi && !clear.has(nsTile(x, y)))) run = tiles.slice(0, n).map(([x, y]) => ({ tile: nsTile(x, y), dir }));
      if (run) clear.add(nsTile(tiles[n]![0], tiles[n]![1]));
    }
    if (!run) return null;
    belts.push(...run);
    for (const b of run) clear.add(b.tile);
  }
  const blocksPlaced: { c: number; r: number; w: number; h: number }[] = [];
  for (let i = 0; i < lv.crates; i++) {
    const w = 1 + draw(rng, 2);
    const hh = 1 + draw(rng, 2);
    const c = INNER_C0 + draw(rng, INNER_C1 - INNER_C0 - w + 2);
    const r = INNER_R0 + 1 + draw(rng, INNER_R1 - INNER_R0 - hh - 1);
    let ok = true;
    for (let y = r; y < r + hh && ok; y++) for (let x = c; x < c + w; x++) if (!inInner(x, y) || grid[nsTile(x, y)] !== T_FLOOR || clear.has(nsTile(x, y))) ok = false;
    if (!ok) continue;
    for (let y = r; y < r + hh; y++) for (let x = c; x < c + w; x++) grid[nsTile(x, y)] = T_CRATE;
    blocksPlaced.push({ c, r, w, h: hh });
  }
  const bare: NsFloor = { grid, start, battery: gold, exit, guards: [], oracleBeats: 0, doors, shutters, belts };
  if (nsWalkBeats(bare, false, gold)[start]! < 0 || nsWalkBeats(bare, true, exit)[gold]! < 0) return null;

  // Security. Nothing stands on, or walks through, a door, a shutter, a conveyor, the gold, the start or the exit.
  const kept = new Set<number>([...doors.map((d) => d.tile), ...shutters.map((x) => x.tile), ...belts.map((b) => b.tile), gold, exit, start]);
  const near = (a: number, b: number) => Math.abs(nsCol(a) - nsCol(b)) + Math.abs(nsRow(a) - nsRow(b));
  const guards: NsGuard[] = [];
  for (let gi = 0; gi < lv.guards[index]!; gi++) {
    let route: number[] | null = null;
    for (let tries = 0; tries < 30 && !route; tries++) {
      if (draw(rng, 3) === 0 && blocksPlaced.length) {
        const b = blocksPlaced[draw(rng, blocksPlaced.length)]!;
        if (b.w !== b.h) continue;
        const ring = ringAround(b.c, b.r, b.w, b.h);
        if (NS_CYCLE_STEPS % ring.length === 0 && ring.every((t) => inInner(nsCol(t), nsRow(t)) && grid[t] === T_FLOOR && near(t, start) > 2 && !kept.has(t))) route = ring;
      } else {
        const n = SEGMENTS[draw(rng, SEGMENTS.length)]!;
        const across = draw(rng, 2) === 0;
        const c = INNER_C0 + draw(rng, INNER_C1 - INNER_C0 + 1);
        const r = INNER_R0 + 1 + draw(rng, INNER_R1 - INNER_R0 - 2);
        const tiles: number[] = [];
        for (let k = 0; k < n; k++) {
          const x = across ? c + k : c;
          const y = across ? r : r + k;
          if (!inInner(x, y) || grid[nsTile(x, y)] !== T_FLOOR) break;
          tiles.push(nsTile(x, y));
        }
        if (tiles.length === n && tiles.every((t) => near(t, start) > 2 && !kept.has(t))) route = pingPong(tiles);
      }
    }
    if (!route) return null;
    guards.push({ route, phase: draw(rng, route.length) });
  }
  const walked = new Set<number>(guards.flatMap((g) => [...g.route]));
  /** The directions with at least two open tiles ahead of `t`. */
  const openDirs = (t: number) => [0, 2, 3, 1].filter((d) => [1, 2].every((k) => {
    const x = nsCol(t) + NS_DIRS[d]![0] * k;
    const y = nsRow(t) + NS_DIRS[d]![1] * k;
    return inInner(x, y) && grid[nsTile(x, y)] === T_FLOOR;
  }));
  const hold = (faces: number[], n: number) => faces.flatMap((f) => new Array<number>(n).fill(f));
  for (let i = 0; i < h.sentries[index]!; i++) {
    let one: NsGuard | null = null;
    for (let tries = 0; tries < 40 && !one; tries++) {
      const t = nsTile(INNER_C0 + draw(rng, INNER_C1 - INNER_C0 + 1), INNER_R0 + 1 + draw(rng, INNER_R1 - INNER_R0 - 2));
      if (grid[t] !== T_FLOOR || kept.has(t) || clear.has(t) || walked.has(t) || near(t, start) < 4 || near(t, gold) < 2) continue;
      const dirs = openDirs(t);
      if (dirs.length < 2) continue;
      const a = draw(rng, dirs.length);
      const faces = hold([dirs[a]!, dirs[(a + 1) % dirs.length]!], NS2.sentryHold);
      one = { kind: "sentry", route: [t], phase: draw(rng, faces.length), faces };
    }
    if (!one) return null;
    kept.add(one.route[0]!);
    guards.push(one);
  }
  /** A post on a wall or a crate that `fits`, turning through every open way round it, each held `n` steps. */
  const post = (kind: "camera" | "light", n: number, reach: number, spread: number, fits: (g: NsGuard) => boolean): NsGuard | null => {
    const all: NsGuard[] = [];
    for (let t = 0; t < NS_TILES; t++) {
      if (grid[t] === T_FLOOR || guards.some((g) => g.route[0] === t)) continue;
      const dirs = openDirs(t);
      if (dirs.length < 2) continue;
      // Two ways: there and back. Three: a sweep and back again. Four: right round.
      const round = dirs.length === 3 ? [dirs[0]!, dirs[1]!, dirs[2]!, dirs[1]!] : dirs;
      const g: NsGuard = { kind, route: [t], phase: 0, faces: hold(round, n), reach, spread };
      if (fits(g)) all.push(g);
    }
    if (!all.length) return null;
    const one = all[draw(rng, all.length)]!;
    return { ...one, phase: draw(rng, one.faces!.length) };
  };
  for (let i = 0; i < h.cameras[index]!; i++) {
    const g = post("camera", NS2.cameraHold, h.cameraReach, h.cameraSpread, () => true);
    if (!g) return null;
    guards.push(g);
  }
  // The first light sweeps the shortcut; the next one the room before the exit.
  const shortcut = shutters.find((x) => x.opens === 1);
  for (let i = 0; i < h.lights[index]!; i++) {
    const g = post("light", NS2.lightHold, h.lightReach, h.lightSpread, (x) => {
      if (i > 0 || !shortcut) return nsRow(x.route[0]!) < up;
      return NS_DIRS.some(([dx, dy], d) => x.faces!.includes(d) && nsSees(nsGridAt(bare, 0, true, true), { reach: x.reach!, spread: x.spread! }, { tile: x.route[0]!, dx, dy }, shortcut.tile - NS_COLS));
    });
    if (!g) return null;
    guards.push(g);
  }

  const floor: NsFloor = { ...bare, guards };
  const cycle = nsCycleBeats(lv);
  // The start is never seen, before or after the gold is taken, at any beat of the cycle.
  for (let b = 0; b < cycle; b++) for (const mode of [NS_QUIET, NS_WARMING, NS_LIVE]) if (nsSeenAt(floor, lv, b, start, mode)) return null;
  // The security must matter: walking straight in and out from beat 0 is seen.
  let tile = start;
  let since = -1;
  let naiveSeen = false;
  for (let b = 1; b < 400; b++) {
    const to = nsWalkStep(floor, b, since >= 0, tile, since >= 0 ? exit : gold);
    tile = nsCarried(floor, to);
    if (since >= 0) since += 1;
    else if (tile === gold) since = 0;
    if (since >= 0 && tile === exit) break;
    if (nsSeenAt(floor, lv, b, tile, nsModeAt(since)) || nsSeenAt(floor, lv, b, to, nsModeAt(since))) {
      naiveSeen = true;
      break;
    }
  }
  if (!naiveSeen) return null;
  const path = nsHeistPath(floor, lv);
  if (!path) return null;
  // Past Easy there is a second way out: with the shortcut walled off, the floor still clears unseen.
  if (doorsN > 0 && shortcut && !nsHeistPath({ ...floor, grid: grid.map((v, t) => (t === shortcut.tile ? T_WALL : v)), shutters: shutters.filter((x) => x !== shortcut) }, lv)) return null;
  if (!nsPickupsSafe(floor, lv)) return null;
  return { ...floor, oracleBeats: path.length };
}

export const NS_FLOOR_TRIES = 400;
/** shiftRev 2 asks more of a floor, so it draws more of them. */
export const NS_HEIST_TRIES = 4000;

/** Floor `index` (0–2) of the run on `seed`: drawn try after try from the floor's own stream until one keeps every rule. */
export function nsBuildFloor(seed: number, lv: NsLevel, index: number): NsFloor {
  if (lv.heist) {
    const bank: Rng = { s: hashInts([seed | 0, 0xba4c, index]) | 0 };
    for (let attempt = 0; attempt < NS_HEIST_TRIES; attempt++) {
      const f = tryHeistFloor(bank, lv, index);
      if (f) return { ...f, tries: attempt + 1 };
    }
    throw new Error(`Night Shift: no bank floor ${index} for seed ${seed}`);
  }
  const rng: Rng = { s: hashInts([seed | 0, 0x5e17, index]) | 0 };
  for (let attempt = 0; attempt < NS_FLOOR_TRIES; attempt++) {
    const f = tryFloor(rng, lv, lv.guards[index]!);
    if (f) return f;
  }
  throw new Error(`Night Shift: no floor ${index} for seed ${seed}`);
}

/* ================================ State ================================ */

export interface NsState {
  tick: number;
  rev: number;
  seed: number;
  level: Level;
  lv: NsLevel;
  floors: readonly NsFloor[];
  /** The run's par in ticks (Time is full by then). */
  parTicks: number;
  /** The floor being played (NS_FLOORS when all are cleared). */
  fi: number;
  /** Ticks into the floor. */
  fTick: number;
  pos: number;
  /** The previous tile (the art slides from it), and the tile the player is walking to. */
  from: number;
  target: number;
  battery: number;
  /** Floor beat before which the player can't move (after being seen). */
  frozenUntil: number;
  /** Seen on the current floor. */
  seenHere: number;
  seen: number;
  unseenFloors: number;
  units: number;
  /** The tick each floor was cleared (0 until then). */
  cleared: readonly number[];
  /** The tick the player was last seen (display), and where. */
  lastSeenTick: number;
  lastSeenTile: number;
  steps: number;
  acted: number;
  ended: number;
  finishTick: number;
  /** shiftRev 2: the floor beat the gold was taken on (−1: in place), and the conveyor tile stepped on this beat (−1). */
  takenBeat?: number;
  via?: number;
}

export function nsInit(seed: number, level?: Level | null, rev: number = SHIFT_REV): NsState {
  const name = nsLevelOf(level);
  const lv = nsLevelsFor(rev)[name];
  const floors = [0, 1, 2].map((i) => nsBuildFloor(seed, lv, i));
  const oracleTicks = floors.reduce((s, f) => s + f.oracleBeats * NS_BEAT, 0);
  const parTicks = Math.min(lv.runTicks - 600, Math.trunc((oracleTicks * lv.parPct) / 100));
  const f0 = floors[0]!;
  return {
    tick: 0, rev, seed: seed | 0, level: name, lv, floors, parTicks,
    fi: 0, fTick: 0, pos: f0.start, from: f0.start, target: f0.start, battery: 0, frozenUntil: 0, seenHere: 0, seen: 0,
    unseenFloors: 0, units: 0, cleared: [0, 0, 0], lastSeenTick: -1000, lastSeenTile: -1, steps: 0, acted: 0, ended: 0,
    finishTick: 0,
    ...(rev >= SHIFT_REV_HEIST ? { takenBeat: -1, via: -1 } : {}),
  };
}

/** The current floor's beat (the guards' clock). */
export function nsBeat(s: Pick<NsState, "fTick">): number {
  return Math.trunc(s.fTick / NS_BEAT);
}

/** shiftRev 2: the security's state now (quiet, warming up, live). shiftRev 1 has none. */
export function nsMode(s: NsState): number {
  return s.rev < SHIFT_REV_HEIST || !s.battery ? NS_QUIET : nsModeAt(nsBeat(s) - s.takenBeat!);
}

/** The walk on a beat: rev 2 also waits at shut doors and is carried by conveyors. */
function walkOn(s: NsState, floor: NsFloor, beat: number): void {
  if (s.rev < SHIFT_REV_HEIST) {
    if (beat >= s.frozenUntil && s.target !== s.pos) {
      const next = nsStepToward(floor.grid, s.pos, s.target);
      if (next !== s.pos) {
        s.pos = next;
        s.steps += 1;
      }
    }
    return;
  }
  s.via = -1;
  if (beat < s.frozenUntil) return;
  const to = nsWalkStep(floor, beat, s.battery === 1, s.pos, s.target);
  if (to !== s.pos) s.steps += 1;
  const land = nsCarried(floor, to);
  if (land !== to) {
    s.via = to;
    // Standing on a conveyor as asked: it carries on to its end.
    if (to === s.target) s.target = land;
  }
  s.pos = land;
}

function step(s0: NsState, ev: ArcadeInputEvent | null): NsState {
  if (s0.ended) return s0;
  const s: NsState = { ...s0, tick: s0.tick + 1, fTick: s0.fTick + 1 };
  const floor = s.floors[s.fi]!;
  if (ev && ev.k === NS_INPUT_GO) {
    s.acted = 1;
    const t = nsTile(clampInt(ev.a, 0, NS_COLS - 1), clampInt(ev.b, 0, NS_ROWS - 1));
    if (floor.grid[t] === T_FLOOR) s.target = t;
  }
  if (s.fTick % NS_BEAT === 0) {
    const beat = nsBeat(s);
    s.from = s.pos;
    walkOn(s, floor, beat);
    if (!s.battery && s.pos === floor.battery) {
      s.battery = 1;
      s.units += 1;
      if (s.rev >= SHIFT_REV_HEIST) s.takenBeat = beat;
    }
    if (s.battery && s.pos === floor.exit) {
      s.units += 2;
      if (!s.seenHere) s.unseenFloors += 1;
      const cleared = [...s.cleared];
      cleared[s.fi] = s.tick;
      s.cleared = cleared;
      s.fi += 1;
      if (s.fi >= NS_FLOORS) {
        s.ended = 1;
        s.finishTick = s.tick;
        return s;
      }
      const nf = s.floors[s.fi]!;
      s.fTick = 0;
      s.pos = nf.start;
      s.from = nf.start;
      s.target = nf.start;
      s.battery = 0;
      s.seenHere = 0;
      s.frozenUntil = 0;
      if (s.rev >= SHIFT_REV_HEIST) {
        s.takenBeat = -1;
        s.via = -1;
      }
      return s;
    }
    const mode = nsMode(s);
    const onBelt = s.rev >= SHIFT_REV_HEIST && s.via! >= 0 && nsSeenAt(floor, s.lv, beat, s.via!, mode);
    if (onBelt || nsSeenAt(floor, s.lv, beat, s.pos, mode)) {
      s.seen += 1;
      s.seenHere = 1;
      s.lastSeenTick = s.tick;
      s.lastSeenTile = onBelt ? s.via! : s.pos;
      if (s.rev >= SHIFT_REV_HEIST) {
        s.takenBeat = -1;
        s.via = -1;
      }
      if (s.battery) {
        s.battery = 0;
        s.units -= 1;
      }
      s.pos = floor.start;
      s.from = floor.start;
      s.target = floor.start;
      s.frozenUntil = beat + NS_FREEZE_BEATS;
    }
  }
  if (s.tick >= s.lv.runTicks) s.ended = 1;
  return s;
}

/** The step, exported for checks, the oracle and the bots (pure: returns a new state, never changes its input). */
export const nsStep = step;

/* ================================ Scoring ================================ */

export function nightshiftStdParts(s: NsState): StdPart[] {
  const clearedAll = s.fi >= NS_FLOORS;
  const none = s.lv.nonePct ? Math.trunc((s.parTicks * s.lv.nonePct) / s.lv.parPct) : s.lv.runTicks;
  const time = clearedAll ? stdSpeedInt(NS_TIME_MAX, none - s.finishTick, none - s.parTicks, 0) : 0;
  const unseen = Math.min(NS_UNSEEN_MAX, s.unseenFloors * NS_UNSEEN_FLOOR + (clearedAll && s.unseenFloors === NS_FLOORS ? NS_UNSEEN_ALL : 0));
  if (s.rev >= SHIFT_REV_HEIST) {
    const spec = nightshiftStdSpec(s.rev);
    const t = (ticks: number) => `${Math.trunc(ticks / 60)}.${Math.trunc(((ticks % 60) * 10) / 60)} s`;
    const out = Math.min(s.fi, NS_FLOORS);
    const bars = out + (s.battery && out < NS_FLOORS ? 1 : 0);
    return [
      stdPart(spec, "core", stdLine(NS_CORE_MAX, s.units, NS_CORE_UNITS), `${bars} of ${NS_FLOORS} bars, ${out} of ${NS_FLOORS} escapes`),
      stdPart(spec, "time", time, clearedAll ? `out in ${t(s.finishTick)} (target ${t(s.parTicks)})` : "not out in time"),
      stdPart(spec, "unseen", unseen, clearedAll && s.unseenFloors === NS_FLOORS ? "a perfect heist" : `${s.unseenFloors} of ${NS_FLOORS} floors unseen`),
    ];
  }
  const secs = (ticks: number) => `${Math.trunc(ticks / 60)}.${Math.trunc(((ticks % 60) * 10) / 60)} s`;
  return [
    stdPart(NIGHTSHIFT_STD_SPEC, "core", stdLine(NS_CORE_MAX, s.units, NS_CORE_UNITS), `${Math.min(s.fi, NS_FLOORS)} of ${NS_FLOORS} floors cleared`),
    stdPart(NIGHTSHIFT_STD_SPEC, "time", time, clearedAll ? `cleared in ${secs(s.finishTick)} (par ${secs(s.parTicks)})` : "not cleared"),
    stdPart(NIGHTSHIFT_STD_SPEC, "unseen", unseen, s.seen ? `seen ${s.seen} time${s.seen === 1 ? "" : "s"}` : "never seen"),
  ];
}

export function nightshiftScore(s: NsState): number {
  return stdScore(nightshiftStdParts(s), Boolean(s.acted));
}

export function nightshiftPartsSum(s: NsState): number {
  return stdSum(nightshiftStdParts(s));
}

/* ================================ Checkpoints and the game ================================ */

export const NS_CHECKPOINT_INTERVAL = 300;
export const NS_CHECKPOINT_KEYS = ["tick", "units", "checksum"] as const;
export interface NsCheckpoint {
  tick: number;
  units: number;
  checksum: number;
}

export function nsCheckpoint(s: NsState): NsCheckpoint {
  const flat = [
    s.tick, s.seed, s.fi, s.fTick, s.pos, s.from, s.target, s.battery, s.frozenUntil, s.seenHere, s.seen, s.unseenFloors, s.units,
    s.cleared[0]!, s.cleared[1]!, s.cleared[2]!, s.steps, s.acted, s.ended, s.finishTick, s.parTicks, s.lv.guardBeats, s.lv.reach,
  ];
  if (s.rev >= SHIFT_REV_HEIST) flat.push(s.rev, s.takenBeat!, s.via!);
  return { tick: s.tick, units: s.units, checksum: hashInts(flat) };
}

export const NS_INPUT_RANGES = [inputRange(NS_INPUT_GO, [0, NS_COLS - 1], [0, NS_ROWS - 1])] as const;

const games = new Map<string, ArcadeGame<NsState, ArcadeInputEvent | null>>();

/** The game at a level (Normal when none) on a stamp (none: 1): init builds that level's three floors from the seed. */
export function nightshiftGameFor(level?: Level | null, rev?: number | null): ArcadeGame<NsState, ArcadeInputEvent | null> {
  const name = nsLevelOf(level);
  const on = rev ?? SHIFT_REV;
  let g = games.get(`${name}|${on}`);
  if (!g) {
    g = {
      key: "nightshift",
      runTicks: NS_LEVELS[name].runTicks,
      init: (seed) => nsInit(seed, name, on),
      step,
      isOver: (state) => state.ended !== 0,
      score: nightshiftScore,
      draw: () => {},
      inputRanges: NS_INPUT_RANGES,
    };
    games.set(`${name}|${on}`, g);
  }
  return g;
}

export const nightshiftGame = nightshiftGameFor("normal");

/* ================================ The oracle's tap (intro still, oracle script) ================================ */

const proofs = new WeakMap<NsFloor, number[]>();

/**
 * The oracle's input for the tick after `s`: on a beat's tick, a tap on the tile the floor's proof stands on at that beat
 * (the proof from the floor's start at beat 0). Used by the intro still and scripts/nightshift-oracle.ts; never by the sim.
 */
export function nsOracleTap(s: NsState): ArcadeInputEvent | null {
  if (s.ended || (s.fTick + 1) % NS_BEAT !== 0) return null;
  const floor = s.floors[s.fi]!;
  let path = proofs.get(floor);
  if (!path) {
    path = (s.rev >= SHIFT_REV_HEIST ? nsHeistPath(floor, s.lv) : nsOracleFloor(floor, s.lv)) ?? [];
    proofs.set(floor, path);
  }
  const tile = path[(s.fTick + 1) / NS_BEAT - 1];
  if (tile === undefined || tile === s.target) return null;
  return { t: s.tick + 1, k: NS_INPUT_GO, a: nsCol(tile), b: nsRow(tile), c: 0, d: 0 };
}
