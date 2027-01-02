/**
 * Tilt — a rotating disc maze. Dragging (k = 7, a = x, c = touch id) turns the
 * maze 0.5° per px; gravity always points down the screen, so in the maze's own
 * frame it is rotated by the maze angle. The ball moves on the maze's square
 * cell grid with per-axis wall stops (integer maths). Out through the exit gap
 * brings the next, larger maze; a red pit ends the run.
 */

import {
  clampInt,
  finishScore,
  inputRange,
  rngBelow,
  TICKS_PER_SECOND,
  type ArcadeGame,
  type ArcadeInputEvent,
  type CanvasSize,
  type InputRange,
} from "./engine";
import { stdFinal, stdLine } from "./arcadeStandard";
import { stepPlates, TILT_PLATE, tiltDishOffset, tiltDishPull, tiltPlateBandParts, tiltPlatesGame, TILT_REV_TIMED } from "./tiltPlates";
import { icos, isin, TRIG_ONE } from "./trig";
import { speedBonusCurve } from "../duel/speedPar";
import { bandStrictGame, bandStrict, bandRetarget, bandTargetGame, bandCurveOf, bandCurve, bandInit, bandPoints, bandScoreOf, bandStep, bandTotal, BAND_FINISH_BONUS, type BandFields, type BandParts } from "./scoreBands";

/* ============================== Constants ============================== */

const FP = 256;
/** Everything is 1.2× the original layout; the world is sized so the disc fills the width with 16 px gutters. */
export const TILT_WORLD_W = 440;
export const TILT_WORLD_H = 470;
export const TILT_RUN_TICKS = 90 * TICKS_PER_SECOND;
export const TILT_INPUT_DRAG = 7;
const CX = 220;
const CY = 254;
export const TILT_DISC_R = 204;
const INNER = 360;
const INSIDE_R = 180;
/** 0.5° in angle units (65536 per turn). */
const ANG_PER_PX = 91;
const GRAVITY = 58;
export { GRAVITY as TILT_GRAVITY };
const SPEED_CAP = Math.trunc(3.6 * FP);
export const TILT_MAX_MAZES = 4;
/** Grid sizes per level: about 1.5× the wall segments of the previous layout (OLD_SIZES). */
const SIZES = [9, 11, 11, 13, 13, 16, 16, 16, 16, 16];
const OLD_SIZES = [7, 9, 9, 11, 11, 13, 13, 13, 13, 13];
const MAZE_POINTS = 30;

export const TILT_INPUT_RANGES: readonly InputRange[] = [
  inputRange(TILT_INPUT_DRAG, [0, TILT_WORLD_W], [0, 0], [0, 255]),
];

/* ================================= Mazes ================================ */

/** Directions: 0 right, 1 down, 2 left, 3 up. */
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

export interface Maze {
  n: number;
  /** Cell size in FP. */
  cs: number;
  inside: number[];
  /** Wall on the right of / below each cell. */
  wallR: number[];
  wallD: number[];
  pits: number[];
  start: number;
  exit: number;
  exitDir: number;
  /** Ball radius in FP: 70% of the previous layout's ball. */
  br: number;
  /** From maze 2: the chaser's crevice cell, the gated side out of it, and the padlock cell (or -1). */
  crevice: number;
  gateDir: number;
  lock: number;
  /** tiltRev 2 only: bonus-star cells (dead-end detours off every route). */
  stars?: number[];
  /** tiltRev 2, maze 3 on: the amber marble's start cell and its own exit (cup) side; -1 when one marble. */
  start2?: number;
  exit2?: number;
  exitDir2?: number;
  /**
   * tiltRev 4 only: each star's exact point (x, y in FP, the maze frame), flattened.
   * Stars there sit at the mouth of a black hole beside a route; `stars` keeps the cell each point is in.
   */
  starXY?: number[];
  /** tiltRev 8 only: key cells, gates (cell, dir per key, flattened), ice per cell (0/1) and quick-star cells. */
  keys?: number[];
  gates?: number[];
  ice?: number[];
  quick?: number[];
  /** tiltRev 8 only: the maze's par (ticks from its start) and each quick star's window (ticks from its start). */
  par?: number;
  quickAt?: number[];
  /** tiltRev 12 only: how near (FP, each axis) a rolling marble's centre must come to a key's cell centre to take it (cs / 3 on older stamps). */
  keyReach?: number;
  /** tiltRev 15 only: the pressure plates' cells. Plate k's gate is gate (keys + k) of `gates`. */
  plates?: number[];
}

function buildMaze(level: number, draw: (n: number) => number): Maze {
  const n = SIZES[Math.min(level, SIZES.length - 1)]!;
  const csPx = Math.trunc(INNER / n);
  const cs = csPx * FP;
  const half = Math.trunc((n * csPx) / 2);
  const lim = INSIDE_R - Math.trunc(csPx / 2);
  const inside: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i * csPx + Math.trunc(csPx / 2) - half;
      const y = j * csPx + Math.trunc(csPx / 2) - half;
      inside.push(x * x + y * y <= lim * lim ? 1 : 0);
    }
  const wallR = new Array<number>(n * n).fill(1);
  const wallD = new Array<number>(n * n).fill(1);
  const inCell = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && inside[j * n + i] === 1;
  const mid = Math.trunc(n / 2);
  const start = mid * n + mid;
  // Iterative depth-first carve.
  const seen = new Array<number>(n * n).fill(0);
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const c = stack[stack.length - 1]!;
    const ci = c % n;
    const cj = Math.trunc(c / n);
    const options: number[] = [];
    for (let d = 0; d < 4; d++) {
      const ni = ci + DX[d]!;
      const nj = cj + DY[d]!;
      if (inCell(ni, nj) && !seen[nj * n + ni]) options.push(d);
    }
    if (!options.length) {
      stack.pop();
      continue;
    }
    const d = options[draw(options.length)]!;
    const nc = (cj + DY[d]!) * n + ci + DX[d]!;
    if (d === 0) wallR[c] = 0;
    else if (d === 1) wallD[c] = 0;
    else if (d === 2) wallR[nc] = 0;
    else wallD[nc] = 0;
    seen[nc] = 1;
    stack.push(nc);
  }
  // Distances and parents from the start.
  const dist = new Array<number>(n * n).fill(-1);
  const parent = new Array<number>(n * n).fill(-1);
  dist[start] = 0;
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q]!;
    for (let d = 0; d < 4; d++) {
      const nc = openNeighbour(n, inside, wallR, wallD, c, d);
      if (nc >= 0 && dist[nc]! < 0) {
        dist[nc] = dist[c]! + 1;
        parent[nc] = c;
        queue.push(nc);
      }
    }
  }
  // Rim cells with an outward side.
  const rim: { c: number; d: number }[] = [];
  for (let c = 0; c < n * n; c++) {
    if (!inside[c]) continue;
    for (let d = 0; d < 4; d++) {
      if (!inCell((c % n) + DX[d]!, Math.trunc(c / n) + DY[d]!)) {
        rim.push({ c, d });
        break;
      }
    }
  }
  let far = rim[0]!;
  for (const r of rim) if (dist[r.c]! > dist[far.c]!) far = r;
  const path = new Set<number>();
  for (let c = far.c; c >= 0; c = parent[c]!) path.add(c);
  const pits: number[] = [];
  const route: number[] = [];
  for (let c = far.c; c >= 0; c = parent[c]!) route.unshift(c);
  let crevice = -1;
  let gateDir = -1;
  let lock = -1;
  const ends: number[] = [];
  if (level >= 1) {
    for (let c = 0; c < n * n; c++) {
      if (!inside[c] || path.has(c) || dist[c]! < 3) continue;
      let open = 0;
      for (let d = 0; d < 4; d++) if (openNeighbour(n, inside, wallR, wallD, c, d) >= 0) open += 1;
      if (open === 1) ends.push(c);
    }
  }
  if (level >= 2 && ends.length > 0) {
    // Crevice: the dead end whose branch leaves the route earliest past its first third,
    // nearest the route; the padlock sits two route cells past that junction.
    let best = -1;
    let bestScore = Infinity;
    let bestLock = -1;
    for (const e of ends) {
      let c = e;
      let hops = 0;
      while (!path.has(c) && c >= 0) {
        c = parent[c]!;
        hops += 1;
      }
      const at = route.indexOf(c);
      if (at < Math.trunc(route.length / 3) || at + 2 >= route.length - 1) continue;
      const score = hops * 1000 + at;
      if (score < bestScore) {
        bestScore = score;
        best = e;
        bestLock = route[at + 2]!;
      }
    }
    if (best >= 0) {
      crevice = best;
      ends.splice(ends.indexOf(best), 1);
      for (let d = 0; d < 4; d++) if (openNeighbour(n, inside, wallR, wallD, best, d) >= 0) gateDir = d;
      lock = bestLock;
    }
  }
  if (level >= 1) {
    const count = Math.min(ends.length, Math.min(level, 4));
    for (let k = 0; k < count; k++) pits.push(ends.splice(draw(ends.length), 1)[0]!);
  }
  const oldCs = Math.trunc(INNER / OLD_SIZES[Math.min(level, OLD_SIZES.length - 1)]!) * FP;
  const br = Math.min(Math.trunc((oldCs * 21) / 100), Math.trunc((cs * 4) / 10));
  return { n, cs, inside, wallR, wallD, pits, start, exit: far.c, exitDir: far.d, br, crevice, gateDir, lock };
}

function openNeighbour(n: number, inside: number[], wallR: number[], wallD: number[], c: number, d: number): number {
  const i = (c % n) + DX[d]!;
  const j = Math.trunc(c / n) + DY[d]!;
  if (i < 0 || j < 0 || i >= n || j >= n) return -1;
  const nc = j * n + i;
  if (!inside[nc]) return -1;
  const wall = d === 0 ? wallR[c] : d === 1 ? wallD[c] : d === 2 ? wallR[nc] : wallD[nc];
  return wall ? -1 : nc;
}

function canPass(m: Maze, c: number, d: number, gateShut = false, which = 0): boolean {
  if (gateShut && m.crevice >= 0) {
    const nb = cellStep(m, m.crevice, m.gateDir);
    if ((c === m.crevice && d === m.gateDir) || (c === nb && d === (m.gateDir + 2) % 4)) return false;
  }
  const i = (c % m.n) + DX[d]!;
  const j = Math.trunc(c / m.n) + DY[d]!;
  const outside = i < 0 || j < 0 || i >= m.n || j >= m.n || !m.inside[j * m.n + i];
  // Each marble leaves only through its own cup's exit (the amber one, which = 1, through exit2).
  if (outside) return which === 1 ? c === m.exit2 && d === m.exitDir2 : c === m.exit && d === m.exitDir;
  return openNeighbour(m.n, m.inside, m.wallR, m.wallD, c, d) >= 0;
}

function cellStep(m: Maze, c: number, d: number): number {
  return (Math.trunc(c / m.n) + DY[d]!) * m.n + (c % m.n) + DX[d]!;
}

/* ================================ State ================================ */

export interface TiltChaser {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface TiltState extends BandFields {
  tick: number;
  rng: number;
  level: number;
  mazes: number;
  angle: number;
  /** Ball position in the maze frame, FP, origin at the grid's top-left. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  lastA: number;
  lastC: number;
  /** The red chaser in this maze (null when none or gone), and whether its gate is open. */
  chaser: TiltChaser | null;
  gate: number;
  caught: number;
  ended: number;
  endedTick: number;
  list: Maze[];
  /** tiltRev 2 only (absent on stored original rounds). */
  rev?: number;
  /** The blue marble is in its cup (two-marble mazes); the amber marble (null when none) and whether it is in its cup. */
  aHome?: number;
  b?: TiltChaser | null;
  bHome?: number;
  /** Bonus stars collected over the run, and this maze's star flags. */
  stars?: number;
  starGot?: number[];
  /** Tick the last star was taken (render only reads it). */
  starTick?: number;
  /** Marbles that reached their own cup (both colours, every maze). */
  cupped?: number;
  /** tiltRev 3 (score bands) only: best progress towards the exit(s) in the maze being played (0–29) and which maze that was. */
  prog?: number;
  progMaze?: number;
  /** tiltRev 4 only (Tuning C): 1 = mazes decorated by decorateV4. Absent on every earlier round. */
  tunec?: number;
  /** tiltRev 8 only (the expansion): 1. Keys taken in this maze (bit per key), quick stars taken in this maze, the tick the maze began. */
  xp?: number;
  /** tiltRev 9 only: tiltRev 8's play scored on the lifted curves (TILT_V9_*); not in the checkpoint checksum. */
  lift?: number;
  /** tiltRev 10 only (the arcade scoring standard): 1. Four mazes, scored by tiltStdParts; in the checkpoint checksum. */
  std?: number;
  /**
   * tiltRev 11 only (3 Nov 2026): 1. tiltRev 10's mazes with no gold stars, scored on par times and a clean run
   * (tiltParParts); with the counters below, in the checkpoint checksum.
   */
  parClean?: number;
  /** tiltRev 12 only (3 Nov 2026): 1. tiltRev 11's mazes and rules with bigger marbles and keys (TILT_B_*); in the checkpoint checksum. */
  big?: number;
  /**
   * tiltRev 13 Normal only (22 Nov 2026, the scoring review's I8): 1. tiltRev 12's first three mazes (the tight fourth
   * dropped), the parts over three, speed full by TILT_T_SPEED_FULL_S. In the checkpoint checksum, after `big`.
   */
  three?: number;
  /**
   * D6's levels on tiltRev 13 (23 Nov 2026): 1 on a level state built from TILT_LEVELS_V13 (its own streams, marbles,
   * holes, par and speed line); absent on every other state. In the checkpoint checksum after the level's code.
   */
  lv13?: number;
  /**
   * tiltRev 14 only (the Strategy redesign build, 18 Dec 2026): 1. The disc leans on two axes instead of turning; `lx` and
   * `ly` are the lean (−TILT_LEAN_R..TILT_LEAN_R each, inside the pad's circle). In the checkpoint checksum, last.
   */
  lean?: number;
  lx?: number;
  ly?: number;
  /**
   * tiltRev 15 only (22 Dec 2026; tiltPlates.ts): 1. In the maze being played, the plate gates locked open and the plates
   * with a marble in their dish (a bit each), and the tick a gate last locked (render only). In the checksum, last.
   */
  plate?: number;
  plateLock?: number;
  plateDown?: number;
  plateTick?: number;
  /** tiltRev 16 only (2 Jan 2027; tiltPlates.ts): the level whose maze times the run pays by. */
  timed?: TiltLevel | "normal";
  /**
   * Levels (stage 3, 15 Nov 2026; tiltRev 12 only): the level a non-Normal round was dealt at, whose mazes, pars and
   * speed line (TILT_LEVELS) it plays; absent on every Normal round. In the checkpoint checksum.
   */
  lvl?: TiltLevel;
  /** tiltRev 11: mazes finished within their par, and the mazes finished before the run's first fall (absent until a fall). */
  parsMet?: number;
  cleanTo?: number;
  /** tiltRev 11: each finished maze's time (ticks from its start to both marbles home); the reveal and tools read it. */
  mazeTicks?: number[];
  keysGot?: number;
  quickGot?: number[];
  mazeAt?: number;
  /** tiltRev 8: quick-star points so far, quick stars taken over the run, and the last key / quick star tick (render only reads them). */
  quickPts?: number;
  quickTaken?: number;
  /** tiltRev 8: keys taken over the run. */
  keysTaken?: number;
  keyTick?: number;
  quickTick?: number;
  /** tiltRev 8: falls into black holes, the last fall's tick, each marble's hold after a fall, and the finished mazes' pace points. */
  falls?: number;
  fallTick?: number;
  holdA?: number;
  holdB?: number;
  pace?: number;
}

const cache = new Map<number, { list: Maze[]; rng: number }>();

function startPos(m: Maze) {
  return {
    x: (m.start % m.n) * m.cs + Math.trunc(m.cs / 2),
    y: Math.trunc(m.start / m.n) * m.cs + Math.trunc(m.cs / 2),
  };
}

function cellCentre(m: Maze, c: number) {
  return { x: (c % m.n) * m.cs + Math.trunc(m.cs / 2), y: Math.trunc(c / m.n) * m.cs + Math.trunc(m.cs / 2) };
}

function chaserFor(m: Maze): TiltChaser | null {
  if (m.crevice < 0) return null;
  return { ...cellCentre(m, m.crevice), vx: 0, vy: 0 };
}

/** One tick of tilt physics with per-axis wall stops; returns the body's cell afterwards. */
function moveBody(m: Maze, b: { x: number; y: number; vx: number; vy: number }, angle: number, gateShut: boolean, which = 0): number {
  const r = m.br;
  b.vx += Math.trunc((GRAVITY * isin(angle)) / TRIG_ONE);
  b.vy += Math.trunc((GRAVITY * icos(angle)) / TRIG_ONE);
  b.vx = clampInt(b.vx - Math.trunc(b.vx / 64), -SPEED_CAP, SPEED_CAP);
  b.vy = clampInt(b.vy - Math.trunc(b.vy / 64), -SPEED_CAP, SPEED_CAP);
  let c = cellOf(m, b.x, b.y);
  if (c >= 0) {
    const i = c % m.n;
    let nx = b.x + b.vx;
    if (b.vx > 0 && nx + r > (i + 1) * m.cs && !canPass(m, c, 0, gateShut, which)) {
      nx = (i + 1) * m.cs - r;
      b.vx = 0;
    } else if (b.vx < 0 && nx - r < i * m.cs && !canPass(m, c, 2, gateShut, which)) {
      nx = i * m.cs + r;
      b.vx = 0;
    }
    b.x = nx;
  } else b.x += b.vx;
  c = cellOf(m, b.x, b.y);
  if (c >= 0) {
    const j = Math.trunc(c / m.n);
    let ny = b.y + b.vy;
    if (b.vy > 0 && ny + r > (j + 1) * m.cs && !canPass(m, c, 1, gateShut, which)) {
      ny = (j + 1) * m.cs - r;
      b.vy = 0;
    } else if (b.vy < 0 && ny - r < j * m.cs && !canPass(m, c, 3, gateShut, which)) {
      ny = j * m.cs + r;
      b.vy = 0;
    }
    b.y = ny;
  } else b.y += b.vy;
  return cellOf(m, b.x, b.y);
}

function inPit(m: Maze, c: number, x: number, y: number): boolean {
  if (!m.pits.includes(c)) return false;
  const p = cellCentre(m, c);
  const q = Math.trunc(m.cs / 4);
  return Math.abs(x - p.x) < q && Math.abs(y - p.y) < q;
}

function init(seed: number): TiltState {
  let built = cache.get(seed | 0);
  if (!built) {
    let rng = seed | 0;
    const draw = (bound: number) => {
      const r = rngBelow(rng, bound);
      rng = r.state;
      return r.value;
    };
    const list: Maze[] = [];
    // The former level 1 was retired; begin at its level-2 difficulty and
    // continue the same progression beyond the old tenth maze.
    for (let l = 0; l < TILT_MAX_MAZES; l++) list.push(buildMaze(l + 1, draw));
    built = { list, rng };
    if (cache.size > 16) cache.clear();
    cache.set(seed | 0, built);
  }
  const pos = startPos(built.list[0]!);
  return {
    tick: 0,
    rng: built.rng,
    level: 0,
    mazes: 0,
    angle: 0,
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    lastA: 0,
    lastC: -1,
    chaser: chaserFor(built.list[0]!),
    gate: 0,
    caught: 0,
    ended: 0,
    endedTick: 0,
    list: built.list,
  };
}

function isOver(state: TiltState): boolean {
  return state.ended !== 0;
}

function cellOf(m: Maze, x: number, y: number): number {
  const i = Math.floor(x / m.cs);
  const j = Math.floor(y / m.cs);
  if (i < 0 || j < 0 || i >= m.n || j >= m.n) return -1;
  return m.inside[j * m.n + i] ? j * m.n + i : -1;
}

function step(state: TiltState, input: ArcadeInputEvent | null): TiltState {
  if (isOver(state)) return state;
  const tick = state.tick + 1;
  const s: TiltState = { ...state, tick };
  if (input !== null && input.k === TILT_INPUT_DRAG) {
    if (input.c !== s.lastC) s.lastC = input.c;
    else s.angle = (s.angle + (input.a - s.lastA) * ANG_PER_PX) & 65535;
    s.lastA = input.a;
  }
  const m = s.list[s.level]!;
  const gateShut = s.gate === 0;
  const ball = { x: s.x, y: s.y, vx: s.vx, vy: s.vy };
  moveBody(m, ball, s.angle, gateShut);
  s.x = ball.x;
  s.y = ball.y;
  s.vx = ball.vx;
  s.vy = ball.vy;
  if (s.chaser && s.gate) {
    const ch = { ...s.chaser };
    const cc = moveBody(m, ch, s.angle, false);
    s.chaser = cc < 0 || inPit(m, cc, ch.x, ch.y) ? null : ch;
  }

  const now = cellOf(m, s.x, s.y);
  if (now < 0) {
    // Only the exit leads out of the grid.
    s.mazes += 1;
    if (s.mazes >= TILT_MAX_MAZES) {
      s.ended = 1;
      s.endedTick = tick;
      return s;
    }
    s.level += 1;
    const pos = startPos(s.list[s.level]!);
    s.x = pos.x;
    s.y = pos.y;
    s.vx = 0;
    s.vy = 0;
    s.chaser = chaserFor(s.list[s.level]!);
    s.gate = 0;
    return endAtTime(s, tick);
  } else if (inPit(m, now, s.x, s.y)) {
    s.ended = 2;
    s.endedTick = tick;
    return s;
  }
  if (now === m.lock && s.gate === 0) s.gate = 1;
  if (s.chaser) {
    const dx = s.chaser.x - s.x;
    const dy = s.chaser.y - s.y;
    const reach = 2 * m.br;
    if (Math.abs(dx) < reach && Math.abs(dy) < reach && (dx / 16) ** 2 + (dy / 16) ** 2 < (reach / 16) ** 2) {
      s.caught = 1;
      s.ended = 2;
      s.endedTick = tick;
      return s;
    }
  }
  return endAtTime(s, tick);
}

function endAtTime(s: TiltState, tick: number): TiltState {
  if (tick >= TILT_RUN_TICKS) {
    s.ended = 1;
    s.endedTick = tick;
  }
  return s;
}

/** 30 per maze; all four = 130 + round(20 × ticks left ÷ run). */
function score(state: TiltState): number {
  if (state.mazes >= TILT_MAX_MAZES) return finishScore(TILT_RUN_TICKS, state.endedTick);
  return clampInt(MAZE_POINTS * state.mazes, 0, 130);
}

export function tiltExtra(s: TiltState) {
  // Every revision's state lists its own mazes (4 originally, 3 on tiltRev 8 and 9, 4 on tiltRev 10).
  const all = s.list.length;
  return {
    mazes: s.mazes,
    survived: s.ended !== 2,
    survivedSeconds: s.tick / 60,
    caught: s.caught === 1,
    secondsLeft: s.mazes >= all ? Math.max(0, TILT_RUN_TICKS - s.endedTick) / 60 : 0,
    stars: s.stars ?? 0,
    totalStars: tiltTotalStars(s),
    // tiltRev 8 only (0 on older rounds): quick stars taken and on offer, falls, and the paid skill points.
    quickStars: s.quickTaken ?? 0,
    totalQuick: tiltTotalQuick(s),
    falls: s.falls ?? 0,
    skillPoints: s.xp && !s.std ? tiltSkillPaid(s) : 0,
    // tiltRev 11 only (absent on every older round): mazes finished within par, and finished before the first fall.
    ...(s.parClean ? { parsMet: clampInt(s.parsMet ?? 0, 0, s.mazes), cleanMazes: clampInt(s.cleanTo ?? s.mazes, 0, s.mazes) } : {}),
  };
}

/* ============================= Checkpoints ============================= */

export const TILT_CHECKPOINT_INTERVAL = 300;
export const TILT_CHECKPOINT_KEYS = [
  "tick",
  "level",
  "mazes",
  "angle",
  "x",
  "y",
  "vx",
  "vy",
  "gate",
  "chaser",
  "ended",
  "rng",
  "checksum",
] as const;

export interface TiltCheckpoint {
  tick: number;
  level: number;
  mazes: number;
  angle: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gate: number;
  chaser: number;
  ended: number;
  rng: number;
  checksum: number;
}

export function tiltCheckpoint(state: TiltState): TiltCheckpoint {
  const snap = {
    tick: state.tick,
    level: state.level,
    mazes: state.mazes,
    angle: state.angle,
    x: state.x,
    y: state.y,
    vx: state.vx,
    vy: state.vy,
    gate: state.gate,
    chaser: state.chaser ? (state.chaser.x ^ Math.imul(state.chaser.y, 31)) | 0 : 0,
    ended: state.ended,
    rng: state.rng | 0,
  };
  let checksum = 0x811c9dc5;
  const values = Object.values(snap);
  // tiltRev 2: the amber marble, cups and stars fold into the checksum; encoded fields are unchanged.
  if (state.rev === TILT_REV) values.push(state.b ? (state.b.x ^ Math.imul(state.b.y, 31)) | 0 : 0, state.aHome ?? 0, state.bHome ?? 0, state.stars ?? 0);
  // tiltRev 4 adds its marker last.
  if (state.tunec) values.push(state.tunec);
  // tiltRev 8 adds its marker, keys, quick stars and maze start last.
  if (state.xp) values.push(state.xp, state.keysGot ?? 0, state.quickPts ?? 0, state.quickTaken ?? 0, state.mazeAt ?? 0, state.keysTaken ?? 0, state.falls ?? 0, state.pace ?? 0, state.holdA ?? 0, state.holdB ?? 0);
  // tiltRev 10 adds its marker last.
  if (state.std) values.push(state.std);
  // tiltRev 11 adds its marker and counters after that, so every tiltRev 10 checksum is unchanged.
  if (state.parClean) values.push(state.parClean, state.parsMet ?? 0, state.cleanTo ?? -1);
  // tiltRev 12 adds its marker last, so every tiltRev 11 checksum is unchanged.
  if (state.big) values.push(state.big);
  // tiltRev 13's Normal adds its marker after that, so every tiltRev 12 checksum is unchanged.
  if (state.three) values.push(13);
  // A level's run (stage 3) adds its level last, so every Normal checksum is unchanged.
  if (state.lvl) values.push(TILT_LEVEL_CODE[state.lvl]);
  if (state.lv13) values.push(1300);
  // tiltRev 14 adds its marker and lean last, so every tiltRev 13 checksum is unchanged.
  if (state.lean) values.push(1400, state.lx ?? 0, state.ly ?? 0);
  // tiltRev 15 adds its marker and plates last, so every tiltRev 14 checksum is unchanged.
  if (state.plate) values.push(1500, state.plateLock ?? 0, state.plateDown ?? 0);
  for (const value of values) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snap, checksum };
}

/* =============================== Drawing =============================== */

export const TILT_BG = "#07070D";
export const TILT_GOLD = "#F5B82E";
export const TILT_TEAL = "#2EC4B6";
export const TILT_RED = "#FF4D5E";

function edge(ctx: CanvasRenderingContext2D, m: Maze, c: number, d: number, o: number) {
  const cs = m.cs / FP;
  const x = (c % m.n) * cs - o;
  const y = Math.trunc(c / m.n) * cs - o;
  if (d === 0) {
    ctx.moveTo(x + cs, y);
    ctx.lineTo(x + cs, y + cs);
  } else if (d === 1) {
    ctx.moveTo(x, y + cs);
    ctx.lineTo(x + cs, y + cs);
  } else if (d === 2) {
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + cs);
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + cs, y);
  }
}

function draw(ctx: CanvasRenderingContext2D, state: TiltState, size: CanvasSize): void {
  const scale = Math.min(size.width / TILT_WORLD_W, size.height / TILT_WORLD_H);
  const ox = (size.width - TILT_WORLD_W * scale) / 2;
  const oy = (size.height - TILT_WORLD_H * scale) / 2;
  ctx.save();
  ctx.fillStyle = TILT_BG;
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "600 16px ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.fillText(`Maze ${Math.min(TILT_MAX_MAZES, state.mazes + 1)} / ${TILT_MAX_MAZES}`, 14, 26);

  const m = state.list[Math.min(state.level, state.list.length - 1)]!;
  const cs = m.cs / FP;
  const o = (m.n * cs) / 2;
  ctx.translate(CX, CY);
  // Screen = rotate(angle) · maze; the sim turns gravity into the maze frame by the same angle.
  ctx.beginPath();
  ctx.arc(0, 0, TILT_DISC_R + 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate((state.angle / 65536) * Math.PI * 2);
  ctx.fillStyle = "#11111B";
  ctx.beginPath();
  ctx.arc(0, 0, TILT_DISC_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = TILT_GOLD;
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.5;
  ctx.stroke();
  ctx.globalAlpha = 1;

  for (const p of m.pits) {
    ctx.fillStyle = TILT_RED;
    ctx.beginPath();
    const x = (p % m.n) * cs + cs / 2 - o;
    const y = Math.trunc(p / m.n) * cs + cs / 2 - o;
    const radius = cs * 0.28; // Small six-pointed fixed spike; collision is unchanged.
    for (let point = 0; point < 12; point++) {
      const r = point % 2 === 0 ? radius : radius * 0.4;
      const angle = point * Math.PI / 6 - Math.PI / 2;
      const sx = x + Math.cos(angle) * r;
      const sy = y + Math.sin(angle) * r;
      if (point === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = TILT_GOLD;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let c = 0; c < m.n * m.n; c++) {
    if (!m.inside[c]) continue;
    for (let d = 0; d < 4; d++) {
      if (c === m.exit && d === m.exitDir) continue;
      if (c === m.exit2 && d === m.exitDir2) continue;
      const open = openNeighbour(m.n, m.inside, m.wallR, m.wallD, c, d) >= 0;
      if (open) continue;
      const i = (c % m.n) + DX[d]!;
      const j = Math.trunc(c / m.n) + DY[d]!;
      const neighbourInside = i >= 0 && j >= 0 && i < m.n && j < m.n && m.inside[j * m.n + i] === 1;
      // Shared walls are drawn once, from the right/down side.
      if (neighbourInside && d >= 2) continue;
      edge(ctx, m, c, d, o);
    }
  }
  ctx.stroke();
  ctx.strokeStyle = TILT_TEAL;
  ctx.lineWidth = 6;
  ctx.beginPath();
  edge(ctx, m, m.exit, m.exitDir, o);
  ctx.stroke();

  if (m.crevice >= 0) {
    // Silver gate across the crevice mouth until the padlock is passed.
    if (state.gate === 0) {
      ctx.strokeStyle = "#C9CED6";
      ctx.lineWidth = 5;
      ctx.beginPath();
      edge(ctx, m, m.crevice, m.gateDir, o);
      ctx.stroke();
      const lx = (m.lock % m.n) * cs + cs / 2 - o;
      const ly = Math.trunc(m.lock / m.n) * cs + cs / 2 - o;
      const w = Math.max(6, cs * 0.34);
      ctx.strokeStyle = "#C9CED6";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lx, ly - w * 0.25, w * 0.32, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#C9CED6";
      ctx.fillRect(lx - w / 2, ly - w * 0.25, w, w * 0.7);
    }
    if (state.chaser) {
      ctx.fillStyle = TILT_RED;
      ctx.beginPath();
      ctx.arc(state.chaser.x / FP - o, state.chaser.y / FP - o, m.br / FP, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const bx = state.x / FP - o;
  const by = state.y / FP - o;
  const r = m.br / FP;
  ctx.fillStyle = TILT_GOLD;
  for (let k = 3; k >= 1; k--) {
    ctx.globalAlpha = 0.1 * (4 - k);
    ctx.beginPath();
    ctx.arc(bx - (state.vx / FP) * k * 2, by - (state.vy / FP) * k * 2, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = state.ended === 2 ? TILT_RED : TILT_GOLD;
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const tiltGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = {
  key: "tilt",
  runTicks: TILT_RUN_TICKS,
  init,
  step: bandStep(step),
  isOver,
  score: bandScoreOf(score, scoreBand),
  draw,
  inputRanges: TILT_INPUT_RANGES,
};

/* ====================== tiltRev 2: stars and two marbles ====================== */

/**
 * Stored as puzzle.tiltRev. The same seeded mazes as the original, then (from
 * its own PRNG stream) two bonus stars per maze in dead-end detours off every
 * route, and from maze 3 an amber marble with its own amber cup at a second
 * exit: each marble leaves only through its own cup, and the maze is done when
 * both are in. The red chaser stays in maze 2 only. Unstamped rounds keep the
 * original rules and score.
 */
export const TILT_REV = 2;
export const TILT_STARS_PER_MAZE = 2;
/** The amber marble joins from this maze (1-based). */
export const TILT_TWO_FROM = 3;
/** Rev-2 scoring: per maze, per star, and the finish bonus (full with half the time left). */
export const TILT_V2_MAZE_POINTS = 25;
export const TILT_V2_STAR_POINTS = 5;
export const TILT_V2_FINISH_BONUS = 30;
export const TILT_V2_STARS = TILT_MAX_MAZES * TILT_STARS_PER_MAZE;
/** Most a run that does not finish all four mazes can score: three mazes and every star. */
export const TILT_V2_PARTIAL_MAX = TILT_V2_MAZE_POINTS * (TILT_MAX_MAZES - 1) + TILT_V2_STAR_POINTS * TILT_V2_STARS;

export function tiltRev2Score(mazes: number, stars: number, finishTick: number): number {
  const bonus = mazes >= TILT_MAX_MAZES ? speedBonusCurve(TILT_V2_FINISH_BONUS, TILT_RUN_TICKS - finishTick, TILT_RUN_TICKS) : 0;
  return clampInt(TILT_V2_MAZE_POINTS * mazes + TILT_V2_STAR_POINTS * stars + bonus, 0, 150);
}

function bfsFrom(m: Maze, from: number): { dist: number[]; parent: number[] } {
  const dist = new Array<number>(m.n * m.n).fill(-1);
  const parent = new Array<number>(m.n * m.n).fill(-1);
  dist[from] = 0;
  const queue = [from];
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q]!;
    for (let d = 0; d < 4; d++) {
      const nc = openNeighbour(m.n, m.inside, m.wallR, m.wallD, c, d);
      if (nc >= 0 && dist[nc]! < 0) {
        dist[nc] = dist[c]! + 1;
        parent[nc] = c;
        queue.push(nc);
      }
    }
  }
  return { dist, parent };
}

function routeCells(parent: number[], to: number): Set<number> {
  const out = new Set<number>();
  for (let c = to; c >= 0; c = parent[c]!) out.add(c);
  return out;
}

/** Integer angle of a cell centre about the disc centre, in 1/360 turns (for spacing the two cups). */
function cellBearing(m: Maze, c: number): number {
  const x = 2 * (c % m.n) + 1 - m.n;
  const y = 2 * Math.trunc(c / m.n) + 1 - m.n;
  // Octant-based pseudo-angle, integer only: 0..359 increasing clockwise from +x.
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const t = ax + ay === 0 ? 0 : Math.trunc((90 * ay) / (ax + ay));
  if (x >= 0 && y >= 0) return t;
  if (x < 0 && y >= 0) return 180 - t;
  if (x < 0) return 180 + t;
  return 360 - t;
}

function decorate(m: Maze, index: number, draw: (n: number) => number): Maze {
  const out: Maze = { ...m, stars: [], start2: -1, exit2: -1, exitDir2: -1 };
  const a = bfsFrom(m, m.start);
  const routes = routeCells(a.parent, m.exit);
  const used = new Set<number>([m.start, m.exit, ...m.pits]);
  if (index + 1 >= TILT_TWO_FROM) {
    // No chaser once the amber marble joins: two marbles and two cups are enough to read.
    out.crevice = -1;
    out.gateDir = -1;
    out.lock = -1;
    const n = m.n;
    const inCell = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && m.inside[j * n + i] === 1;
    // The amber marble starts off the blue route, among the nearest such cells to the centre.
    let near = Infinity;
    for (let c = 0; c < n * n; c++) if (m.inside[c] && !used.has(c) && !routes.has(c) && a.dist[c]! >= 2) near = Math.min(near, a.dist[c]!);
    const starts: number[] = [];
    for (let c = 0; c < n * n; c++) {
      if (!m.inside[c] || used.has(c) || routes.has(c)) continue;
      if (a.dist[c]! >= 2 && a.dist[c]! <= near + 3) starts.push(c);
    }
    const start2 = starts.length ? starts[draw(starts.length)]! : m.start;
    const b = bfsFrom(m, start2);
    const exitBearing = cellBearing(m, m.exit);
    let best = -1;
    let bestDir = -1;
    let bestScore = -1;
    for (let c = 0; c < n * n; c++) {
      if (!m.inside[c] || used.has(c) || c === start2) continue;
      for (let d = 0; d < 4; d++) {
        if (inCell((c % n) + DX[d]!, Math.trunc(c / n) + DY[d]!)) continue;
        let sep = Math.abs(cellBearing(m, c) - exitBearing);
        if (sep > 180) sep = 360 - sep;
        // At least a quarter turn from the blue cup, then the shortest trip from the amber start.
        const score = Math.min(sep, 90) * 1000 - b.dist[c]!;
        if (score > bestScore) {
          bestScore = score;
          best = c;
          bestDir = d;
        }
        break;
      }
    }
    out.start2 = start2;
    out.exit2 = best;
    out.exitDir2 = bestDir;
    for (const c of routeCells(b.parent, best)) routes.add(c);
    used.add(start2);
    used.add(best);
  }
  if (m.crevice >= 0 && out.crevice >= 0) {
    used.add(m.crevice);
    used.add(m.lock);
  }
  // Stars: dead ends off every route, the longest detours first among a seeded pick.
  const ends: { c: number; hops: number }[] = [];
  for (let c = 0; c < m.n * m.n; c++) {
    if (!m.inside[c] || used.has(c) || routes.has(c)) continue;
    let open = 0;
    for (let d = 0; d < 4; d++) if (openNeighbour(m.n, m.inside, m.wallR, m.wallD, c, d) >= 0) open += 1;
    if (open !== 1) continue;
    let hops = 0;
    for (let x = c; x >= 0 && !routes.has(x); x = a.parent[x]!) hops += 1;
    ends.push({ c, hops });
  }
  // Short real detours: two or more cells off the route, the shortest few first.
  const far = ends.filter((e) => e.hops >= 2).sort((x, y) => x.hops - y.hops || x.c - y.c);
  const pool = (far.length >= TILT_STARS_PER_MAZE ? far : ends).slice(0, 4);
  for (let k = 0; k < TILT_STARS_PER_MAZE && pool.length; k++) out.stars!.push(pool.splice(draw(pool.length), 1)[0]!.c);
  return out;
}

const cacheRev2 = new Map<number, Maze[]>();

function startPos2(m: Maze) {
  return cellCentre(m, m.start2!);
}

function initRev2(seed: number): TiltState {
  const s = init(seed);
  let list = cacheRev2.get(seed | 0);
  if (!list) {
    let rng = (seed ^ 0x7a11_5eed) | 0;
    const draw = (bound: number) => {
      const r = rngBelow(rng, bound);
      rng = r.state;
      return r.value;
    };
    list = s.list.map((m, i) => decorate(m, i, draw));
    if (cacheRev2.size > 16) cacheRev2.clear();
    cacheRev2.set(seed | 0, list);
  }
  return enterMaze({ ...s, rev: TILT_REV, list, stars: 0, cupped: 0, starTick: -1000 }, 0);
}

/** Puts the marbles at a maze's starts (rev 2). */
function enterMaze(s: TiltState, level: number): TiltState {
  const m = s.list[level]!;
  const pos = startPos(m);
  const two = (m.start2 ?? -1) >= 0;
  return {
    ...s,
    level,
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    aHome: 0,
    b: two ? { ...startPos2(m), vx: 0, vy: 0 } : null,
    bHome: 0,
    chaser: chaserFor(m),
    gate: 0,
    starGot: (m.stars ?? []).map(() => 0),
  };
}

function touches(m: Maze, body: { x: number; y: number }, other: { x: number; y: number }): boolean {
  const dx = other.x - body.x;
  const dy = other.y - body.y;
  const reach = 2 * m.br;
  return Math.abs(dx) < reach && Math.abs(dy) < reach && (dx / 16) ** 2 + (dy / 16) ** 2 < (reach / 16) ** 2;
}

function stepRev2(state: TiltState, input: ArcadeInputEvent | null): TiltState {
  if (isOver(state)) return state;
  const tick = state.tick + 1;
  let s: TiltState = { ...state, tick };
  if (input !== null && input.k === TILT_INPUT_DRAG) {
    if (input.c !== s.lastC) s.lastC = input.c;
    else s.angle = (s.angle + (input.a - s.lastA) * ANG_PER_PX) & 65535;
    s.lastA = input.a;
  }
  const m = s.list[s.level]!;
  const gateShut = s.gate === 0;
  const end = () => {
    s.ended = 2;
    s.endedTick = tick;
    return s;
  };
  // Blue marble (the original ball fields), then the amber one; each leaves only through its own cup.
  const live: { x: number; y: number }[] = [];
  if (!s.aHome) {
    const ball = { x: s.x, y: s.y, vx: s.vx, vy: s.vy };
    moveBody(m, ball, s.angle, gateShut, 0);
    s.x = ball.x;
    s.y = ball.y;
    s.vx = ball.vx;
    s.vy = ball.vy;
  }
  if (s.b && !s.bHome) {
    const ball = { ...s.b };
    moveBody(m, ball, s.angle, gateShut, 1);
    s.b = ball;
  }
  if (s.chaser && s.gate) {
    const ch = { ...s.chaser };
    const cc = moveBody(m, ch, s.angle, false);
    s.chaser = cc < 0 || inPit(m, cc, ch.x, ch.y) ? null : ch;
  }
  if (!s.aHome) {
    const now = cellOf(m, s.x, s.y);
    if (now < 0) {
      s.aHome = 1;
      s.cupped = (s.cupped ?? 0) + 1;
    } else if (inPit(m, now, s.x, s.y)) return end();
    else {
      live.push({ x: s.x, y: s.y });
      if (now === m.lock && s.gate === 0) s.gate = 1;
    }
  }
  if (s.b && !s.bHome) {
    const now = cellOf(m, s.b.x, s.b.y);
    if (now < 0) {
      s.bHome = 1;
      s.cupped = (s.cupped ?? 0) + 1;
    } else if (inPit(m, now, s.b.x, s.b.y)) return end();
    else live.push({ x: s.b.x, y: s.b.y });
  }
  // Stars: a live marble's centre within a third of a cell of the star's cell centre.
  const stars = m.stars ?? [];
  if (stars.length) {
    const got = [...(s.starGot ?? [])];
    const q = Math.trunc(m.cs / 3);
    for (let k = 0; k < stars.length; k++) {
      if (got[k]) continue;
      const p = tiltStarPoint(m, k);
      if (live.some((ball) => Math.abs(ball.x - p.x) < q && Math.abs(ball.y - p.y) < q)) {
        got[k] = 1;
        s.stars = (s.stars ?? 0) + 1;
        s.starTick = tick;
      }
    }
    s.starGot = got;
  }
  if (s.chaser && live.some((ball) => touches(m, ball, s.chaser!))) {
    s.caught = 1;
    return end();
  }
  if (s.aHome && (!s.b || s.bHome)) {
    s.mazes += 1;
    if (s.mazes >= TILT_MAX_MAZES) {
      s.ended = 1;
      s.endedTick = tick;
      return s;
    }
    s = enterMaze(s, s.level + 1);
  }
  return endAtTime(s, tick);
}

function scoreRev2(state: TiltState): number {
  return tiltRev2Score(state.mazes, state.stars ?? 0, state.endedTick);
}

/** Bonus stars on the four mazes of a rev-2 state (0 on original rounds). */
export function tiltTotalStars(state: TiltState): number {
  return state.rev === TILT_REV ? state.list.reduce((n, m) => n + (m.stars?.length ?? 0), 0) : 0;
}

/** A star's point in the maze frame, FP: its stored point (tiltRev 4) or its cell's centre. */
export function tiltStarPoint(m: Maze, k: number): { x: number; y: number } {
  if (m.starXY) return { x: m.starXY[2 * k]!, y: m.starXY[2 * k + 1]! };
  return cellCentre(m, m.stars![k]!);
}

/** Render/bots: cell-centre position of a cell in a maze, FP. */
export function tiltCellCentre(m: Maze, c: number): { x: number; y: number } {
  return cellCentre(m, c);
}

export const tiltRev2Game: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltGame, init: initRev2, step: bandStep(stepRev2, tiltTrack), score: bandScoreOf(scoreRev2, scoreBand) };
export function tiltGameFor(rev?: number | null): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  if (rev === TILT_REV_PLATES) return tiltPlatesGame();
  if (rev === TILT_REV_TIMED) return tiltPlatesGame(undefined, 16);
  if (rev === TILT_REV_LEAN) return tiltLeanGame;
  if (rev === TILT_REV_THREE) return tiltThreeGame;
  if (rev === TILT_REV_BIG) return tiltBigGame;
  if (rev === TILT_REV_PAR) return tiltParGame;
  if (rev === TILT_REV_STD) return tiltStdGame;
  if (rev === TILT_REV_LIFT) return tiltLiftGame;
  if (rev === TILT_REV_EXPAND) return tiltExpandGame;
  if (rev === TILT_REV_STRICT) return tiltStrictGame;
  if (rev === TILT_REV_TARGET) return tiltTargetGame;
  if (rev === TILT_REV_TUNEC) return tiltTunecGame;
  if (rev === TILT_REV_BAND) return tiltBandGame;
  return rev === TILT_REV ? tiltRev2Game : tiltGame;
}

/* ================= Oct 2026 score bands (tiltRev 3) ================= */

/** Score-band revision (puzzle.tiltRev = 3): rev-2 play unchanged, scored on the shared band curve (scoreBands.ts). */
export const TILT_REV_BAND = 3;
/** Progress through the maze being played counts up to 29 (each finished maze 30); stars 5. */
export const TILT_BAND_PROGRESS = 29;
/** Mazes 30, progress in the current maze up to 29, stars 5; 140 at all four mazes and eight stars; finishing adds up to 10 for speed. */
export const TILT_BAND_CURVE = bandCurve([0, 60, 102, 120, 130, 145, 160], [0, 35, 70, 95, 110, 135, 140]);

/** Distances to each marble's exit and from its start, per maze (mazes are fixed per seed). */
const exitDist = new WeakMap<Maze, { a: number[]; a0: number; b: number[] | null; b0: number }>();
function tiltExitDist(m: Maze) {
  let d = exitDist.get(m);
  if (!d) {
    const a = bfsFrom(m, m.exit).dist;
    const two = (m.start2 ?? -1) >= 0 && (m.exit2 ?? -1) >= 0;
    const b = two ? bfsFrom(m, m.exit2!).dist : null;
    d = { a, a0: Math.max(1, a[m.start] ?? 1), b, b0: b ? Math.max(1, b[m.start2!] ?? 1) : 1 };
    exitDist.set(m, d);
  }
  return d;
}

/** Progress (0–29) of the marbles in the maze being played: share of the start-to-exit distance covered, averaged over marbles. */
export function tiltMazeProgress(s: TiltState): number {
  const m = s.list[s.level];
  if (!m || s.mazes >= TILT_MAX_MAZES) return 0;
  const d = tiltExitDist(m);
  const share = (home: number | undefined, x: number, y: number, dist: number[], d0: number) => {
    if (home) return 1;
    const c = cellOf(m, x, y);
    const left = c >= 0 ? dist[c]! : 0;
    return left < 0 ? 0 : Math.max(0, Math.min(1, (d0 - left) / d0));
  };
  const pa = share(s.aHome, s.x, s.y, d.a, d.a0);
  const pb = d.b && s.b ? share(s.bHome, s.b.x, s.b.y, d.b, d.b0) : null;
  const p = pb === null ? pa : (pa + pb) / 2;
  return Math.max(0, Math.min(TILT_BAND_PROGRESS, Math.floor(TILT_BAND_PROGRESS * p)));
}

/** Keeps the best progress in the current maze (reset when a maze is finished). */
function tiltTrack(_prev: TiltState, next: TiltState): TiltState {
  const same = next.progMaze === next.mazes;
  const best = same ? (next.prog ?? 0) : 0;
  const now = tiltMazeProgress(next);
  if (same && now <= best) return next;
  return { ...next, prog: Math.max(best, now), progMaze: next.mazes };
}

export function tiltBandParts(state: TiltState): BandParts {
  // tiltRev 10 and tiltRev 8 have their own units and bonuses.
  if (state.std) return tiltStdBandParts(state);
  if (state.xp) return tiltXBandParts(state);
  const mazes = clampInt(state.mazes, 0, TILT_MAX_MAZES);
  const prog = mazes < TILT_MAX_MAZES && state.progMaze === mazes ? clampInt(state.prog ?? 0, 0, TILT_BAND_PROGRESS) : 0;
  const stars = clampInt(state.stars ?? 0, 0, TILT_V2_STARS);
  const units = 30 * mazes + prog + TILT_V2_STAR_POINTS * stars;
  const finished = mazes >= TILT_MAX_MAZES;
  return {
    units,
    points: bandPoints(bandCurveOf(state, state.tunec ? TILT_V4_BAND_CURVE : TILT_BAND_CURVE), units),
    // tiltRev 4: the speed window runs from TILT_V4_FINISH_MIN (no perfect run can finish sooner) to the
    // buzzer, so a fast perfect run takes the full 10; earlier revisions use the whole run.
    bonus: finished
      ? state.tunec
        ? speedBonusCurve(BAND_FINISH_BONUS, clampInt(TILT_RUN_TICKS - state.endedTick, 0, TILT_RUN_TICKS - TILT_V4_FINISH_MIN), TILT_RUN_TICKS - TILT_V4_FINISH_MIN)
        : speedBonusCurve(BAND_FINISH_BONUS, TILT_RUN_TICKS - clampInt(state.endedTick, 0, TILT_RUN_TICKS), TILT_RUN_TICKS)
      : 0,
    penalty: 0,
    finished,
    text: `${mazes} / ${TILT_MAX_MAZES} mazes${finished ? "" : ` + ${Math.round((100 * prog) / TILT_BAND_PROGRESS)}% of the next`} · ${stars} stars`,
    bonusText: "All four mazes",
  };
}

function scoreBand(state: TiltState): number {
  return bandTotal(tiltBandParts(state), Boolean(state.acted));
}

export const tiltBandGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltRev2Game, init: (seed) => bandInit(initRev2(seed)) };

/* ============== Tuning A: every cup reachable (Oct 2026) ============== */

/**
 * Can this marble (0 blue, 1 amber) roll from its start to its own cup? A
 * breadth-first search over the maze's cells with the sim's own canPass (the
 * chaser's gate counted shut, pits avoided), leaving the maze only through the
 * marble's own exit. Mazes without an amber marble pass for it.
 */
export function tiltCupReachable(m: Maze, which: 0 | 1): boolean {
  const start = which === 1 ? (m.start2 ?? -1) : m.start;
  if (start < 0) return which === 1;
  const seen = new Set<number>([start]);
  const queue = [start];
  while (queue.length > 0) {
    const c = queue.shift()!;
    for (let d = 0; d < 4; d++) {
      if (!canPass(m, c, d, true, which)) continue;
      const i = (c % m.n) + DX[d]!;
      const j = Math.trunc(c / m.n) + DY[d]!;
      // canPass only lets a marble out of the maze through its own cup's exit.
      if (i < 0 || j < 0 || i >= m.n || j >= m.n || !m.inside[j * m.n + i]) return true;
      const nc = j * m.n + i;
      if (seen.has(nc) || m.pits.includes(nc)) continue;
      seen.add(nc);
      queue.push(nc);
    }
  }
  return false;
}

/** True when every maze a seed deals on the live revision has both cups reachable (the server deals only such seeds). */
export function tiltSeedCupsReachable(seed: number): boolean {
  return tiltTunecGame.init(seed).list.every((m) => tiltCupReachable(m, 0) && tiltCupReachable(m, 1));
}

/* ============== Tuning C (tiltRev 4, Oct 2026) ============== */

/**
 * tiltRev 4 (Tuning C): the same seeded mazes, walls, holes and blue cup as
 * tiltRev 3, decorated from the same separate stream with two changes:
 *  - the amber cup is picked first (a quarter turn or more round the rim from
 *    the blue cup, the shortest route from the maze centre, as before), then
 *    the amber marble starts at least TILT_AMBER_MIN_HOPS(n) cells along the
 *    maze's paths from its own cup (a seeded pick among the nearest such cells
 *    to the centre, off the blue route), so it never starts near its cup;
 *  - each star sits at the mouth of a black hole whose dead end opens on, or
 *    one cell off, a marble's route to its cup: inside the cell in front of the
 *    hole, TILT_STAR_MOUTH of a cell toward it. Taking it means leaning toward
 *    the hole as you pass; overshoot and the marble drops in. Mazes with too few
 *    such holes (most holes sit deeper in side passages) put the rest on dead ends one cell off a route.
 * Scored on the tiltRev 3 band curve. States add `tunec: 1`.
 */
export const TILT_REV_TUNEC = 4;
/**
 * tiltRev 4 band knots: the amber marble's longer trip and the riskier stars make
 * the same players reach less (scripts/arcade-skill-bands.ts tilt --rev=c), so the
 * knots are refitted to keep each level in its band; all four mazes and eight
 * stars still reach 140, plus up to 10 for speed.
 */
/**
 * tiltRev 4: the earliest a run can finish all four mazes for the speed bonus (60 s): the amber
 * marble's walk makes the whole-run window unreachable (the fastest scripted run with every star
 * finishes at 68.5 s). The full 10 for finishing by 75 s, falling to 0 at the buzzer.
 */
export const TILT_V4_FINISH_MIN = 60 * TICKS_PER_SECOND;
export const TILT_V4_BAND_CURVE = bandCurve([0, 50, 86, 100, 114, 140, 160], [0, 35, 70, 100, 125, 137, 140]);
/** Minimum path distance (cells) from the amber cup's cell to the amber start: the maze's width in cells. */
export function tiltAmberMinHops(m: Maze): number {
  return m.n;
}
/** How far from the front cell's centre toward the hole a mouth star sits, in 1/100 of a cell. */
export const TILT_STAR_MOUTH = 45;

function decorateV4(m: Maze, index: number, draw: (n: number) => number): Maze {
  const out: Maze = { ...m, stars: [], starXY: [], start2: -1, exit2: -1, exitDir2: -1 };
  const a = bfsFrom(m, m.start);
  const routes = routeCells(a.parent, m.exit);
  const used = new Set<number>([m.start, m.exit, ...m.pits]);
  const n = m.n;
  if (index + 1 >= TILT_TWO_FROM) {
    out.crevice = -1;
    out.gateDir = -1;
    out.lock = -1;
    const inCell = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && m.inside[j * n + i] === 1;
    // The amber cup first: a quarter turn or more from the blue cup, then the shortest trip from the centre.
    const exitBearing = cellBearing(m, m.exit);
    let best = -1;
    let bestDir = -1;
    let bestScore = -1;
    for (let c = 0; c < n * n; c++) {
      if (!m.inside[c] || used.has(c)) continue;
      for (let d = 0; d < 4; d++) {
        if (inCell((c % n) + DX[d]!, Math.trunc(c / n) + DY[d]!)) continue;
        let sep = Math.abs(cellBearing(m, c) - exitBearing);
        if (sep > 180) sep = 360 - sep;
        const score = Math.min(sep, 90) * 1000 - a.dist[c]!;
        if (score > bestScore) {
          bestScore = score;
          best = c;
          bestDir = d;
        }
        break;
      }
    }
    // Then the amber start: off the blue route, at least the minimum path distance from its own cup,
    // among the nearest such cells to the centre (a seeded pick of up to four).
    const fromCup = bfsFrom(m, best).dist;
    const minHops = tiltAmberMinHops(m);
    let cands: number[] = [];
    for (let c = 0; c < n * n; c++) {
      if (!m.inside[c] || used.has(c) || routes.has(c) || c === best || a.dist[c]! < 2) continue;
      if (fromCup[c]! >= minHops) cands.push(c);
    }
    if (!cands.length) {
      // No cell that far (never seen on the live sizes): the farthest cell from the cup off the blue route.
      let far = -1;
      for (let c = 0; c < n * n; c++) if (m.inside[c] && !used.has(c) && !routes.has(c) && c !== best && (far < 0 || fromCup[c]! > fromCup[far]!)) far = c;
      cands = far >= 0 ? [far] : [m.start];
    }
    cands.sort((x, y) => a.dist[x]! - a.dist[y]! || x - y);
    const pool = cands.slice(0, 4);
    const start2 = pool[draw(pool.length)]!;
    out.start2 = start2;
    out.exit2 = best;
    out.exitDir2 = bestDir;
    for (const c of routeCells(bfsFrom(m, start2).parent, best)) routes.add(c);
    used.add(start2);
    used.add(best);
  }
  if (m.crevice >= 0 && out.crevice >= 0) {
    used.add(m.crevice);
    used.add(m.lock);
  }
  // Hops from a cell to the nearest route cell (0 on a route).
  const toRoute = new Array<number>(n * n).fill(-1);
  const queue: number[] = [];
  for (const c of routes) {
    toRoute[c] = 0;
    queue.push(c);
  }
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q]!;
    for (let d = 0; d < 4; d++) {
      const nc = openNeighbour(n, m.inside, m.wallR, m.wallD, c, d);
      if (nc >= 0 && toRoute[nc]! < 0) {
        toRoute[nc] = toRoute[c]! + 1;
        queue.push(nc);
      }
    }
  }
  const put = (cell: number, x: number, y: number) => {
    out.stars!.push(cell);
    out.starXY!.push(x, y);
  };
  // Mouth stars: holes whose front cell is on a route or one cell off it, nearest first, seeded order within a distance.
  const mouths: { pit: number; front: number; d: number; hops: number }[] = [];
  for (const pit of m.pits) {
    for (let d = 0; d < 4; d++) {
      const front = openNeighbour(n, m.inside, m.wallR, m.wallD, pit, d);
      if (front < 0 || m.pits.includes(front) || front === out.start2 || front === m.start) continue;
      const hops = toRoute[front]!;
      if (hops >= 0 && hops <= 1) mouths.push({ pit, front, d: (d + 2) % 4, hops });
    }
  }
  for (const hops of [0, 1]) {
    const tier = mouths.filter((e) => e.hops === hops);
    while (tier.length && out.stars!.length < TILT_STARS_PER_MAZE) {
      const e = tier.splice(draw(tier.length), 1)[0]!;
      const p = cellCentre(m, e.front);
      // From the front cell's centre toward the hole (e.d points from the front cell to the pit).
      const off = Math.trunc((m.cs * TILT_STAR_MOUTH) / 100);
      put(e.front, p.x + DX[e.d]! * off, p.y + DY[e.d]! * off);
    }
  }
  // The rest: dead ends one cell off a route (their centre), then the shortest dead-end detours.
  if (out.stars!.length < TILT_STARS_PER_MAZE) {
    const ends: { c: number; hops: number }[] = [];
    for (let c = 0; c < n * n; c++) {
      if (!m.inside[c] || used.has(c) || routes.has(c) || out.stars!.includes(c)) continue;
      let open = 0;
      for (let d = 0; d < 4; d++) if (openNeighbour(n, m.inside, m.wallR, m.wallD, c, d) >= 0) open += 1;
      if (open === 1 && toRoute[c]! > 0) ends.push({ c, hops: toRoute[c]! });
    }
    ends.sort((x, y) => x.hops - y.hops || x.c - y.c);
    const nearest = ends.length ? ends[0]!.hops : 0;
    const pool = ends.filter((e) => e.hops === nearest);
    const rest = ends.filter((e) => e.hops !== nearest);
    while (out.stars!.length < TILT_STARS_PER_MAZE && (pool.length || rest.length)) {
      const e = pool.length ? pool.splice(draw(pool.length), 1)[0]! : rest.shift()!;
      const p = cellCentre(m, e.c);
      put(e.c, p.x, p.y);
    }
  }
  return out;
}

const cacheV4 = new Map<number, Maze[]>();

function initV4(seed: number): TiltState {
  const s = init(seed);
  let list = cacheV4.get(seed | 0);
  if (!list) {
    let rng = (seed ^ 0x7a11_5eed) | 0;
    const draw = (bound: number) => {
      const r = rngBelow(rng, bound);
      rng = r.state;
      return r.value;
    };
    list = s.list.map((m, i) => decorateV4(m, i, draw));
    if (cacheV4.size > 16) cacheV4.clear();
    cacheV4.set(seed | 0, list);
  }
  return bandInit({ ...enterMaze({ ...s, rev: TILT_REV, list, stars: 0, cupped: 0, starTick: -1000 }, 0), tunec: 1 });
}

export const tiltTunecGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltRev2Game, init: initV4 };

/* ================= Scoring targets (tiltRev 5, 18 Oct 2026) ================= */

/**
 * tiltRev 5 (scoring targets, docs/scoring-targets.md): tiltRev 4 play unchanged, each band
 * knot's points lifted through BAND_TARGET_MAP (about 100 / 120 / 135 / 140–150 for
 * the average / good / great / near-perfect players that scored 70 / 100 / 125 / 140).
 */
export const TILT_REV_TARGET = 5;
export const tiltTargetGame = bandTargetGame(tiltTunecGame);
/** The curve new rounds score on: TILT_V4_BAND_CURVE lifted through BAND_TARGET_MAP (what bandCurveOf gives a target-stamped state). */
export const TILT_V5_BAND_CURVE = bandRetarget(TILT_V4_BAND_CURVE);


/* ================= Score bands (tiltRev 6, 19 Oct 2026) ================= */

/**
 * tiltRev 6 (score bands, docs/scoring-targets.md): tiltRev 5 play unchanged, scored on its strict curve (band 3,
 * src/lib/arcade/strictBands.data.ts) so the simulated average / good / great / near-perfect players land about
 * 70 / 100 / 120 / 140.
 */
export const TILT_REV_STRICT = 6;
export const tiltStrictGame = bandStrictGame(tiltTargetGame);
/** The curve new rounds score on: TILT_V4_BAND_CURVE's strict curve (what bandCurveOf gives a band-3 state). */
export const TILT_V6_BAND_CURVE = bandStrict(TILT_V4_BAND_CURVE);

/* ================= Expansion (tiltRev 8, 26 Oct 2026) ================= */

/**
 * tiltRev 8 (world expansion, docs/expansions/x200-tilt.md; round maximum 200, docs/scoring-200.md): three
 * bigger mazes (TILT_X_SIZES cells across at TILT_X_CELL px a cell, so a maze is wider than the screen)
 * in a taller world (TILT_X_W × TILT_X_H). The physics, the drag input and the marbles are tiltRev 4's;
 * the renderer's camera follows the marbles and turns the drawing about them (display only: the sim
 * only uses the angle to turn gravity into the maze frame). The amber marble joins in maze 3; there is
 * no chaser. New, all seeded on the decoration stream and fixed per seed (never from how anyone plays):
 *  - ice: patches of cells where the marble keeps its speed (no rolling drag) up to TILT_X_ICE_CAP;
 *  - keys and gates: a brass key in a side passage before the route's gate (one per marble's route):
 *    either marble rolling over the key opens its gate (a shut gate is a wall for both marbles); every
 *    key is reachable with every gate shut, and every cup once the keys reachable that way are taken
 *    (tiltCupReachableX);
 *  - stars: every maze has exactly TILT_X_STARS gold star(s), TILT_X_STAR_HOPS cells off a route, and
 *    TILT_X_QUICK quick stars, each TILT_X_QUICK_HOPS cells into its own icy side passage before the gate;
 *  - par: each maze's par (`Maze.par`, parX) is a time for the cells and turns of its par tour (both quick
 *    stars first, then the shortest walk over the gold star and key to the cup, plus the amber marble's own
 *    route), fitted to the oracle's play (scripts/tilt-oracle.ts), and each quick star's window
 *    (`Maze.quickAt`) the same for the tour up to it, so short and long mazes pay alike; rooms deal only seeds
 *    the oracle played to 200 (the bank, src/lib/duel/tiltBank.server.ts);
 *  - no star, key or ice on the way into a black hole or within two cells of one (every passage can be
 *    entered and left at speed);
 *  - black holes (dead ends two or more cells off the route): a marble that falls in goes back to its start
 *    and waits TILT_X_FALL_HOLD ticks (stars, keys and progress kept). A fall costs time, never the run
 *    (older revisions end the run).
 * Score: mazes 40, progress in the maze being played up to 39 (its key counts TILT_X_KEY_UNITS), gold stars
 * 10 on TILT_V8_BAND_CURVE (to 140), all three mazes 10, and the skill points (quick stars up to TILT_X_QUICK_POINTS each, a maze's
 * pace against its par up to TILT_X_PACE_POINTS each) paid on TILT_X_SKILL_PAY, up to 50: up to 200.
 * States add `xp: 1`.
 */
export const TILT_REV_EXPAND = 8;
export const TILT_X_W = 440;
export const TILT_X_H = 820;
export const TILT_X_MAZES = 3;
/** Cells across per maze, and px a cell (today's mazes are 11–13 cells of 27–32 px in a 360 px disc). */
export const TILT_X_SIZES: readonly number[] = [13, 15, 17];
export const TILT_X_CELL = 30;
/** Black holes per maze, at most (dead ends two or more cells off the route). */
const TILT_X_PITS = [2, 3, 3];
/** The amber marble joins from this maze (1-based). */
export const TILT_X_TWO_FROM = 3;
/** Gold stars per maze (decorateV4 places them) and quick stars per maze. */
export const TILT_X_STARS = 1;
/** Units a gold star counts (three mazes and every gold star make 150 units). */
export const TILT_X_STAR_UNITS = 10;
export const TILT_X_QUICK = 2;
/** How many cells into its side passage a quick star sits (each a similar detour). */
export const TILT_X_QUICK_HOPS: readonly [number, number] = [3, 5];
/** How many cells into its side passage a key sits. */
export const TILT_X_KEY_HOPS: readonly [number, number] = [1, 3];
/** Quick stars' side passages leave the blue route within this share of it (%), before its gate. */
export const TILT_X_QUICK_REACH = 75;
/**
 * Par (fitted to the oracle's times, scripts/tilt-oracle.ts): ticks for a maze's start, for each cell and each
 * turn of its par tour, and for each cell of the amber route; scaled by TILT_X_PAR_SCALE / 100. A quick star's
 * window is the same for the tour up to it (from TILT_X_QUICK_T0), scaled by TILT_X_QUICK_SCALE / 100.
 */
export const TILT_X_PAR_T0 = 150;
export const TILT_X_QUICK_T0 = 30;
export const TILT_X_PAR_CELL_T = 8;
export const TILT_X_PAR_TURN_T = 6;
export const TILT_X_PAR_AMBER_T = 14;
export const TILT_X_PAR_SCALE = 115;
export const TILT_X_QUICK_SCALE = 125;
/** A quick star scores in full until its window (`Maze.quickAt`), then less, to 0 this many ticks later (when it is gone). */
export const TILT_X_QUICK_TAIL = 5 * TICKS_PER_SECOND;
export const TILT_X_QUICK_POINTS = 5;
/** A finished maze's pace: full at par, falling to 0 at TILT_X_PACE_SLOW / 100 of par. */
export const TILT_X_PACE_POINTS = 10;
export const TILT_X_PACE_SLOW = 160;
/** The most skill points a run can earn (all quick stars in their windows, every maze at par). */
export const TILT_X_SKILL_RAW = TILT_X_MAZES * (TILT_X_QUICK * TILT_X_QUICK_POINTS + TILT_X_PACE_POINTS);
/** Skill points → bonus (a rising scale: incidental skill pays little, the full 50 needs every point). */
export const TILT_X_SKILL_PAY = bandCurve([0, 15, 25, 35, 45, 52, 60], [0, 8, 12, 35, 35, 48, 50]);
/** How many cells off a route a gold star sits (each a similar detour). */
export const TILT_X_STAR_HOPS: readonly [number, number] = [1, 2];
/** A marble that falls into a black hole waits this long at its start before it rolls again. */
export const TILT_X_FALL_HOLD = 45;
/** Ice: patches per maze, cells per patch, and the speed cap on ice (FP a tick). */
const TILT_X_ICE_PATCHES = [2, 3, 3];
const TILT_X_ICE_CELLS = 5;
export const TILT_X_ICE_CAP = Math.trunc(4.8 * FP);
/** Units: a finished maze, the most progress in the maze being played. */
export const TILT_X_MAZE_UNITS = 40;
export const TILT_X_PROGRESS = 39;
/** Progress units the maze being played's key adds (within TILT_X_PROGRESS). */
export const TILT_X_KEY_UNITS = 3;
/**
 * tiltRev 8 base knots (mazes 40, progress up to 39, gold stars 10; 150 = three mazes and all three stars = 140;
 * any progress at all is worth a point), fitted on the skill-band bots' runs (scripts/arcade-skill-bands.ts tilt
 * --rev=x; docs/expansions/x200-tilt.md).
 */
export const TILT_V8_BAND_CURVE = bandCurve([0, 2, 40, 80, 100, 120, 130, 140, 150], [0, 3, 18, 45, 59, 81, 104, 127, 140]);

/** The world height (px) a stored round's tiltRev plays in. */
export function tiltWorldHFor(rev?: number | null): number {
  return tiltIsExpand(rev) ? TILT_X_H : TILT_WORLD_H;
}

/** One carve step in this many grows from a random open cell instead of the newest (side passages all along a route). */
const TILT_X_BRANCH = 8;

/** The blue route's length (cells) each maze's cup is placed nearest to: the bigger mazes keep more to find off the route. */
export const TILT_X_ROUTE: readonly number[] = [42, 46, 40];

/** One expansion maze: tiltRev 0's depth-first carve at the bigger size, its exit the rim cell whose route is nearest TILT_X_ROUTE. */
function buildMazeX(level: number, draw: (n: number) => number, spec?: TiltMazeShape): Maze {
  // Levels (stage 3, 15 Nov 2026): a level's maze passes its own size, route and holes; Normal passes none (unchanged).
  const n = spec ? spec.n : TILT_X_SIZES[level]!;
  const routeLen = spec ? spec.route : TILT_X_ROUTE[level]!;
  const pitCount = spec ? spec.pits : TILT_X_PITS[level]!;
  const csPx = TILT_X_CELL;
  const cs = csPx * FP;
  const half = Math.trunc((n * csPx) / 2);
  const lim = half - Math.trunc(csPx / 2);
  const inside: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i * csPx + Math.trunc(csPx / 2) - half;
      const y = j * csPx + Math.trunc(csPx / 2) - half;
      inside.push(x * x + y * y <= lim * lim ? 1 : 0);
    }
  const wallR = new Array<number>(n * n).fill(1);
  const wallD = new Array<number>(n * n).fill(1);
  const inCell = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && inside[j * n + i] === 1;
  const mid = Math.trunc(n / 2);
  const start = mid * n + mid;
  const seen = new Array<number>(n * n).fill(0);
  const stack = [start];
  seen[start] = 1;
  // A growing-tree carve: usually from the newest open cell (long passages, as tiltRev 0's depth-first carve),
  // one time in TILT_X_BRANCH from a random one, so the routes have side passages all along them.
  while (stack.length) {
    const at = draw(TILT_X_BRANCH) === 0 ? draw(stack.length) : stack.length - 1;
    const c = stack[at]!;
    const ci = c % n;
    const cj = Math.trunc(c / n);
    const options: number[] = [];
    for (let d = 0; d < 4; d++) {
      const ni = ci + DX[d]!;
      const nj = cj + DY[d]!;
      if (inCell(ni, nj) && !seen[nj * n + ni]) options.push(d);
    }
    if (!options.length) {
      stack.splice(at, 1);
      continue;
    }
    const d = options[draw(options.length)]!;
    const nc = (cj + DY[d]!) * n + ci + DX[d]!;
    if (d === 0) wallR[c] = 0;
    else if (d === 1) wallD[c] = 0;
    else if (d === 2) wallR[nc] = 0;
    else wallD[nc] = 0;
    seen[nc] = 1;
    stack.push(nc);
  }
  const base: Maze = { n, cs, inside, wallR, wallD, pits: [], start, exit: start, exitDir: 0, br: Math.trunc((cs * 28) / 100), crevice: -1, gateDir: -1, lock: -1 };
  const { dist, parent } = bfsFrom(base, start);
  let far = -1;
  let farDir = 0;
  for (let c = 0; c < n * n; c++) {
    if (!inside[c]) continue;
    for (let d = 0; d < 4; d++) {
      if (inCell((c % n) + DX[d]!, Math.trunc(c / n) + DY[d]!)) continue;
      const off = Math.abs(dist[c]! - routeLen);
      if (far < 0 || off < Math.abs(dist[far]! - routeLen)) {
        far = c;
        farDir = d;
      }
      break;
    }
  }
  const path = routeCells(parent, far);
  const ends: number[] = [];
  for (let c = 0; c < n * n; c++) {
    if (!inside[c] || path.has(c) || dist[c]! < 3) continue;
    let open = 0;
    for (let d = 0; d < 4; d++) if (openNeighbour(n, inside, wallR, wallD, c, d) >= 0) open += 1;
    if (open === 1) ends.push(c);
  }
  // Holes: a seeded pick of the dead ends at least two cells off the route, never a pocket beside it (where the
  // route's own bend would tip a marble in); up to TILT_X_PITS (fewer when the maze has fewer such dead ends).
  const offRoute = (c: number) => {
    let hops = 0;
    for (let x = c; x >= 0 && !path.has(x); x = parent[x]!) hops += 1;
    return hops;
  };
  const deep = ends.filter((c) => offRoute(c) >= (spec?.pitHops ?? 2));
  const pits: number[] = [];
  for (let k = 0; k < pitCount && deep.length; k++) pits.push(deep.splice(draw(deep.length), 1)[0]!);
  return { ...base, pits, exit: far, exitDir: farDir };
}

function cellDegree(m: Maze, c: number): number {
  let open = 0;
  for (let d = 0; d < 4; d++) if (openNeighbour(m.n, m.inside, m.wallR, m.wallD, c, d) >= 0) open += 1;
  return open;
}

/** The route (start … cup cell) as an ordered list. */
function routeList(m: Maze, from: number, to: number): number[] {
  const { parent } = bfsFrom(m, from);
  const out: number[] = [];
  for (let c = to; c >= 0; c = parent[c]!) out.unshift(c);
  return out;
}

/** Whether a gate (cell, dir) stands on the edge c → d. */
function onGate(m: Maze, gc: number, gd: number, c: number, d: number): boolean {
  return (c === gc && d === gd) || (c === cellStep(m, gc, gd) && d === (gd + 2) % 4);
}

/** canPass with the expansion's gates: gate k is a wall until key k is taken (bit k of keysGot). */
function canPassX(m: Maze, c: number, d: number, which: number, keysGot: number): boolean {
  const gates = m.gates ?? [];
  for (let k = 0; 2 * k < gates.length; k++) if (!((keysGot >> k) & 1) && onGate(m, gates[2 * k]!, gates[2 * k + 1]!, c, d)) return false;
  return canPass(m, c, d, false, which);
}

/** Cells reachable from `from` with the gates of keys not in `keysGot` shut, pits avoided (inside the maze only). */
function reachX(m: Maze, from: number, keysGot: number): Set<number> {
  const seen = new Set<number>([from]);
  const queue = [from];
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q]!;
    for (let d = 0; d < 4; d++) {
      const i = (c % m.n) + DX[d]!;
      const j = Math.trunc(c / m.n) + DY[d]!;
      if (i < 0 || j < 0 || i >= m.n || j >= m.n || !m.inside[j * m.n + i]) continue;
      if (!canPassX(m, c, d, 0, keysGot)) continue;
      const nc = j * m.n + i;
      if (seen.has(nc) || m.pits.includes(nc)) continue;
      seen.add(nc);
      queue.push(nc);
    }
  }
  return seen;
}

/** The keys either marble can take from the maze's starts, gates opening as their keys are taken. */
function keysReachableX(m: Maze): number {
  const keys = m.keys ?? [];
  let got = 0;
  for (;;) {
    const cells = reachX(m, m.start, got);
    if ((m.start2 ?? -1) >= 0) for (const c of reachX(m, m.start2!, got)) cells.add(c);
    let next = got;
    keys.forEach((k, i) => {
      if (cells.has(k)) next |= 1 << i;
    });
    if (next === got) return got;
    got = next;
  }
}

/**
 * tiltRev 8: is every key reachable from the marbles' starts (gates opening as their keys are taken,
 * pits avoided), and can this marble then reach its own cup?
 */
export function tiltCupReachableX(m: Maze, which: 0 | 1): boolean {
  const keys = m.keys ?? [];
  const got = keysReachableX(m);
  if (got !== (1 << keys.length) - 1) return false;
  const start = which === 1 ? (m.start2 ?? -1) : m.start;
  if (start < 0) return which === 1;
  for (const c of reachX(m, start, got))
    for (let d = 0; d < 4; d++) {
      const i = (c % m.n) + DX[d]!;
      const j = Math.trunc(c / m.n) + DY[d]!;
      const outside = i < 0 || j < 0 || i >= m.n || j >= m.n || !m.inside[j * m.n + i];
      if (outside && canPass(m, c, d, false, which)) return true;
    }
  return false;
}

/** Cells (path distance) between two cells of a maze (its carve is a tree; gates and holes aside). */
function hopsX(m: Maze, a: number, b: number): number {
  return bfsFrom(m, a).dist[b]!;
}

/** Edges of the shortest walk from `from` that visits every cell of `items` and ends at `to` (the maze is a tree). */
export function tiltTourX(m: Maze, from: number, items: readonly number[], to: number): number {
  const { dist, parent } = bfsFrom(m, from);
  const marked = new Set<number>();
  for (const t of [...items, to]) for (let x = t; x >= 0 && x !== from && !marked.has(x); x = parent[x]!) marked.add(x);
  return 2 * marked.size - dist[to]!;
}

/** The cells from a to b along the maze's tree (both included). */
function pathX(m: Maze, a: number, b: number): number[] {
  const { parent } = bfsFrom(m, a);
  const out: number[] = [];
  for (let c = b; c >= 0; c = parent[c]!) out.unshift(c);
  return out;
}

/** The shortest walk from `from` over every cell of `items` to `to`, cell by cell (a depth-first walk of the tree). */
export function tiltTourWalkX(m: Maze, from: number, items: readonly number[], to: number): number[] {
  const { parent } = bfsFrom(m, from);
  const marked = new Set<number>([from]);
  for (const t of [...items, to]) for (let x = t; x >= 0 && !marked.has(x); x = parent[x]!) marked.add(x);
  const onTo = new Set<number>();
  for (let x = to; x >= 0; x = parent[x]!) onTo.add(x);
  const kids = new Map<number, number[]>();
  for (const c of marked) if (c !== from) kids.set(parent[c]!, [...(kids.get(parent[c]!) ?? []), c]);
  const walk: number[] = [];
  const visit = (c: number) => {
    walk.push(c);
    // The branch toward `to` last; the others in cell order (deterministic).
    const ks = (kids.get(c) ?? []).slice().sort((x, y) => Number(onTo.has(x)) - Number(onTo.has(y)) || x - y);
    for (const k of ks) {
      visit(k);
      if (!onTo.has(k)) walk.push(c);
    }
  };
  visit(from);
  return walk;
}

/** Turns along a walk of neighbouring cells: a quarter turn counts 1, a turn back 2. */
export function tiltWalkTurnsX(m: Maze, walk: readonly number[]): number {
  let turns = 0;
  for (let i = 2; i < walk.length; i++) {
    const d1 = walk[i - 1]! - walk[i - 2]!;
    const d2 = walk[i]! - walk[i - 1]!;
    if (d1 === d2) continue;
    turns += d1 === -d2 ? 2 : 1;
  }
  return turns;
}

/** A maze's par tour (quick stars first, then the rest) as walks: the quick legs, then the tour, then the amber route. */
export function tiltParWalksX(m: Maze): { quick: { star: number; walk: number[] }[]; tour: number[]; amber: number[] } {
  const quick = m.quick ?? [];
  let order = quick.slice();
  if (quick.length === 2) {
    const a = hopsX(m, m.start, quick[0]!) + hopsX(m, quick[0]!, quick[1]!);
    const b = hopsX(m, m.start, quick[1]!) + hopsX(m, quick[1]!, quick[0]!);
    order = b < a ? [quick[1]!, quick[0]!] : [quick[0]!, quick[1]!];
  }
  const legs: { star: number; walk: number[] }[] = [];
  let at = m.start;
  for (const q of order) {
    legs.push({ star: q, walk: pathX(m, at, q) });
    at = q;
  }
  const tour = tiltTourWalkX(m, at, [...(m.stars ?? []), ...(m.keys ?? [])], m.exit);
  const amber = (m.start2 ?? -1) >= 0 ? pathX(m, m.start2!, m.exit2!) : [];
  return { quick: legs, tour, amber };
}

/**
 * Par for a decorated maze, from its par tour (tiltParWalksX: the quick stars first in the nearer order, then the
 * shortest walk over the gold star and key to the blue cup, then the amber marble's route): a time a tick at a
 * time for the cells and the turns of the walk (a turn needs the disc swung round), scaled by TILT_X_PAR_SCALE;
 * each quick star's window is the same for the walk up to it, scaled by TILT_X_QUICK_SCALE. Integer only.
 */
function parX(m: Maze): { par: number; quickAt: number[] } {
  const w = tiltParWalksX(m);
  const quickAt = (m.quick ?? []).map(() => 0);
  let upTo: number[] = [];
  for (const leg of w.quick) {
    upTo = upTo.length ? [...upTo, ...leg.walk.slice(1)] : leg.walk;
    const t = TILT_X_QUICK_T0 + TILT_X_PAR_CELL_T * (upTo.length - 1) + TILT_X_PAR_TURN_T * tiltWalkTurnsX(m, upTo);
    quickAt[(m.quick ?? []).indexOf(leg.star)] = Math.trunc((t * TILT_X_QUICK_SCALE) / 100);
  }
  const all = upTo.length ? [...upTo, ...w.tour.slice(1)] : w.tour;
  const amberCells = Math.max(0, w.amber.length - 1);
  const t = TILT_X_PAR_T0 + TILT_X_PAR_CELL_T * (all.length - 1) + TILT_X_PAR_TURN_T * tiltWalkTurnsX(m, all) + TILT_X_PAR_AMBER_T * amberCells;
  return { par: Math.trunc((t * TILT_X_PAR_SCALE) / 100), quickAt };
}

/** Keys and gates, ice, quick stars and par for one expansion maze (after decorateV4's cups and stars). */
function decorateX(m: Maze, draw: (n: number) => number, level: number, spec?: { patches: number; quick: number }): Maze {
  // Levels (stage 3): a level passes its own ice patches and quick-star corridors (Normal: none passed, unchanged).
  const quickCount = spec ? spec.quick : TILT_X_QUICK;
  const patchCount = spec ? spec.patches : TILT_X_ICE_PATCHES[level]!;
  const out: Maze = { ...m, keys: [], gates: [], ice: new Array<number>(m.n * m.n).fill(0), quick: [] };
  const n = m.n;
  const used = new Set<number>([m.start, m.exit, ...m.pits]);
  if ((m.start2 ?? -1) >= 0) {
    used.add(m.start2!);
    used.add(m.exit2!);
  }
  const routes: number[][] = [routeList(m, m.start, m.exit)];
  if ((m.start2 ?? -1) >= 0) routes.push(routeList(m, m.start2!, m.exit2!));
  const onRoute = new Set<number>(routes.flat());
  const { parent } = bfsFrom(m, m.start);
  // Cells off every route, with the route cell their branch leaves from and how far off it they are.
  const branches: { c: number; junction: number; hops: number }[] = [];
  for (let c = 0; c < n * n; c++) {
    if (!m.inside[c] || used.has(c) || onRoute.has(c) || m.pits.includes(c)) continue;
    let x = c;
    let hops = 0;
    while (x >= 0 && !onRoute.has(x)) {
      x = parent[x]!;
      hops += 1;
    }
    if (x >= 0) branches.push({ c, junction: x, hops });
  }
  // A star or key is never on the way into a black hole, nor within two cells of one: a marble taking it at speed
  // (ice keeps its speed) can always stop or turn back (every passage can be entered and left).
  const nearPit = new Set<number>();
  for (const p of m.pits) {
    for (let x = parent[p]!; x >= 0 && !onRoute.has(x); x = parent[x]!) nearPit.add(x);
    const d = bfsFrom(m, p).dist;
    for (let c = 0; c < n * n; c++) if (d[c]! >= 0 && d[c]! <= 2) nearPit.add(c);
  }
  for (let i = branches.length - 1; i >= 0; i--) if (nearPit.has(branches[i]!.c)) branches.splice(i, 1);
  // Gold stars (in place of decorateV4's): TILT_X_STARS per maze, each TILT_X_STAR_HOPS cells off a route, dead
  // ends first, never two down the same passage (each a similar detour); a seeded pick.
  out.stars = [];
  out.starXY = [];
  {
    const [slo, shi] = TILT_X_STAR_HOPS;
    const fits = branches.filter((e) => !used.has(e.c) && e.hops >= slo && e.hops <= shi);
    const pools = [fits.filter((e) => cellDegree(m, e.c) === 1), fits.filter((e) => cellDegree(m, e.c) !== 1)];
    for (let k = 0; k < TILT_X_STARS; k++) {
      const pool = pools.find((p) => p.length);
      if (!pool) break;
      const e = pool.splice(draw(pool.length), 1)[0]!;
      const p = cellCentre(m, e.c);
      out.stars.push(e.c);
      out.starXY.push(p.x, p.y);
      used.add(e.c);
      for (const q of pools) for (let i = q.length - 1; i >= 0; i--) if (q[i]!.junction === e.junction) q.splice(i, 1);
    }
  }
  // Quick stars next: TILT_X_QUICK_HOPS cells into a side passage off the blue route's first
  // TILT_X_QUICK_REACH %, never two down the same passage; a seeded pick. Each star's corridor is ice, from
  // the route to the star. The gates go beyond them, so a run can take both before any key.
  const blue = routes[0]!;
  const reachCut = Math.trunc((blue.length * TILT_X_QUICK_REACH) / 100);
  const [lo, hi] = TILT_X_QUICK_HOPS;
  const pool = branches.filter((e) => !used.has(e.c) && e.hops >= lo && e.hops <= hi && blue.indexOf(e.junction) >= 0 && blue.indexOf(e.junction) < reachCut);
  let lastJunction = 0;
  for (let k = 0; k < quickCount && pool.length; k++) {
    const e = pool.splice(draw(pool.length), 1)[0]!;
    out.quick!.push(e.c);
    used.add(e.c);
    lastJunction = Math.max(lastJunction, blue.indexOf(e.junction));
    for (let x = e.c; x >= 0; x = parent[x]!) {
      out.ice![x] = 1;
      used.add(x);
      if (x === e.junction) break;
    }
    for (let i = pool.length - 1; i >= 0; i--) if (pool[i]!.junction === e.junction) pool.splice(i, 1);
  }
  // Keys and gates: on each marble's route, a gate (the blue one beyond the quick stars' passages, up to 85 % of
  // the way; the amber one anywhere off the blue route); its key two to ten cells into a side passage on the
  // start's side. A key sits at a dead end, or at a bend or straight with no other way on, never at a fork.
  // Every quick star stays on the start's side of every gate.
  const keyCell = (c: number) => cellDegree(m, c) <= 2;
  // One gate a maze, on the blue route (the amber marble shares it where their routes meet).
  routes.slice(0, 1).forEach((route, r) => {
    const options: { at: number; key: number }[] = [];
    const first = r === 1 ? 2 : Math.max(2, lastJunction + 1, Math.trunc((route.length * 30) / 100));
    const last = r === 1 ? route.length : Math.trunc((route.length * 92) / 100);
    for (let at = first; at <= last && at + 2 < route.length && !options.length; at++) {
      const a = route[at]!;
      const b = route[at + 1]!;
      // The amber gate never on the blue route.
      if (r === 1 && routes[0]!.includes(a) && routes[0]!.includes(b)) continue;
      // The start's side of the gate (the maze is a tree, so the gate splits it in two).
      let dir = 0;
      for (let d = 0; d < 4; d++) if (cellStep(m, a, d) === b) dir = d;
      const side = new Set<number>([route[0]!]);
      const queue = [route[0]!];
      for (let q = 0; q < queue.length; q++)
        for (let d = 0; d < 4; d++) {
          const c = queue[q]!;
          const nc = openNeighbour(n, m.inside, m.wallR, m.wallD, c, d);
          if (nc < 0 || side.has(nc) || onGate(m, a, dir, c, d)) continue;
          side.add(nc);
          queue.push(nc);
        }
      // The quick stars on the blue start's side of this gate.
      if (r === 1 && out.quick!.some((c) => side.has(c) !== side.has(m.start))) continue;
      for (const e of branches) if (e.hops >= TILT_X_KEY_HOPS[0] && e.hops <= TILT_X_KEY_HOPS[1] && !used.has(e.c) && side.has(e.c) && keyCell(e.c)) options.push({ at, key: e.c });
    }
    if (!options.length) return;
    const pick = options[draw(options.length)]!;
    const a = route[pick.at]!;
    const b = route[pick.at + 1]!;
    let dir = 0;
    for (let d = 0; d < 4; d++) if (cellStep(m, a, d) === b) dir = d;
    const trial: Maze = { ...out, keys: [...out.keys!, pick.key], gates: [...out.gates!, a, dir] };
    if (!tiltCupReachableX(trial, 0) || !tiltCupReachableX(trial, 1)) return;
    const shut = reachX(trial, m.start, 0);
    if (!out.quick!.every((c) => shut.has(c))) return;
    out.keys = trial.keys!;
    out.gates = trial.gates!;
    used.add(pick.key);
    used.add(a);
    used.add(b);
  });
  // Ice patches on the routes: a seeded route cell and the open cells round it, up to TILT_X_ICE_CELLS.
  const all = [...onRoute].filter((c) => !used.has(c)).sort((a, b) => a - b);
  for (let p = 0; p < patchCount && all.length; p++) {
    const seed = all.splice(draw(all.length), 1)[0]!;
    const patch = [seed];
    for (let q = 0; q < patch.length && patch.length < TILT_X_ICE_CELLS; q++)
      for (let d = 0; d < 4 && patch.length < TILT_X_ICE_CELLS; d++) {
        const nc = openNeighbour(n, m.inside, m.wallR, m.wallD, patch[q]!, d);
        if (nc >= 0 && !patch.includes(nc) && !m.pits.includes(nc) && !nearPit.has(nc) && nc !== m.start && nc !== m.start2) patch.push(nc);
      }
    for (const c of patch) out.ice![c] = 1;
  }
  const { par, quickAt } = parX(out);
  out.par = par;
  out.quickAt = quickAt;
  return out;
}

const cacheX = new Map<number, Maze[]>();

/** The three expansion mazes of a seed (cached): carved from the seed, decorated on their own stream. */
function mazesX(seed: number): Maze[] {
  let list = cacheX.get(seed | 0);
  if (!list) {
    let rng = seed | 0;
    const draw = (bound: number) => {
      const r = rngBelow(rng, bound);
      rng = r.state;
      return r.value;
    };
    const built: Maze[] = [];
    for (let l = 0; l < TILT_X_MAZES; l++) built.push(buildMazeX(l, draw));
    let rng2 = (seed ^ 0x7a11_5eed) | 0;
    const draw2 = (bound: number) => {
      const r = rngBelow(rng2, bound);
      rng2 = r.state;
      return r.value;
    };
    // decorateV4 adds the amber marble when its index + 1 reaches TILT_TWO_FROM.
    list = built.map((m, i) => decorateX(decorateV4(m, i + 1 >= TILT_X_TWO_FROM ? TILT_TWO_FROM - 1 : 0, draw2), draw2, i));
    if (cacheX.size > 16) cacheX.clear();
    cacheX.set(seed | 0, list);
  }
  return list;
}

/** The three tiltRev 8 mazes a seed deals (the same for every player; checks and tools read them). */
export function tiltMazesX(seed: number): readonly Maze[] {
  return mazesX(seed);
}

function enterMazeX(s: TiltState, level: number): TiltState {
  const m = s.list[level]!;
  return { ...enterMaze(s, level), keysGot: 0, quickGot: (m.quick ?? []).map(() => 0), mazeAt: s.tick, holdA: 0, holdB: 0, ...(s.plate ? { plateLock: 0, plateDown: 0 } : {}) };
}

function initX(seed: number): TiltState {
  const base = init(seed);
  const list = mazesX(seed);
  return bandInit(enterMazeX({ ...base, rev: TILT_REV, list, stars: 0, cupped: 0, starTick: -1000, xp: 1, quickPts: 0, quickTaken: 0, keysTaken: 0, keyTick: -1000, quickTick: -1000, falls: 0, fallTick: -1000, pace: 0 }, 0));
}

/** One tick of tiltRev 8 physics: tiltRev 4's, with the gates as walls and no rolling drag on ice. */
function moveBodyX(m: Maze, b: { x: number; y: number; vx: number; vy: number }, angle: number, which: number, keysGot: number): void {
  moveBodyG(m, b, Math.trunc((GRAVITY * isin(angle)) / TRIG_ONE), Math.trunc((GRAVITY * icos(angle)) / TRIG_ONE), which, keysGot);
}

/** moveBodyX's tick with the pull already worked out (tiltRev 14 leans the disc; every older stamp turns it). */
function moveBodyG(m: Maze, b: { x: number; y: number; vx: number; vy: number }, gx: number, gy: number, which: number, keysGot: number): void {
  const r = m.br;
  const c0 = cellOf(m, b.x, b.y);
  const ice = c0 >= 0 && m.ice?.[c0] === 1;
  // tiltRev 15: a pressure plate's dish draws the marble back to its centre and settles it.
  const dish = m.plates ? tiltDishOffset(m, b.x, b.y) : null;
  b.vx += dish ? gx - tiltDishPull(dish.ox) : gx;
  b.vy += dish ? gy - tiltDishPull(dish.oy) : gy;
  const cap = ice ? TILT_X_ICE_CAP : SPEED_CAP;
  const drag = dish ? TILT_PLATE.damp : 64;
  b.vx = clampInt(ice ? b.vx : b.vx - Math.trunc(b.vx / drag), -cap, cap);
  b.vy = clampInt(ice ? b.vy : b.vy - Math.trunc(b.vy / drag), -cap, cap);
  let c = c0;
  if (c >= 0) {
    const i = c % m.n;
    let nx = b.x + b.vx;
    if (b.vx > 0 && nx + r > (i + 1) * m.cs && !canPassX(m, c, 0, which, keysGot)) {
      nx = (i + 1) * m.cs - r;
      b.vx = 0;
    } else if (b.vx < 0 && nx - r < i * m.cs && !canPassX(m, c, 2, which, keysGot)) {
      nx = i * m.cs + r;
      b.vx = 0;
    }
    b.x = nx;
  } else b.x += b.vx;
  c = cellOf(m, b.x, b.y);
  if (c >= 0) {
    const j = Math.trunc(c / m.n);
    let ny = b.y + b.vy;
    if (b.vy > 0 && ny + r > (j + 1) * m.cs && !canPassX(m, c, 1, which, keysGot)) {
      ny = (j + 1) * m.cs - r;
      b.vy = 0;
    } else if (b.vy < 0 && ny - r < j * m.cs && !canPassX(m, c, 3, which, keysGot)) {
      ny = j * m.cs + r;
      b.vy = 0;
    }
    b.y = ny;
  } else b.y += b.vy;
}

/** A finished maze's pace points: full at par or quicker, falling evenly to 0 at TILT_X_PACE_SLOW / 100 of par. */
export function tiltPacePoints(ticks: number, par: number): number {
  if (ticks <= par) return TILT_X_PACE_POINTS;
  const slow = Math.trunc((par * TILT_X_PACE_SLOW) / 100);
  if (ticks >= slow) return 0;
  return Math.trunc((TILT_X_PACE_POINTS * (slow - ticks) + (slow - par) - 1) / (slow - par));
}

/** A quick star's points, taken `elapsed` ticks after its maze began, `at` being its window (integer only). */
export function tiltQuickPoints(elapsed: number, at: number): number {
  if (elapsed <= at) return TILT_X_QUICK_POINTS;
  if (elapsed >= at + TILT_X_QUICK_TAIL) return 0;
  return Math.trunc((TILT_X_QUICK_POINTS * (at + TILT_X_QUICK_TAIL - elapsed) + TILT_X_QUICK_TAIL - 1) / TILT_X_QUICK_TAIL);
}

function stepX(state: TiltState, input: ArcadeInputEvent | null): TiltState {
  if (isOver(state)) return state;
  const tick = state.tick + 1;
  let s: TiltState = { ...state, tick };
  if (s.lean) {
    // tiltRev 14: the pad leans the disc on two axes; turning drags are not part of its game.
    if (input !== null && input.k === TILT_INPUT_LEAN) {
      const v = tiltLeanOf(input.a - TILT_LEAN_R, input.b - TILT_LEAN_R);
      s.lx = v.lx;
      s.ly = v.ly;
    }
  } else if (input !== null && input.k === TILT_INPUT_DRAG) {
    if (input.c !== s.lastC) s.lastC = input.c;
    else s.angle = (s.angle + (input.a - s.lastA) * ANG_PER_PX) & 65535;
    s.lastA = input.a;
  }
  const m = s.list[s.level]!;
  const keysGot = s.keysGot ?? 0;
  // A marble back at its start after a fall rolls again once its hold is over.
  const rollA = !s.aHome && tick > (s.holdA ?? 0);
  const rollB = !!s.b && !s.bHome && tick > (s.holdB ?? 0);
  const gx = s.lean ? Math.trunc((GRAVITY * (s.lx ?? 0)) / TILT_LEAN_R) : 0;
  const gy = s.lean ? Math.trunc((GRAVITY * (s.ly ?? 0)) / TILT_LEAN_R) : 0;
  if (rollA) {
    const ball = { x: s.x, y: s.y, vx: s.vx, vy: s.vy };
    if (s.lean) moveBodyG(m, ball, gx, gy, 0, keysGot);
    else moveBodyX(m, ball, s.angle, 0, keysGot);
    s.x = ball.x;
    s.y = ball.y;
    s.vx = ball.vx;
    s.vy = ball.vy;
  }
  if (rollB) {
    const ball = { ...s.b! };
    if (s.lean) moveBodyG(m, ball, gx, gy, 1, keysGot);
    else moveBodyX(m, ball, s.angle, 1, keysGot);
    s.b = ball;
  }
  const live: { x: number; y: number }[] = [];
  const fall = () => {
    s.falls = (s.falls ?? 0) + 1;
    s.fallTick = tick;
  };
  if (rollA) {
    const now = cellOf(m, s.x, s.y);
    if (now < 0) {
      s.aHome = 1;
      s.cupped = (s.cupped ?? 0) + 1;
    } else if (inPit(m, now, s.x, s.y)) {
      fall();
      const p = startPos(m);
      s.x = p.x;
      s.y = p.y;
      s.vx = 0;
      s.vy = 0;
      s.holdA = tick + TILT_X_FALL_HOLD;
    } else live.push({ x: s.x, y: s.y });
  }
  if (rollB) {
    const now = cellOf(m, s.b!.x, s.b!.y);
    if (now < 0) {
      s.bHome = 1;
      s.cupped = (s.cupped ?? 0) + 1;
    } else if (inPit(m, now, s.b!.x, s.b!.y)) {
      fall();
      s.b = { ...startPos2(m), vx: 0, vy: 0 };
      s.holdB = tick + TILT_X_FALL_HOLD;
    } else live.push({ x: s.b!.x, y: s.b!.y });
  }
  const q = m.keyReach ?? Math.trunc(m.cs / 3);
  const near = (p: { x: number; y: number }) => live.some((ball) => Math.abs(ball.x - p.x) < q && Math.abs(ball.y - p.y) < q);
  // Keys: a rolling marble over the key's cell centre opens its gate.
  (m.keys ?? []).forEach((c, k) => {
    if ((s.keysGot ?? 0) & (1 << k) || !near(cellCentre(m, c))) return;
    s.keysGot = (s.keysGot ?? 0) | (1 << k);
    s.keysTaken = (s.keysTaken ?? 0) + 1;
    s.keyTick = tick;
  });
  // tiltRev 15: the dishes and their gates, once the marbles have moved.
  if (m.plates) stepPlates(s, m, live);
  // Gold stars, as tiltRev 4.
  const stars = m.stars ?? [];
  if (stars.length && live.length) {
    for (let k = 0; k < stars.length; k++) {
      if (s.starGot?.[k] || !near(tiltStarPoint(m, k))) continue;
      s.starGot = [...(s.starGot ?? [])];
      s.starGot[k] = 1;
      s.stars = (s.stars ?? 0) + 1;
      s.starTick = tick;
    }
  }
  // Quick stars: each there until its window and tail have run out from the maze's start.
  const quick = m.quick ?? [];
  const elapsed = tick - (s.mazeAt ?? 0);
  if (quick.length && live.length) {
    for (let k = 0; k < quick.length; k++) {
      if (s.quickGot?.[k]) continue;
      const pts = tiltQuickPoints(elapsed, m.quickAt?.[k] ?? 0);
      if (pts <= 0 || !near(cellCentre(m, quick[k]!))) continue;
      s.quickGot = [...(s.quickGot ?? [])];
      s.quickGot[k] = 1;
      s.quickTaken = (s.quickTaken ?? 0) + 1;
      s.quickPts = (s.quickPts ?? 0) + pts;
      s.quickTick = tick;
    }
  }
  if (s.aHome && (!s.b || s.bHome)) {
    s.mazes += 1;
    s.pace = (s.pace ?? 0) + tiltPacePoints(elapsed, m.par ?? 1);
    // The run's last maze (3 on tiltRev 8 and 9, 4 on tiltRev 10).
    if (s.mazes >= s.list.length) {
      s.ended = 1;
      s.endedTick = tick;
      return s;
    }
    s = enterMazeX(s, s.level + 1);
  }
  return endAtTime(s, tick);
}

/** Ticks left before a quick star of the maze being played is gone (0 once it is; render and bots read it). */
export function tiltQuickLeftX(s: TiltState, k: number): number {
  const m = s.list[s.level];
  if (!m) return 0;
  return Math.max(0, (m.quickAt?.[k] ?? 0) + TILT_X_QUICK_TAIL - (s.tick - (s.mazeAt ?? 0)));
}

/** Ticks left on a quick star's full-points window (0 once its points have started to fall). */
export function tiltQuickFullLeftX(s: TiltState, k: number): number {
  const m = s.list[s.level];
  if (!m) return 0;
  return Math.max(0, (m.quickAt?.[k] ?? 0) - (s.tick - (s.mazeAt ?? 0)));
}

/** Ticks left to the maze being played's par (0 once past it). */
export function tiltParLeftX(s: TiltState): number {
  const m = s.list[s.level];
  if (!m) return 0;
  return Math.max(0, (m.par ?? 0) - (s.tick - (s.mazeAt ?? 0)));
}

/** Progress (0–39) in the maze being played: tiltMazeProgress on the expansion's scale. */
export function tiltMazeProgressX(s: TiltState): number {
  const m = s.list[s.level];
  if (!m || s.mazes >= TILT_X_MAZES) return 0;
  const d = tiltExitDist(m);
  const share = (home: number | undefined, x: number, y: number, dist: number[], d0: number) => {
    if (home) return 1;
    const c = cellOf(m, x, y);
    const left = c >= 0 ? dist[c]! : 0;
    return left < 0 ? 0 : Math.max(0, Math.min(1, (d0 - left) / d0));
  };
  const pa = share(s.aHome, s.x, s.y, d.a, d.a0);
  const pb = d.b && s.b ? share(s.bHome, s.b.x, s.b.y, d.b, d.b0) : null;
  const p = pb === null ? pa : (pa + pb) / 2;
  // The maze's key counts too (a run that has opened its gate has made progress, wherever its marble is).
  const key = s.keysGot ? TILT_X_KEY_UNITS : 0;
  return Math.max(0, Math.min(TILT_X_PROGRESS, Math.floor(TILT_X_PROGRESS * p) + key));
}

function tiltTrackX(_prev: TiltState, next: TiltState): TiltState {
  const same = next.progMaze === next.mazes;
  const best = same ? (next.prog ?? 0) : 0;
  const now = tiltMazeProgressX(next);
  if (same && now <= best) return next;
  return { ...next, prog: Math.max(best, now), progMaze: next.mazes };
}

/** Quick stars on the three mazes of a tiltRev 8 state (0 on older rounds). */
export function tiltTotalQuick(state: TiltState): number {
  return state.xp ? state.list.reduce((n, m) => n + (m.quick?.length ?? 0), 0) : 0;
}

/** The skill points so far: quick-star points and the finished mazes' pace (raw, before TILT_X_SKILL_PAY). */
export function tiltSkillRaw(state: TiltState): number {
  return clampInt((state.quickPts ?? 0) + (state.pace ?? 0), 0, TILT_X_SKILL_RAW);
}

/** The feature bonus: the skill points paid on TILT_X_SKILL_PAY (0–50). */
export function tiltSkillPaid(state: TiltState): number {
  return bandPoints(state.lift ? TILT_V9_SKILL_PAY : TILT_X_SKILL_PAY, tiltSkillRaw(state));
}

export function tiltXBandParts(state: TiltState): BandParts {
  const mazes = clampInt(state.mazes, 0, TILT_X_MAZES);
  const prog = mazes < TILT_X_MAZES && state.progMaze === mazes ? clampInt(state.prog ?? 0, 0, TILT_X_PROGRESS) : 0;
  const stars = clampInt(state.stars ?? 0, 0, TILT_X_MAZES * TILT_X_STARS);
  const units = TILT_X_MAZE_UNITS * mazes + prog + TILT_X_STAR_UNITS * stars;
  const finished = mazes >= TILT_X_MAZES;
  const finish = finished ? BAND_FINISH_BONUS : 0;
  const skill = tiltSkillPaid(state);
  const words = [finished ? `All ${TILT_X_MAZES} mazes +${finish}` : "", skill > 0 ? `Quick stars and pace +${skill}` : ""].filter(Boolean);
  return {
    units,
    points: bandPoints(state.lift ? TILT_V9_BAND_CURVE : TILT_V8_BAND_CURVE, units),
    bonus: finish + skill,
    penalty: 0,
    finished,
    text: `${mazes} / ${TILT_X_MAZES} mazes${finished ? "" : ` + ${Math.round((100 * prog) / TILT_X_PROGRESS)}% of the next`} · ${stars} stars`,
    bonusText: words.join(" · ") || "Bonus",
  };
}

/** tiltRev 8's score: the base curve, the finish bonus and the paid skill points, 0–200 (no input scores 0). */
function scoreX(state: TiltState): number {
  return bandTotal(tiltXBandParts(state), Boolean(state.acted), 200);
}

export const tiltExpandGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = {
  ...tiltRev2Game,
  init: initX,
  step: bandStep(stepX, tiltTrackX),
  score: scoreX,
};

/** True when every maze a seed deals on tiltRev 8 has every key and both cups reachable (the server deals only such seeds). */
export function tiltSeedReachableX(seed: number): boolean {
  return mazesX(seed).every((m) => tiltCupReachableX(m, 0) && tiltCupReachableX(m, 1));
}

/**
 * True when every tiltRev 8 maze of a seed is fully dealt: a key and gate, exactly TILT_X_STARS gold stars and
 * TILT_X_QUICK quick stars, and pars that fit the run (the server deals only such seeds, so every run offers
 * the same count of everything).
 */
export function tiltSeedFullX(seed: number): boolean {
  const list = mazesX(seed);
  const parSum = list.reduce((t, m) => t + (m.par ?? TILT_RUN_TICKS), 0);
  return parSum <= TILT_X_PAR_RUN && list.every((m) => (m.keys?.length ?? 0) > 0 && (m.stars?.length ?? 0) === TILT_X_STARS && (m.quick?.length ?? 0) === TILT_X_QUICK);
}

/** The three pars together must leave this much of the run (a par run finishes with time to spare). */
export const TILT_X_PAR_RUN = TILT_RUN_TICKS - 5 * TICKS_PER_SECOND;

/**
 * The perfect-play ceiling of a seed: what a run that takes every gold and quick star within its window and
 * finishes every maze at par scores (every item is reachable, tiltSeedReachableX, and the pars fit the run).
 */
export function tiltCeilingX(seed: number): number {
  const list = mazesX(seed);
  const stars = list.reduce((t, m) => t + (m.stars?.length ?? 0), 0);
  const quickPts = list.reduce((t, m) => t + (m.quick?.length ?? 0) * TILT_X_QUICK_POINTS, 0);
  const parSum = list.reduce((t, m) => t + (m.par ?? TILT_RUN_TICKS), 0);
  const fits = parSum <= TILT_RUN_TICKS && tiltSeedReachableX(seed);
  const units = TILT_X_MAZE_UNITS * (fits ? TILT_X_MAZES : 0) + TILT_X_STAR_UNITS * Math.min(stars, TILT_X_MAZES * TILT_X_STARS);
  const raw = Math.min(TILT_X_SKILL_RAW, quickPts + (fits ? TILT_X_MAZES * TILT_X_PACE_POINTS : 0));
  return Math.min(200, bandPoints(TILT_V8_BAND_CURVE, units) + (fits ? BAND_FINISH_BONUS : 0) + bandPoints(TILT_X_SKILL_PAY, raw));
}

/** The dealer's rule for a tiltRev 8 seed: every key and cup reachable and every maze fully dealt. */
export function tiltDealableX(seed: number): boolean {
  return tiltSeedReachableX(seed) && tiltSeedFullX(seed);
}

/** A dealable seed from `seed` on (the next ones by a fixed step; tools and checks deal the way rooms do). */
export function tiltDealSeedX(seed: number): number {
  let s = seed | 0;
  for (let k = 0; k < 400 && !tiltDealableX(s); k++) s = (((Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0) % 0x7ffffffe) + 1;
  return s;
}

/** Path distance (cells) from every cell to `target` with the gates of keys not in `keysGot` shut (tools and checks read it; -1 where cut off). */
export function tiltFieldX(m: Maze, target: number, keysGot: number): number[] {
  const dist = new Array<number>(m.n * m.n).fill(-1);
  dist[target] = 0;
  const queue = [target];
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q]!;
    for (let d = 0; d < 4; d++) {
      const i = (c % m.n) + DX[d]!;
      const j = Math.trunc(c / m.n) + DY[d]!;
      if (i < 0 || j < 0 || i >= m.n || j >= m.n || !m.inside[j * m.n + i]) continue;
      const nc = j * m.n + i;
      if (dist[nc]! >= 0 || !canPassX(m, c, d, 0, keysGot)) continue;
      dist[nc] = dist[c]! + 1;
      queue.push(nc);
    }
  }
  return dist;
}

/* ================= tiltRev 9 (27 Oct 2026): the lifted curves ================= */

/**
 * tiltRev 9 (Joe's phone notes, 27 Oct 2026: Tilt's scores read low; docs/arcade-phone-notes-oct-2026.md): tiltRev 8's
 * mazes, rules, features and play exactly, so a tiltRev 8 log replays tick for tick; only the two curves change.
 * The base curve gives more for the same units through the middle (150 units still 140, so the ceiling stays 200)
 * and the skill pay a little more for a few skill points (the full 50 still needs TILT_X_SKILL_RAW). Every run
 * scores at least what it did on tiltRev 8, and a better run never less than a worse one. States add `lift: 1`
 * (not in the checkpoint checksum: play is unchanged).
 */
export const TILT_REV_LIFT = 9;
export const TILT_V9_BAND_CURVE = bandCurve([0, 2, 40, 80, 100, 120, 130, 140, 150], [0, 5, 30, 62, 78, 98, 116, 132, 140]);
export const TILT_V9_SKILL_PAY = bandCurve([0, 15, 25, 35, 45, 52, 60], [0, 10, 16, 36, 38, 48, 50]);

export const tiltLiftGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = {
  ...tiltExpandGame,
  init: (seed) => ({ ...initX(seed), lift: 1 }),
};

/** True for the revisions that play the expansion's mazes (tiltRev 8, and tiltRev 9 on its lifted curves; tiltRev 13, D6, plays tiltRev 12's). */
export function tiltIsExpand(rev?: number | null): boolean {
  return rev === TILT_REV_EXPAND || rev === TILT_REV_LIFT || rev === TILT_REV_STD || rev === TILT_REV_PAR || rev === TILT_REV_BIG || rev === TILT_REV_THREE || rev === TILT_REV_LEAN || rev === TILT_REV_PLATES || rev === TILT_REV_TIMED;
}

/* ================= tiltRev 10 (29 Oct 2026): the arcade scoring standard ================= */

/**
 * tiltRev 10 (the arcade scoring standard, batch A; docs/arcade-standard/tilt.md). Play:
 *  - mazes 1–3 are tiltRev 9's exactly (the same carve, holes, keys and gates, ice, cups, amber marble and gold
 *    stars from the same streams), less the quick stars (tiltRev 10 pays no window or pace);
 *  - then a 4th maze (`buildMazeS`, its own PRNG stream from the seed, so mazes 1–3 are untouched): a smaller disc
 *    (TILT_S4_SIZE cells across at TILT_S4_CELL px) with a tighter, more packed passage net, the blue marble only,
 *    no holes, stars, keys, gates or ice. Its carve is a spanning tree of the disc's cells, so its cup is always
 *    reachable from the start (tiltSeedReachableS proves it per seed).
 * Score (straight lines, no curves), 200 in all:
 *  - core up to 140: 35 a finished maze, and in the maze being played up to 5 for how close the marbles got to its
 *    exit (path distance, best reached; 30 + 5 = 35 once finished);
 *  - all four mazes: 10, and speed up to 20 (full when all four are done by 75 s, falling evenly to 0 at the buzzer);
 *  - gold stars up to 30, split evenly over the gold stars of mazes 1–3 (10 each on every dealt seed).
 * A fall into a black hole costs time as before (no points). Any input scores at least 1. States add `std: 1`.
 */
export const TILT_REV_STD = 10;
/** The fourth maze: cells across, px a cell, the blue route's length its cup is placed nearest, and the ball's radius (% of a cell). */
export const TILT_S4_SIZE = 19;
export const TILT_S4_CELL = 16;
export const TILT_S4_ROUTE = 56;
export const TILT_S4_BALL = 34;
/** Mazes on tiltRev 10. */
export const TILT_S_MAZES = 4;
/** Core: a finished maze, and the most the maze being played's progress pays. */
export const TILT_S_MAZE_POINTS = 30;
export const TILT_S_PROGRESS_POINTS = 5;
export const TILT_S_CORE_MAX = TILT_S_MAZES * (TILT_S_MAZE_POINTS + TILT_S_PROGRESS_POINTS);
/** Progress is tracked in thousandths of the start-to-exit path. */
export const TILT_S_PROGRESS_SCALE = 1000;
/** All four mazes: the flat finish and the speed part (full by TILT_S_SPEED_FULL ticks, 0 at the buzzer). */
export const TILT_S_FINISH_POINTS = 10;
export const TILT_S_SPEED_POINTS = 20;
export const TILT_S_SPEED_FULL = 75 * TICKS_PER_SECOND;
/** Gold stars, split evenly over the gold stars of mazes 1–3. */
export const TILT_S_STAR_POINTS = 30;
/** The core's straight line (points = core points; the "?" help and LIVE_BANDS read it). */
export const TILT_V10_BAND_CURVE = bandCurve([0, TILT_S_CORE_MAX], [0, TILT_S_CORE_MAX]);

/** The fourth maze: tiltRev 8's growing-tree carve on a smaller, tighter disc; no holes; the cup the rim cell whose route is nearest TILT_S4_ROUTE. */
function buildMazeS(draw: (n: number) => number): Maze {
  const n = TILT_S4_SIZE;
  const csPx = TILT_S4_CELL;
  const cs = csPx * FP;
  const half = Math.trunc((n * csPx) / 2);
  const lim = half - Math.trunc(csPx / 2);
  const inside: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i * csPx + Math.trunc(csPx / 2) - half;
      const y = j * csPx + Math.trunc(csPx / 2) - half;
      inside.push(x * x + y * y <= lim * lim ? 1 : 0);
    }
  const wallR = new Array<number>(n * n).fill(1);
  const wallD = new Array<number>(n * n).fill(1);
  const inCell = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && inside[j * n + i] === 1;
  const mid = Math.trunc(n / 2);
  const start = mid * n + mid;
  const seen = new Array<number>(n * n).fill(0);
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const at = draw(TILT_X_BRANCH) === 0 ? draw(stack.length) : stack.length - 1;
    const c = stack[at]!;
    const ci = c % n;
    const cj = Math.trunc(c / n);
    const options: number[] = [];
    for (let d = 0; d < 4; d++) {
      const ni = ci + DX[d]!;
      const nj = cj + DY[d]!;
      if (inCell(ni, nj) && !seen[nj * n + ni]) options.push(d);
    }
    if (!options.length) {
      stack.splice(at, 1);
      continue;
    }
    const d = options[draw(options.length)]!;
    const nc = (cj + DY[d]!) * n + ci + DX[d]!;
    if (d === 0) wallR[c] = 0;
    else if (d === 1) wallD[c] = 0;
    else if (d === 2) wallR[nc] = 0;
    else wallD[nc] = 0;
    seen[nc] = 1;
    stack.push(nc);
  }
  const base: Maze = { n, cs, inside, wallR, wallD, pits: [], start, exit: start, exitDir: 0, br: Math.trunc((cs * TILT_S4_BALL) / 100), crevice: -1, gateDir: -1, lock: -1 };
  const { dist } = bfsFrom(base, start);
  let far = -1;
  let farDir = 0;
  for (let c = 0; c < n * n; c++) {
    if (!inside[c]) continue;
    for (let d = 0; d < 4; d++) {
      if (inCell((c % n) + DX[d]!, Math.trunc(c / n) + DY[d]!)) continue;
      const off = Math.abs(dist[c]! - TILT_S4_ROUTE);
      if (far < 0 || off < Math.abs(dist[far]! - TILT_S4_ROUTE)) {
        far = c;
        farDir = d;
      }
      break;
    }
  }
  return { ...base, exit: far, exitDir: farDir, stars: [], starXY: [], start2: -1, exit2: -1, exitDir2: -1, keys: [], gates: [], ice: new Array<number>(n * n).fill(0), quick: [], quickAt: [], par: 0 };
}

const cacheS = new Map<number, Maze[]>();

/** The four tiltRev 10 mazes of a seed (cached): tiltRev 9's three without quick stars, then the fourth from its own stream. */
function mazesS(seed: number): Maze[] {
  let list = cacheS.get(seed | 0);
  if (!list) {
    let rng = (seed ^ 0x4d5a_0004) | 0;
    const draw = (bound: number) => {
      const r = rngBelow(rng, bound);
      rng = r.state;
      return r.value;
    };
    list = [...mazesX(seed).map((m) => ({ ...m, quick: [], quickAt: [] })), buildMazeS(draw)];
    if (cacheS.size > 16) cacheS.clear();
    cacheS.set(seed | 0, list);
  }
  return list;
}

/** The four tiltRev 10 mazes a seed deals (the same for every player; checks and tools read them). */
export function tiltMazesS(seed: number): readonly Maze[] {
  return mazesS(seed);
}

/** True when the fourth maze is plain (no holes, stars, keys) and its cup reachable from its start (its carve is a spanning tree; checks prove it per seed). */
export function tiltSeedReachableS(seed: number): boolean {
  const m = mazesS(seed)[TILT_S_MAZES - 1]!;
  return tiltCupReachableX(m, 0) && m.pits.length === 0 && (m.stars?.length ?? 0) === 0 && (m.keys?.length ?? 0) === 0;
}

function initS(seed: number): TiltState {
  const base = init(seed);
  const list = mazesS(seed);
  return bandInit(enterMazeX({ ...base, rev: TILT_REV, list, stars: 0, cupped: 0, starTick: -1000, xp: 1, std: 1, quickPts: 0, quickTaken: 0, keysTaken: 0, keyTick: -1000, quickTick: -1000, falls: 0, fallTick: -1000, pace: 0 }, 0));
}

/** Progress in the maze being played, in thousandths of the start-to-exit path (averaged over its marbles; integer only). */
export function tiltMazeProgressS(s: TiltState): number {
  const m = s.list[s.level];
  if (!m || s.mazes >= s.list.length) return 0;
  const d = tiltExitDist(m);
  const share = (home: number | undefined, x: number, y: number, dist: number[], d0: number) => {
    if (home) return TILT_S_PROGRESS_SCALE;
    const c = cellOf(m, x, y);
    const left = c >= 0 ? dist[c]! : 0;
    return left < 0 ? 0 : clampInt(Math.trunc((TILT_S_PROGRESS_SCALE * (d0 - left)) / d0), 0, TILT_S_PROGRESS_SCALE);
  };
  const pa = share(s.aHome, s.x, s.y, d.a, d.a0);
  if (!d.b || !s.b) return pa;
  return Math.trunc((pa + share(s.bHome, s.b.x, s.b.y, d.b, d.b0)) / 2);
}

function tiltTrackS(_prev: TiltState, next: TiltState): TiltState {
  const same = next.progMaze === next.mazes;
  const best = same ? (next.prog ?? 0) : 0;
  const now = tiltMazeProgressS(next);
  if (same && now <= best) return next;
  return { ...next, prog: Math.max(best, now), progMaze: next.mazes };
}

/** Gold stars on offer in mazes 1–3 of a tiltRev 10 state. */
export function tiltStarsOnOfferS(state: TiltState): number {
  return state.list.slice(0, TILT_S_MAZES - 1).reduce((t, m) => t + (m.stars?.length ?? 0), 0);
}

/** tiltRev 10's parts: core (mazes and progress), finish, speed and gold stars (integer only). */
export function tiltStdParts(state: TiltState): { core: number; finish: number; speed: number; stars: number; mazes: number; progress: number } {
  const mazes = clampInt(state.mazes, 0, TILT_S_MAZES);
  const finished = mazes >= TILT_S_MAZES;
  const prog = !finished && state.progMaze === mazes ? clampInt(state.prog ?? 0, 0, TILT_S_PROGRESS_SCALE) : 0;
  const progress = Math.trunc((TILT_S_PROGRESS_POINTS * prog) / TILT_S_PROGRESS_SCALE);
  const core = (TILT_S_MAZE_POINTS + TILT_S_PROGRESS_POINTS) * mazes + progress;
  const finish = finished ? TILT_S_FINISH_POINTS : 0;
  const end = clampInt(state.endedTick, 0, TILT_RUN_TICKS);
  const speed = finished ? (end <= TILT_S_SPEED_FULL ? TILT_S_SPEED_POINTS : Math.trunc((TILT_S_SPEED_POINTS * (TILT_RUN_TICKS - end)) / (TILT_RUN_TICKS - TILT_S_SPEED_FULL))) : 0;
  const offer = tiltStarsOnOfferS(state);
  const got = clampInt(state.stars ?? 0, 0, offer);
  const stars = stdLine(TILT_S_STAR_POINTS, got, offer);
  return { core, finish, speed, stars, mazes, progress };
}

export function tiltStdBandParts(state: TiltState): BandParts {
  if (state.parClean) return tiltParBandParts(state);
  const p = tiltStdParts(state);
  const finished = p.mazes >= TILT_S_MAZES;
  const offer = tiltStarsOnOfferS(state);
  const words = [`Gold stars ${clampInt(state.stars ?? 0, 0, offer)} / ${offer} +${p.stars}`, finished ? `all ${TILT_S_MAZES} mazes +${p.finish} · speed +${p.speed}` : ""].filter(Boolean);
  return {
    units: p.core,
    points: p.core,
    bonus: p.finish + p.speed + p.stars,
    penalty: 0,
    finished,
    text: `${p.mazes} / ${TILT_S_MAZES} mazes × ${TILT_S_MAZE_POINTS + TILT_S_PROGRESS_POINTS}${finished ? "" : ` + ${p.progress} for progress in maze ${p.mazes + 1}`}`,
    bonusText: words.join(" · "),
  };
}

/** tiltRev 10's score: core + finish + speed + gold stars, 0–200; any input scores at least 1, none scores 0. */
function scoreS(state: TiltState): number {
  const p = tiltStdParts(state);
  return stdFinal(p.core + p.finish + p.speed + p.stars, Boolean(state.acted));
}

export const tiltStdGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = {
  ...tiltExpandGame,
  init: initS,
  step: bandStep(stepX, tiltTrackS),
  score: scoreS,
};

/* ================= tiltRev 11 (3 Nov 2026): par times and a clean run, no gold stars ================= */

/**
 * tiltRev 11 (docs/arcade-standard/tilt.md "tiltRev 11"; Joe: the stars go, par times and a clean run come in).
 * Play is tiltRev 10's exactly (the same four mazes from the same seed streams, the same carve, holes, keys and gates,
 * ice, cups and amber marble, the same physics and falls) less the gold stars of mazes 1–3: none is dealt, drawn or
 * scored. Each maze carries a par (`Maze.par`, ticks), fixed from the maze alone (tiltParT: the shortest walk over its
 * key to the blue cup, its turns and the amber marble's route, cell times scaled by the maze's cell size), so it is the
 * same for every player. Score (straight lines and fixed amounts), 200 in all:
 *  - core up to TILT_P_CORE_MAX: TILT_P_MAZE_POINTS + TILT_P_PROGRESS_POINTS a finished maze, and in the maze being
 *    played up to TILT_P_PROGRESS_POINTS for how close the marbles got to its exit (tiltRev 10's progress);
 *  - par: TILT_P_PAR_POINTS for each maze finished within its par (from the maze's start to both marbles home);
 *  - clean run: TILT_P_CLEAN_POINTS ÷ 4 for each maze finished before the run's first fall into a black hole (all
 *    four with no fall: the whole part); a fall never costs core, only the clean credit still to come;
 *  - speed up to TILT_P_SPEED_POINTS, only once all four mazes are done (full by TILT_P_SPEED_FULL, falling evenly to 0
 *    at the buzzer). tiltRev 10's flat "all four mazes" part is folded into it (the tuning measured no gain from it).
 * Any input scores at least 1, none 0 (stdFinal). States add `parClean: 1` (with `std: 1`, tiltRev 10's marker) and
 * the counters `parsMet` and `cleanTo`, folded into the checkpoint checksum after tiltRev 10's marker.
 */
export const TILT_REV_PAR = 11;
/**
 * Core: a finished maze, and the most the maze being played's progress pays (a finished maze counts both, 35). The
 * progress share is larger than tiltRev 10's (5): the core is mostly a straight line on the way covered through the
 * four mazes, so a run deep into its next maze is told apart from one that has just begun it.
 */
export const TILT_P_MAZE_POINTS = 15;
export const TILT_P_PROGRESS_POINTS = 20;
export const TILT_P_CORE_MAX = TILT_S_MAZES * (TILT_P_MAZE_POINTS + TILT_P_PROGRESS_POINTS);
/** Par: a fixed amount for each maze finished within its par. */
export const TILT_P_PAR_POINTS = 6;
export const TILT_P_PAR_MAX = TILT_S_MAZES * TILT_P_PAR_POINTS;
/** Clean run: the whole part for all four mazes with no fall, an even share for each maze finished before the first. */
export const TILT_P_CLEAN_POINTS = 12;
/** Speed, once all four mazes are done: full by TILT_P_SPEED_FULL ticks, falling evenly to 0 at the buzzer. */
export const TILT_P_SPEED_POINTS = 24;
export const TILT_P_SPEED_FULL = 60 * TICKS_PER_SECOND;
/**
 * Par's walk times (ticks): a start allowance (reading the maze), each cell of the walk (TILT_P_PAR_CELL_T for a
 * 30 px cell, in proportion for other sizes), each turn of the walk, each cell of the amber marble's route, then
 * scaled by TILT_P_PAR_SCALE / 100. Integer only.
 */
export const TILT_P_PAR_T0 = 90;
export const TILT_P_PAR_CELL_T = 8;
export const TILT_P_PAR_TURN_T = 6;
export const TILT_P_PAR_AMBER_T = 14;
export const TILT_P_PAR_SCALE = 150;
/** The core's straight line (points = core points; the "?" help and LIVE_BANDS read it). */
export const TILT_V11_BAND_CURVE = bandCurve([0, TILT_P_CORE_MAX], [0, TILT_P_CORE_MAX]);

/** A tiltRev 11 maze's par (ticks), from the maze alone: its shortest walk over its key(s) to the blue cup and the amber route. */
export function tiltParT(m: Maze, scale: number = TILT_P_PAR_SCALE): number {
  const w = tiltParWalksX({ ...m, stars: [], quick: [] });
  const cells = Math.max(0, w.tour.length - 1);
  const amberCells = Math.max(0, w.amber.length - 1);
  const px = Math.trunc(m.cs / FP);
  const t = TILT_P_PAR_T0 + Math.trunc((TILT_P_PAR_CELL_T * cells * px) / 30) + TILT_P_PAR_TURN_T * tiltWalkTurnsX(m, w.tour) + Math.trunc((TILT_P_PAR_AMBER_T * amberCells * px) / 30);
  return Math.trunc((t * scale) / 100);
}

const cacheP = new Map<number, Maze[]>();

/** The four tiltRev 11 mazes of a seed (cached): tiltRev 10's with no gold stars, each with its tiltRev 11 par. */
function mazesP(seed: number): Maze[] {
  let list = cacheP.get(seed | 0);
  if (!list) {
    list = mazesS(seed).map((m) => {
      const bare: Maze = { ...m, stars: [], starXY: [] };
      return { ...bare, par: tiltParT(bare) };
    });
    if (cacheP.size > 16) cacheP.clear();
    cacheP.set(seed | 0, list);
  }
  return list;
}

/** The four tiltRev 11 mazes a seed deals (the same for every player; checks and tools read them). */
export function tiltMazesP(seed: number): readonly Maze[] {
  return mazesP(seed);
}

function initP(seed: number): TiltState {
  const base = init(seed);
  const list = mazesP(seed);
  return bandInit(enterMazeX({ ...base, rev: TILT_REV, list, stars: 0, cupped: 0, starTick: -1000, xp: 1, std: 1, parClean: 1, parsMet: 0, mazeTicks: [], quickPts: 0, quickTaken: 0, keysTaken: 0, keyTick: -1000, quickTick: -1000, falls: 0, fallTick: -1000, pace: 0 }, 0));
}

/** One tiltRev 11 tick: tiltRev 10's, then the par of a maze just finished and the run's first fall. */
function stepP(state: TiltState, input: ArcadeInputEvent | null): TiltState {
  const next = stepX(state, input);
  if (next === state) return next;
  let out = next;
  if (next.mazes > state.mazes) {
    const took = next.tick - (state.mazeAt ?? 0);
    const par = state.list[state.level]?.par ?? 0;
    out = { ...out, mazeTicks: [...(state.mazeTicks ?? []), took], parsMet: (state.parsMet ?? 0) + (took <= par ? 1 : 0) };
  }
  if ((state.falls ?? 0) === 0 && (next.falls ?? 0) > 0 && state.cleanTo === undefined) out = { ...out, cleanTo: state.mazes };
  return out;
}

/** Ticks left to the maze being played's par on tiltRev 11 (0 once past it; the HUD reads it). */
export function tiltParLeftP(s: TiltState): number {
  return tiltParLeftX(s);
}

/** tiltRev 11's parts: core (mazes and progress), par, clean run, finish and speed (integer only). */
export function tiltParParts(state: TiltState): { core: number; par: number; clean: number; speed: number; mazes: number; progress: number; parsMet: number; cleanMazes: number } {
  // A level's run (stage 3) has its own maze count and speed line; tiltLevelParts reduces to the formula below at four
  // mazes and 60 s, but Normal keeps its own lines exactly.
  if (state.lvl) return tiltLevelParts(state);
  // tiltRev 13's Normal: tiltRev 12's first three mazes, each part over three, speed full by 55 s.
  if (state.three) return tiltPartsOver(state, TILT_T_SPEED_FULL_S * TICKS_PER_SECOND);
  const mazes = clampInt(state.mazes, 0, TILT_S_MAZES);
  const finished = mazes >= TILT_S_MAZES;
  const prog = !finished && state.progMaze === mazes ? clampInt(state.prog ?? 0, 0, TILT_S_PROGRESS_SCALE) : 0;
  const progress = Math.trunc((TILT_P_PROGRESS_POINTS * prog) / TILT_S_PROGRESS_SCALE);
  const core = (TILT_P_MAZE_POINTS + TILT_P_PROGRESS_POINTS) * mazes + progress;
  const parsMet = clampInt(state.parsMet ?? 0, 0, mazes);
  const par = TILT_P_PAR_POINTS * parsMet;
  const cleanMazes = clampInt(state.cleanTo ?? mazes, 0, mazes);
  const clean = stdLine(TILT_P_CLEAN_POINTS, cleanMazes, TILT_S_MAZES);
  const end = clampInt(state.endedTick, 0, TILT_RUN_TICKS);
  const speed = finished ? (end <= TILT_P_SPEED_FULL ? TILT_P_SPEED_POINTS : Math.trunc((TILT_P_SPEED_POINTS * (TILT_RUN_TICKS - end)) / (TILT_RUN_TICKS - TILT_P_SPEED_FULL))) : 0;
  return { core, par, clean, speed, mazes, progress, parsMet, cleanMazes };
}

export function tiltParBandParts(state: TiltState): BandParts {
  if (state.plate) return tiltPlateBandParts(state);
  const p = tiltParParts(state);
  // A level's run counts its own mazes (stage 3), as does tiltRev 13's Normal (three); every tiltRev 11 and 12 Normal run has TILT_S_MAZES.
  const all = state.lvl || state.three ? state.list.length : TILT_S_MAZES;
  const finished = p.mazes >= all;
  const words = [
    `Par ${p.parsMet} / ${p.mazes} mazes +${p.par}`,
    `clean ${p.cleanMazes} / ${all} +${p.clean}`,
    finished ? `all ${all} mazes · speed +${p.speed}` : "",
  ].filter(Boolean);
  return {
    units: p.core,
    points: p.core,
    bonus: p.par + p.clean + p.speed,
    penalty: 0,
    finished,
    text: state.lvl || state.three
      ? `${p.mazes} / ${all} mazes${finished ? "" : ` + ${p.progress} for progress in maze ${p.mazes + 1}`}`
      : `${p.mazes} / ${TILT_S_MAZES} mazes × ${TILT_P_MAZE_POINTS + TILT_P_PROGRESS_POINTS}${finished ? "" : ` + ${p.progress} for progress in maze ${p.mazes + 1}`}`,
    bonusText: words.join(" · "),
  };
}

/** tiltRev 11's score: core + par + clean + speed, 0–200; any input scores at least 1, none scores 0. */
export function tiltParScore(state: TiltState): number {
  const p = tiltParParts(state);
  return stdFinal(p.core + p.par + p.clean + p.speed, Boolean(state.acted));
}

export const tiltParGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = {
  ...tiltStdGame,
  init: initP,
  step: bandStep(stepP, tiltTrackS),
  score: tiltParScore,
};

/* ================= tiltRev 12 (3 Nov 2026): bigger marbles, cups and keys ================= */

/**
 * tiltRev 12 (Joe's audit of Tilt, 3 Nov 2026; docs/arcade-standard/tilt.md "tiltRev 12"): tiltRev 11's four mazes,
 * pars, rules and parts exactly (the same carve, holes, keys and gates, ice, cups and amber marble from the same seed
 * streams; core 140, par 24, clean run 12, speed 24), with bigger pieces:
 *  - the marbles' radius (the collision radius, drawn exactly) is TILT_B_BALL % of a cell in mazes 1–3 (tiltRev 11:
 *    28 %, 8.4 px of a 30 px cell; now 12.3 px, 1.46×) and TILT_B_BALL4 % in maze 4 (34 %, 5.4 px of a 16 px cell;
 *    now 7.2 px, 1.32×), still under half a cell, so every passage the carve opened is passable as before;
 *  - a key is taken when a rolling marble's centre comes within TILT_B_KEY_REACH % of a cell of the key's centre on
 *    each axis (cs / 3 before), the key drawn that size;
 *  - the cups are drawn TILT_B_CUP % of the marble's radius (display only: a marble is home, as before, once its
 *    centre leaves the maze through its exit).
 * Rooms deal it from its own proved deal (src/lib/duel/tiltDealV12.server.ts: bank seeds the oracle played to exactly
 * 200 through the server's replay on this stamp). States add `big: 1` (with tiltRev 11's markers), folded into the
 * checkpoint checksum after tiltRev 11's counters.
 */
export const TILT_REV_BIG = 12;
/** Marble radius, % of a cell: mazes 1–3 and maze 4. */
export const TILT_B_BALL = 41;
export const TILT_B_BALL4 = 45;
/** Key pickup reach, % of a cell (each axis, from the key cell's centre). */
export const TILT_B_KEY_REACH = 45;
/** The cup's radius, % of the marble's (display only; the renderer reads it). */
export const TILT_B_CUP = 160;
/** The core's straight line on tiltRev 12: tiltRev 11's (0 → 140; the "?" help and LIVE_BANDS read it). */
export const TILT_V12_BAND_CURVE = TILT_V11_BAND_CURVE;

const cacheB = new Map<number, Maze[]>();

/** The four tiltRev 12 mazes of a seed (cached): tiltRev 11's (pars included) with bigger marbles and keys. */
function mazesB(seed: number): Maze[] {
  let list = cacheB.get(seed | 0);
  if (!list) {
    list = mazesP(seed).map((m, i) => ({
      ...m,
      br: Math.trunc((m.cs * (i === TILT_S_MAZES - 1 ? TILT_B_BALL4 : TILT_B_BALL)) / 100),
      keyReach: Math.trunc((m.cs * TILT_B_KEY_REACH) / 100),
    }));
    if (cacheB.size > 16) cacheB.clear();
    cacheB.set(seed | 0, list);
  }
  return list;
}

/** The four tiltRev 12 mazes a seed deals (the same for every player; checks and tools read them). */
export function tiltMazesB(seed: number): readonly Maze[] {
  return mazesB(seed);
}

function initB(seed: number): TiltState {
  const base = init(seed);
  const list = mazesB(seed);
  return bandInit(enterMazeX({ ...base, rev: TILT_REV, list, stars: 0, cupped: 0, starTick: -1000, xp: 1, std: 1, parClean: 1, big: 1, parsMet: 0, mazeTicks: [], quickPts: 0, quickTaken: 0, keysTaken: 0, keyTick: -1000, quickTick: -1000, falls: 0, fallTick: -1000, pace: 0 }, 0));
}

/**
 * Ticks gone past the maze being played's par (0 while within it; the HUD's "Over par" reads it). A maze finished at
 * exactly its par still meets it (stepP's `took <= par`), so "Over par" shows only once the par has passed.
 */
export function tiltOverParT(s: TiltState): number {
  const m = s.list[s.level];
  if (!m || !m.par) return 0;
  return Math.max(0, s.tick - (s.mazeAt ?? 0) - m.par);
}

export const tiltBigGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = {
  ...tiltParGame,
  init: initB,
};

/* ================= Levels (the Strategy overhaul, stage 3, 15 Nov 2026) on tiltRev 12 ================= */

/**
 * Tilt's difficulty levels (docs/arcade-standard/tilt.md "Levels (stage 3)"; docs/design/difficulty/README.md). Normal is
 * tiltRev 12 exactly (no `level` on the puzzle, no `lvl` on the state). Easy, Hard and Expert deal tiltRev 12 with the
 * level on the puzzle; the sim builds the level's mazes from the seed on its own streams (TILT_LEVELS, salted by level)
 * with tiltRev 8's carve and decoration (sizes, holes, ice and amber marbles from the level's row), tiltRev 12's pieces
 * (marbles TILT_B_BALL % of a cell, keys TILT_B_KEY_REACH %) and tiltRev 11's par rule at the level's own scale. Play,
 * physics and falls are tiltRev 12's. Score: the same four parts summing to 200 (core 140, par 24, clean run 12, speed
 * 24), each split over the level's own maze count, speed full by the level's own time (tiltLevelParts).
 *
 * Joe's brief (15 Nov 2026): Easy 3 smaller mazes, 0–1 holes, no ice, two marbles on maze 3 only, a generous par;
 * Hard 4 mazes, 3–4 holes, 3–4 ice, two marbles on 2 of mazes 2–4, a stricter par; Expert 4 larger, 4 holes, 5 ice, two
 * marbles on 2–3 of mazes 2–4, the strictest par. Rooms deal each level from its own proved deal
 * (src/lib/duel/tiltDealLevels.server.ts, scripts/tilt-deal.ts --level=<l>).
 *
 * The GAME_LEVELS entry (src/lib/levels/gameLevels.ts) mirrors these settings as plain data; tilt-levels-check proves
 * the two the same. The sim reads only this table, so a stored round replays the same whatever the registry says.
 */
export type TiltLevel = "easy" | "hard" | "expert";
export const TILT_LEVEL_NAMES: readonly TiltLevel[] = ["easy", "hard", "expert"];
/** A level's code in the checkpoint checksum. */
export const TILT_LEVEL_CODE: Readonly<Record<TiltLevel, number>> = { easy: 1, hard: 3, expert: 4 };

/** One maze's carve: cells across (30 px cells), the blue route length its cup is placed nearest, and its holes. */
export interface TiltMazeShape {
  n: number;
  route: number;
  pits: number;
  /** D6's levels: a hole's least hops off the route (2 before: never a pocket beside the route; 1 lets it in). */
  pitHops?: number;
}

export interface TiltLevelSpec {
  /** Cells across (30 px cells), per maze. */
  sizes: readonly number[];
  /** The blue route's length (cells) each maze's cup is placed nearest. */
  routes: readonly number[];
  /** Black holes per maze. */
  pits: readonly number[];
  /** Ice patches per maze (TILT_X_ICE_CELLS cells each). */
  ice: readonly number[];
  /** Icy side passages per maze (tiltRev 8's quick-star corridors, kept as ice; Normal has 2). */
  icePassages: number;
  /** The mazes (1-based) the amber marble may join, and how many of them it joins (a seeded pick, the same for everyone). */
  twoOf: readonly number[];
  twoCount: readonly [number, number];
  /** Par: tiltRev 11's walk times × parScale / 100 (Normal 150). */
  parScale: number;
  /** Speed: full when every maze is done by this many seconds, falling evenly to 0 at the buzzer (Normal 60). */
  speedFullS: number;
}

export const TILT_LEVELS: Readonly<Record<TiltLevel, TiltLevelSpec>> = {
  easy: { sizes: [11, 13, 13], routes: [28, 34, 30], pits: [0, 1, 1], ice: [0, 0, 0], icePassages: 0, twoOf: [3], twoCount: [1, 1], parScale: 240, speedFullS: 60 },
  hard: { sizes: [15, 15, 17, 19], routes: [54, 56, 52, 58], pits: [3, 4, 4, 4], ice: [3, 3, 4, 4], icePassages: 2, twoOf: [2, 3, 4], twoCount: [2, 2], parScale: 135, speedFullS: 58 },
  expert: { sizes: [15, 17, 19, 19], routes: [56, 62, 58, 60], pits: [4, 4, 4, 4], ice: [5, 5, 5, 5], icePassages: 2, twoOf: [2, 3, 4], twoCount: [2, 3], parScale: 115, speedFullS: 70 },
};

export function isTiltLevel(v: unknown): v is TiltLevel {
  return v === "easy" || v === "hard" || v === "expert";
}

/** The salt a level's streams take from the seed (so a level's mazes are never Normal's). */
const LEVEL_SALT: Readonly<Record<TiltLevel, number>> = { easy: 0x1e5a_0e01, hard: 0x1e5a_0e03, expert: 0x1e5a_0e04 };

/** The mazes (0-based) the amber marble joins in a level's run of a seed: a seeded pick from its own stream. */
export function tiltLevelTwoMazes(seed: number, level: TiltLevel): number[] {
  const spec = TILT_LEVELS[level];
  let rng = (seed ^ LEVEL_SALT[level] ^ 0x0a3b_e200) | 0;
  const draw = (bound: number) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const [lo, hi] = spec.twoCount;
  const count = lo + draw(hi - lo + 1);
  const pool = spec.twoOf.map((k) => k - 1);
  const out: number[] = [];
  for (let k = 0; k < count && pool.length; k++) out.push(pool.splice(draw(pool.length), 1)[0]!);
  return out.sort((a, b) => a - b);
}

const cacheL = new Map<string, Maze[]>();

/** A level's mazes of a seed (cached): carved and decorated on the level's streams, tiltRev 12's pieces, the level's par. */
function mazesL(seed: number, level: TiltLevel): Maze[] {
  const key = `${level}:${seed | 0}`;
  let list = cacheL.get(key);
  if (!list) {
    const spec = TILT_LEVELS[level];
    let rng = (seed ^ LEVEL_SALT[level]) | 0;
    const draw = (bound: number) => {
      const r = rngBelow(rng, bound);
      rng = r.state;
      return r.value;
    };
    const built: Maze[] = spec.sizes.map((n, i) => buildMazeX(i, draw, { n, route: spec.routes[i]!, pits: spec.pits[i]! }));
    let rng2 = (seed ^ LEVEL_SALT[level] ^ 0x7a11_5eed) | 0;
    const draw2 = (bound: number) => {
      const r = rngBelow(rng2, bound);
      rng2 = r.state;
      return r.value;
    };
    const two = new Set(tiltLevelTwoMazes(seed, level));
    list = built.map((m, i) => {
      // decorateV4 adds the amber marble when its index + 1 reaches TILT_TWO_FROM.
      const d = decorateX(decorateV4(m, two.has(i) ? TILT_TWO_FROM - 1 : 0, draw2), draw2, i, { patches: spec.ice[i]!, quick: spec.icePassages });
      const bare: Maze = { ...d, stars: [], starXY: [], quick: [], quickAt: [], br: Math.trunc((d.cs * TILT_B_BALL) / 100), keyReach: Math.trunc((d.cs * TILT_B_KEY_REACH) / 100) };
      return { ...bare, par: tiltParT(bare, spec.parScale) };
    });
    if (cacheL.size > 32) cacheL.clear();
    cacheL.set(key, list);
  }
  return list;
}

/** A level's mazes of a seed (the same for every player; checks and tools read them). */
export function tiltMazesL(seed: number, level: TiltLevel): readonly Maze[] {
  return mazesL(seed, level);
}

/** Ice cells in a maze (tools and checks). */
export function tiltIceCells(m: Maze): number {
  return (m.ice ?? []).reduce((t, v) => t + v, 0);
}

/**
 * The dealer's rule for a level's seed: every maze fully dealt (its holes and its key, the amber marble where the pick
 * put it), every key and cup reachable, and the pars leave TILT_X_PAR_RUN's margin of the run. Rooms deal only seeds
 * the oracle then proved to 200 (scripts/tilt-deal.ts --level).
 */
export function tiltLevelDealable(seed: number, level: TiltLevel): boolean {
  const spec = TILT_LEVELS[level];
  const list = mazesL(seed, level);
  const two = new Set(tiltLevelTwoMazes(seed, level));
  const parSum = list.reduce((t, m) => t + (m.par ?? TILT_RUN_TICKS), 0);
  if (parSum > TILT_X_PAR_RUN) return false;
  return list.every((m, i) => m.pits.length === spec.pits[i] && (m.keys?.length ?? 0) === 1 && ((m.start2 ?? -1) >= 0) === two.has(i) && tiltCupReachableX(m, 0) && tiltCupReachableX(m, 1));
}

function initL(seed: number, level: TiltLevel): TiltState {
  const base = init(seed);
  const list = mazesL(seed, level);
  return bandInit(enterMazeX({ ...base, rev: TILT_REV, list, stars: 0, cupped: 0, starTick: -1000, xp: 1, std: 1, parClean: 1, big: 1, lvl: level, parsMet: 0, mazeTicks: [], quickPts: 0, quickTaken: 0, keysTaken: 0, keyTick: -1000, quickTick: -1000, falls: 0, fallTick: -1000, pace: 0 }, 0));
}

/** A level's speed part: full by its spec's time (ticks); `v13` D6's table (TILT_LEVELS_V13). */
export function tiltLevelSpeedFull(level: TiltLevel, v13 = false): number {
  return (v13 ? TILT_LEVELS_V13[level] : TILT_LEVELS[level]).speedFullS * TICKS_PER_SECOND;
}

/**
 * A level's parts (stage 3): tiltRev 11's four parts, each split over the level's own maze count (N), speed full by its
 * own time; at N = 4 and 60 s every part is tiltParParts' exactly. Core = 140 × (35 a maze, 20 of it progress) ÷ 35N,
 * par = 24 × mazes within par ÷ N, clean = 12 × clean mazes ÷ N (a straight line), speed as tiltRev 11's. Integer only.
 */
export function tiltLevelParts(state: TiltState): { core: number; par: number; clean: number; speed: number; mazes: number; progress: number; parsMet: number; cleanMazes: number } {
  return tiltPartsOver(state, tiltLevelSpeedFull(state.lvl!, Boolean(state.lv13)), state.lv13 ? TILT_LEVELS_V13[state.lvl!].cleanFull : undefined);
}

/**
 * The four parts over the run's own maze count (state.list.length), speed full by `full` ticks: tiltLevelParts' formula
 * (a level's run, its speed line) and tiltRev 13's Normal (three mazes, 55 s). Integer only.
 */
export function tiltPartsOver(state: TiltState, full: number, cleanFull?: number): { core: number; par: number; clean: number; speed: number; mazes: number; progress: number; parsMet: number; cleanMazes: number } {
  const all = state.list.length;
  const mazes = clampInt(state.mazes, 0, all);
  const finished = mazes >= all;
  const prog = !finished && state.progMaze === mazes ? clampInt(state.prog ?? 0, 0, TILT_S_PROGRESS_SCALE) : 0;
  const per = TILT_P_MAZE_POINTS + TILT_P_PROGRESS_POINTS;
  const core = Math.trunc((TILT_P_CORE_MAX * (per * TILT_S_PROGRESS_SCALE * mazes + TILT_P_PROGRESS_POINTS * prog)) / (per * TILT_S_PROGRESS_SCALE * all));
  const progress = Math.trunc((TILT_P_CORE_MAX * TILT_P_PROGRESS_POINTS * prog) / (per * TILT_S_PROGRESS_SCALE * all));
  const parsMet = clampInt(state.parsMet ?? 0, 0, mazes);
  const par = Math.trunc((TILT_P_PAR_MAX * parsMet) / all);
  const cleanMazes = clampInt(state.cleanTo ?? mazes, 0, mazes);
  const clean = stdLine(TILT_P_CLEAN_POINTS, cleanMazes, cleanFull ?? all);
  const end = clampInt(state.endedTick, 0, TILT_RUN_TICKS);
  const speed = finished ? (end <= full ? TILT_P_SPEED_POINTS : Math.trunc((TILT_P_SPEED_POINTS * (TILT_RUN_TICKS - end)) / (TILT_RUN_TICKS - full))) : 0;
  return { core, par, clean, speed, mazes, progress, parsMet, cleanMazes };
}

const levelGames = new Map<TiltLevel, ArcadeGame<TiltState, ArcadeInputEvent | null>>();

/** A level's game on tiltRev 12 (tiltBigGame's step and score; the level's mazes at init). */
export function tiltLevelGame(level: TiltLevel): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  let g = levelGames.get(level);
  if (!g) {
    g = { ...tiltBigGame, init: (seed: number) => initL(seed, level) };
    levelGames.set(level, g);
  }
  return g;
}

/**
 * The game a stored round plays: its stamp's (tiltGameFor), or on tiltRev 12 with a level (`puzzle.level`: easy, hard or
 * expert) that level's. A level on any other stamp is ignored (levels exist only on tiltRev 12).
 */
export function tiltGameForLevel(rev?: number | null, level?: unknown): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  // D6 (23 Nov 2026): a level on tiltRev 13 plays TILT_LEVELS_V13 (tiltLevelGameV13, below).
  if (rev === TILT_REV_THREE && isTiltLevel(level)) return tiltLevelGameV13(level);
  // tiltRev 14 (the Strategy redesign build): a level plays TILT_LEVELS_V13's mazes, leaned.
  if (rev === TILT_REV_LEAN && isTiltLevel(level)) return tiltLeanLevelGame(level);
  // tiltRev 15 (tiltPlates.ts): each level's own mazes, plates at Hard and Expert.
  if (rev === TILT_REV_PLATES && isTiltLevel(level)) return tiltPlatesGame(level);
  if (rev === TILT_REV_TIMED && isTiltLevel(level)) return tiltPlatesGame(level, 16);
  return rev === TILT_REV_BIG && isTiltLevel(level) ? tiltLevelGame(level) : tiltGameFor(rev);
}

/* ================= tiltRev 13 (22 Nov 2026): Normal deals three mazes ================= */

/**
 * tiltRev 13 (the scoring review's I8, Joe's approval of 20 Nov 2026; docs/arcade-standard/tilt.md "tiltRev 13"): Normal
 * plays tiltRev 12's first three mazes exactly (the same carve, holes, keys and gates, ice, cups, amber marble, pieces and
 * pars from the same seed streams), the tight fourth dropped. The four parts keep their maximums (core 140, par 24,
 * clean run 12, speed 24), each split over the three mazes (tiltPartsOver: a maze 46 of the core, 8 of par, 4 of the
 * clean run), speed full when all three are done by TILT_T_SPEED_FULL_S (55 s), falling evenly to 0 at the buzzer. The
 * run is still 90 s. Rooms deal it from its own proved deal (src/lib/duel/tiltDealV13.server.ts, scripts/tilt-deal.ts
 * --rev=13). States add `three: 1` (with tiltRev 12's markers), folded into the checkpoint checksum after `big`.
 * tiltRev 12 and every earlier stamp play and score as before.
 */
export const TILT_REV_THREE = 13;
export const TILT_T_MAZES = 3;
export const TILT_T_SPEED_FULL_S = 55;
/**
 * tiltRev 13's Normal par (D6, 23 Nov 2026, tuned in place before the stamp shipped; Joe's Decision 1 A): tiltRev 11's
 * walk times × 180 % (tiltRev 12's 150 %), so the realistic elite under HUMAN_LIMITS makes par on every maze about half
 * the time (96 room deals: the elite at 200 31 % → 46 %).
 */
export const TILT_T_PAR_SCALE = 180;
/** The core's straight line on tiltRev 13 (0 → 140 over the three mazes; the "?" help and LIVE_BANDS read it). */
export const TILT_V13_BAND_CURVE = TILT_V11_BAND_CURVE;

const cacheT = new Map<number, Maze[]>();

/** tiltRev 13's three Normal mazes of a seed (cached): tiltRev 12's first three, pars and pieces included. */
function mazesT(seed: number): Maze[] {
  let list = cacheT.get(seed | 0);
  if (!list) {
    list = mazesB(seed).slice(0, TILT_T_MAZES).map((m) => ({ ...m, par: tiltParT(m, TILT_T_PAR_SCALE) }));
    if (cacheT.size > 16) cacheT.clear();
    cacheT.set(seed | 0, list);
  }
  return list;
}

/** The three tiltRev 13 Normal mazes a seed deals (the same for every player; checks and tools read them). */
export function tiltMazesT(seed: number): readonly Maze[] {
  return mazesT(seed);
}

function initT(seed: number): TiltState {
  const base = init(seed);
  const list = mazesT(seed);
  return bandInit(enterMazeX({ ...base, rev: TILT_REV, list, stars: 0, cupped: 0, starTick: -1000, xp: 1, std: 1, parClean: 1, big: 1, three: 1, parsMet: 0, mazeTicks: [], quickPts: 0, quickTaken: 0, keysTaken: 0, keyTick: -1000, quickTick: -1000, falls: 0, fallTick: -1000, pace: 0 }, 0));
}

/** tiltRev 13's Normal game: tiltRev 12's step and score on its first three mazes. */
export const tiltThreeGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = {
  ...tiltBigGame,
  init: initT,
};

/* ================= D6's levels on tiltRev 13 (23 Nov 2026): marbles steered at once ================= */

/**
 * D6's levels (the polish plan's difficulty spec; Joe's ladder test): the lever is how many marbles you steer at once,
 * seen in the first second. A level deal carries tiltRev 13 and its level; the sim builds the level's mazes from the
 * seed on D6's own streams (never today's level mazes, never Normal's) with tiltRev 8's carve and decoration, tiltRev
 * 12's pieces and tiltRev 11's par rule at the level's scale, as the levels before; play, physics and falls are tiltRev
 * 12's, the parts tiltRev 11's four over the level's maze count (tiltPartsOver).
 *
 *   Easy    one marble on every maze (no amber); 3 mazes of 11, 11, 13 cells; no holes; no ice; par 300 %; speed by 70 s.
 *   Hard    two marbles from the first second on mazes 1, 2 and 3 (maze 4 single); mazes of 11, 13, 13, 15 cells; 3 holes
 *           a maze; 2 ice patches; par 230 % (Normal's is 180 %: Hard steers two marbles in three of its four mazes);
 *           speed full by 85 s.
 *   Expert  two marbles on all four mazes, of 15, 15, 15, 17 cells; 4 holes a maze, never beside the route; 4 ice
 *           patches; par 200 %; speed full by 90 s (any finish); Clean run full at two clean mazes.
 *
 * The spec asked for 5 and 8 holes and four 19-cell mazes on Expert; measured on 96 deals (scripts/d6-ladder.ts, the
 * skill-band bots under HUMAN_LIMITS) the realistic elite then finished every maze without a fall on a fifth of Hard's
 * deals and under a tenth of Expert's, so nothing could reach the 20 % floor. The lever (marbles at once) is unchanged;
 * the mazes and holes are eased, and Hard's par and speed lines, until the ladder steps down: on 96 deals a level the
 * average player 138.6 / 121.4 (Normal) / 65.0 / 56.5, the elite at 200 78 / 50 / 43 / 25 % (26 Nov 2026).
 *
 * Rooms deal each level from its own list, every seed proved at 200 by the oracle held to HUMAN_LIMITS
 * (src/lib/duel/tiltDealLevelsV13.server.ts, scripts/tilt-level-deal-v13.ts). The registry (gameLevels.ts) mirrors this
 * table; d6-strategy-levels-check proves the two the same.
 */
export interface TiltLevelSpecV13 {
  sizes: readonly number[];
  routes: readonly number[];
  pits: readonly number[];
  ice: readonly number[];
  icePassages: number;
  /** The mazes (1-based) on which the amber marble joins the blue one from the first second. */
  twoMazes: readonly number[];
  /** A hole's least hops off the route (2: never a pocket beside it; 1: allowed). */
  pitHops: number;
  parScale: number;
  speedFullS: number;
  /** The Clean run part is full at this many mazes finished before the first fall (absent: every maze). */
  cleanFull?: number;
}

export const TILT_LEVELS_V13: Readonly<Record<TiltLevel, TiltLevelSpecV13>> = {
  easy: { sizes: [11, 11, 13], routes: [28, 28, 34], pits: [0, 0, 0], ice: [0, 0, 0], icePassages: 0, twoMazes: [], pitHops: 2, parScale: 300, speedFullS: 70 },
  hard: { sizes: [11, 13, 13, 15], routes: [28, 34, 34, 54], pits: [3, 3, 3, 3], ice: [2, 2, 2, 2], icePassages: 2, twoMazes: [1, 2, 3], pitHops: 2, parScale: 230, speedFullS: 85 },
  expert: { sizes: [15, 15, 15, 17], routes: [54, 54, 54, 54], pits: [4, 4, 4, 4], ice: [4, 4, 4, 4], icePassages: 2, twoMazes: [1, 2, 3, 4], pitHops: 2, parScale: 200, speedFullS: 90, cleanFull: 2 },
};

/** D6's streams (never the levels before's, never Normal's). */
const LEVEL_SALT_V13: Readonly<Record<TiltLevel, number>> = { easy: 0x0d6e_a501, hard: 0x0d6e_a503, expert: 0x0d6e_a504 };

const cacheL13 = new Map<string, Maze[]>();

/** A D6 level's mazes of a seed (cached; the same for every player). */
function mazesL13(seed: number, level: TiltLevel): Maze[] {
  const key = `${level}:${seed | 0}`;
  let list = cacheL13.get(key);
  if (!list) {
    const spec = TILT_LEVELS_V13[level];
    let rng = (seed ^ LEVEL_SALT_V13[level]) | 0;
    const draw = (bound: number) => {
      const r = rngBelow(rng, bound);
      rng = r.state;
      return r.value;
    };
    const built: Maze[] = spec.sizes.map((n, i) => buildMazeX(i, draw, { n, route: spec.routes[i]!, pits: spec.pits[i]!, pitHops: spec.pitHops }));
    let rng2 = (seed ^ LEVEL_SALT_V13[level] ^ 0x7a11_5eed) | 0;
    const draw2 = (bound: number) => {
      const r = rngBelow(rng2, bound);
      rng2 = r.state;
      return r.value;
    };
    const two = new Set(spec.twoMazes.map((k) => k - 1));
    list = built.map((m, i) => {
      // decorateV4 adds the amber marble when its index + 1 reaches TILT_TWO_FROM.
      const d = decorateX(decorateV4(m, two.has(i) ? TILT_TWO_FROM - 1 : 0, draw2), draw2, i, { patches: spec.ice[i]!, quick: spec.icePassages });
      const bare: Maze = { ...d, stars: [], starXY: [], quick: [], quickAt: [], br: Math.trunc((d.cs * TILT_B_BALL) / 100), keyReach: Math.trunc((d.cs * TILT_B_KEY_REACH) / 100) };
      return { ...bare, par: tiltParT(bare, spec.parScale) };
    });
    if (cacheL13.size > 32) cacheL13.clear();
    cacheL13.set(key, list);
  }
  return list;
}

/** A D6 level's mazes of a seed (checks and tools). */
export function tiltMazesL13(seed: number, level: TiltLevel): readonly Maze[] {
  return mazesL13(seed, level);
}

/**
 * The dealer's rule for a D6 level's seed: every maze fully dealt (its holes, its key, the amber marble on the level's
 * mazes), every key and cup reachable. Rooms deal only seeds the oracle then proved
 * to 200 under HUMAN_LIMITS (scripts/tilt-level-deal-v13.ts).
 */
export function tiltLevelDealableV13(seed: number, level: TiltLevel): boolean {
  const spec = TILT_LEVELS_V13[level];
  const list = mazesL13(seed, level);
  const two = new Set(spec.twoMazes.map((k) => k - 1));
  // No par-sum margin here (the levels before kept their pars inside the run): D6's pars are set where the realistic
  // elite makes them (200 % on Hard and Expert), so four of them may add up to more than the clock; par only rewards.
  return list.every((m, i) => m.pits.length === spec.pits[i] && (m.keys?.length ?? 0) === 1 && ((m.start2 ?? -1) >= 0) === two.has(i) && tiltCupReachableX(m, 0) && (!two.has(i) || tiltCupReachableX(m, 1)));
}

function initL13(seed: number, level: TiltLevel): TiltState {
  const base = init(seed);
  const list = mazesL13(seed, level);
  return bandInit(enterMazeX({ ...base, rev: TILT_REV, list, stars: 0, cupped: 0, starTick: -1000, xp: 1, std: 1, parClean: 1, big: 1, lvl: level, lv13: 1, parsMet: 0, mazeTicks: [], quickPts: 0, quickTaken: 0, keysTaken: 0, keyTick: -1000, quickTick: -1000, falls: 0, fallTick: -1000, pace: 0 }, 0));
}

const levelGamesV13 = new Map<TiltLevel, ArcadeGame<TiltState, ArcadeInputEvent | null>>();

/** A D6 level's game on tiltRev 13 (tiltBigGame's step and score; the level's mazes at init). */
export function tiltLevelGameV13(level: TiltLevel): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  let g = levelGamesV13.get(level);
  if (!g) {
    g = { ...tiltBigGame, init: (seed: number) => initL13(seed, level) };
    levelGamesV13.set(level, g);
  }
  return g;
}

/* ================= tiltRev 14 (the Strategy redesign build, 18 Dec 2026): lean the disc ================= */

/**
 * tiltRev 14 (the signed Strategy gallery, round 4: docs/mockups/strategy-redesign/README.md "Stamps"): the disc no
 * longer turns; the steering pad leans it on two axes (input k = TILT_INPUT_LEAN: a = lean x + TILT_LEAN_R, b = lean y +
 * TILT_LEAN_R, both 0..2·TILT_LEAN_R; the pad sends the thumb's place on every move and the centre when it lets go). The
 * pull on each marble is GRAVITY × lean / TILT_LEAN_R on each axis (a full lean pulls as hard as today's upright disc),
 * the lean held inside the pad's circle (tiltLeanOf, integer only). Every marble is TILT_L_BALL % of a cell (tiltRev 12's
 * maze 4 already plays it). The mazes, holes, keys, gates, ice, amber marbles and the four parts are tiltRev 13's (Normal
 * its three mazes, each level TILT_LEVELS_V13's); only the par changes, to TILT_L_PAR_PCT % of tiltRev 13's (measured: see
 * docs/arcade-standard/tilt.md "tiltRev 14"). States add `lean: 1`, `lx` and `ly`, folded into the checkpoint checksum
 * last. tiltRev 13 and every earlier stamp play and score as before.
 */
export const TILT_REV_LEAN = 14;
export const TILT_INPUT_LEAN = 8;
/** The lean's range on each axis (the pad's radius in lean units). */
export const TILT_LEAN_R = 64;
/** Marble radius, % of a cell, on every maze. */
export const TILT_L_BALL = 45;
/**
 * tiltRev 14's par: tiltRev 13's (Normal 180 % of the walk times, each level its own scale) × this / 100. Measured
 * (scripts/tilt-lean-par.ts, 32 deals a level, 18 Dec 2026): leaning the disc is much quicker than turning it, so the
 * realistic elite under HUMAN_LIMITS finishes every maze within tiltRev 13's par on 97 % of leaned runs (38 % turning).
 * Each figure is the least that keeps the elite's all-mazes-within-par share at tiltRev 13's (Normal 38 %, Hard 44 %,
 * Expert 41 %); Easy keeps tiltRev 13's par (its elite share is already 88 % and leaning only raises it). The gallery
 * expected a looser par; the measurement says stricter (docs/arcade-standard/tilt.md "tiltRev 14", for Joe's call).
 */
export const TILT_L_PAR_PCT: Readonly<Record<"normal" | TiltLevel, number>> = { normal: 62, easy: 100, hard: 53, expert: 56 };
export const TILT_LEAN_INPUT_RANGES: readonly InputRange[] = [inputRange(TILT_INPUT_LEAN, [0, 2 * TILT_LEAN_R], [0, 2 * TILT_LEAN_R], [0, 255])];

/** Integer square root (floor). */
function isqrtT(n: number): number {
  if (n <= 0) return 0;
  let x = Math.trunc(Math.sqrt(n));
  while (x * x > n) x--;
  while ((x + 1) * (x + 1) <= n) x++;
  return x;
}

/** A pad reading (each axis −TILT_LEAN_R..TILT_LEAN_R after clamping) held inside the pad's circle, integer only. */
export function tiltLeanOf(dx: number, dy: number): { lx: number; ly: number } {
  const x = clampInt(dx, -TILT_LEAN_R, TILT_LEAN_R);
  const y = clampInt(dy, -TILT_LEAN_R, TILT_LEAN_R);
  const d2 = x * x + y * y;
  if (d2 <= TILT_LEAN_R * TILT_LEAN_R) return { lx: x, ly: y };
  const d = isqrtT(d2);
  return { lx: Math.trunc((x * TILT_LEAN_R) / d), ly: Math.trunc((y * TILT_LEAN_R) / d) };
}

/** The pad event for a lean (the client and the bots send exactly this). */
export function tiltLeanEvent(lx: number, ly: number, t: number): ArcadeInputEvent {
  return { t, k: TILT_INPUT_LEAN, a: clampInt(lx, -TILT_LEAN_R, TILT_LEAN_R) + TILT_LEAN_R, b: clampInt(ly, -TILT_LEAN_R, TILT_LEAN_R) + TILT_LEAN_R, c: 0, d: 0 };
}

/** tiltRev 14's version of a tiltRev 13 maze: every marble TILT_L_BALL % of a cell, the par `scale` × `pct` / 100. */
function leanMaze(m: Maze, scale: number, pct: number): Maze {
  return { ...m, br: Math.trunc((m.cs * TILT_L_BALL) / 100), par: tiltParT(m, Math.trunc((scale * pct) / 100)) };
}

const cacheLean = new Map<string, Maze[]>();

/** tiltRev 14's mazes of a seed (Normal, or a level), cached. */
function mazesLean(seed: number, level?: TiltLevel): Maze[] {
  const key = `${level ?? "normal"}:${seed | 0}`;
  let list = cacheLean.get(key);
  if (!list) {
    list = level ? mazesL13(seed, level).map((m) => leanMaze(m, TILT_LEVELS_V13[level].parScale, TILT_L_PAR_PCT[level])) : mazesT(seed).map((m) => leanMaze(m, TILT_T_PAR_SCALE, TILT_L_PAR_PCT.normal));
    if (cacheLean.size > 32) cacheLean.clear();
    cacheLean.set(key, list);
  }
  return list;
}

/** tiltRev 14's mazes a seed deals, Normal or at a level (the same for every player; checks and tools read them). */
export function tiltMazesLean(seed: number, level?: TiltLevel): readonly Maze[] {
  return mazesLean(seed, level);
}

function initLean(seed: number, level?: TiltLevel): TiltState {
  const base = init(seed);
  const list = mazesLean(seed, level);
  const marks = level ? { lvl: level, lv13: 1 } : { three: 1 };
  return bandInit(enterMazeX({ ...base, rev: TILT_REV, list, stars: 0, cupped: 0, starTick: -1000, xp: 1, std: 1, parClean: 1, big: 1, ...marks, lean: 1, lx: 0, ly: 0, parsMet: 0, mazeTicks: [], quickPts: 0, quickTaken: 0, keysTaken: 0, keyTick: -1000, quickTick: -1000, falls: 0, fallTick: -1000, pace: 0 }, 0));
}

/** tiltRev 14's Normal game: tiltRev 13's three mazes and parts, leaned. */
export const tiltLeanGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = {
  ...tiltBigGame,
  init: (seed: number) => initLean(seed),
  inputRanges: TILT_LEAN_INPUT_RANGES,
};

const leanLevelGames = new Map<TiltLevel, ArcadeGame<TiltState, ArcadeInputEvent | null>>();

/** A level's game on tiltRev 14 (TILT_LEVELS_V13's mazes and parts, leaned). */
export function tiltLeanLevelGame(level: TiltLevel): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  let g = leanLevelGames.get(level);
  if (!g) {
    g = { ...tiltBigGame, init: (seed: number) => initLean(seed, level), inputRanges: TILT_LEAN_INPUT_RANGES };
    leanLevelGames.set(level, g);
  }
  return g;
}

/**
 * The dealer's rule for a tiltRev 14 seed: tiltRev 13's (Normal: its proved deal's candidates; a level: every maze fully
 * dealt and every key and cup reachable, tiltLevelDealableV13). Rooms deal only seeds the oracle then proved to 200.
 */
export function tiltLeanDealable(seed: number, level?: TiltLevel): boolean {
  return level ? tiltLevelDealableV13(seed, level) : true;
}

/* ================= tiltRev 15 (22 Dec 2026): pressure plates (tiltPlates.ts) ================= */

export const TILT_REV_PLATES = 15;

/** What tiltPlates.ts builds with. */
export const tiltCellOf = cellOf;
export const tiltCellStep = cellStep;
export const tiltPathX = pathX;
export const tiltEnterMaze = enterMazeX;
export const tiltOpenNeighbour = (m: Maze, c: number, d: number): number => openNeighbour(m.n, m.inside, m.wallR, m.wallD, c, d);
/** The first way off the disc from a rim cell, or -1. */
export function tiltWayOut(m: Maze, c: number): number {
  for (let d = 0; d < 4; d++) {
    const i = (c % m.n) + DX[d]!;
    const j = Math.trunc(c / m.n) + DY[d]!;
    if (i < 0 || j < 0 || i >= m.n || j >= m.n || !m.inside[j * m.n + i]) return d;
  }
  return -1;
}
/** One tiltRev 8 carve at a given shape. */
export const tiltCarve = (draw: (n: number) => number, spec: TiltMazeShape): Maze => buildMazeX(0, draw, spec);
/** tiltRev 8's cups, keys, gate and ice on a carve, with or without the amber marble. */
export const tiltDecorate = (m: Maze, two: boolean, draw: (n: number) => number, spec: { patches: number; quick: number }): Maze => decorateX(decorateV4(m, two ? TILT_TWO_FROM - 1 : 0, draw), draw, 0, spec);
