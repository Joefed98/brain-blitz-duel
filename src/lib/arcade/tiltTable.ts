/**
 * Tilt's walnut table (December 2026, the signed look for tiltRev 15; docs/build-dec-2026/arcade-finals.md, Tilt): where
 * everything stands, for both the 3D view (lib/three/games/tiltTable3d.ts) and the 2D painter (tiltTable.renderer.ts), so
 * the two draw one table. Pure arithmetic, display only: the sim is read here and never written to, and nothing here
 * reaches the input log or the score.
 *
 * Units: one table square (TS) is a ninth of the table's floor. x runs right, z down the screen, y up; the floor is y = 0
 * and the table's middle is the origin. The dealt maze is scaled to the floor (`q` TS to a cell), so its own cells, and
 * with them the marbles, keep the sim's sizes against its walls.
 */
import { cameraMatrices, project, unproject, type CameraMatrices, type CameraPose, type Vec3 } from "@/lib/three/projection";
import { tiltTimeLeftPoints } from "./tiltPlates";
import { TILT_B_CUP, TILT_LEAN_R, TILT_X_FALL_HOLD, tiltCellCentre, tiltParLeftX, type Maze, type TiltState } from "./tilt";
import { halfOf, wallEdges } from "./tiltEdges";
import { TILT_PLATE } from "./tiltPlates";

const FP = 256;
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

/** The table's own sizes (TS), the mockup's: the floor, the rail and its height, and how far down the bench is. */
export const TABLE = { across: 9, down: 13, rail: 0.36, high: 0.66, bench: -1.95, dip: 0.23 } as const;
/** The maze's own sizes, in cells: the walls' height and thickness (the mockup's). */
export const WALL = { high: 0.6, thick: 0.11, cap: 0.035 } as const;
/** Drawn past the sim's catch square, px on a 390 px phone (the arcade bounds rule allows 2). */
const PIT_LIP_PX = 1.6;

/* ================================ The view ================================ */

export interface TableView {
  W: number;
  H: number;
  /** Px to a table square at the floor's middle. */
  unit: number;
  /** The table's middle, px down. */
  midY: number;
  cam: CameraMatrices;
  /** The pad: its centre and radius, px (radius 0: no pad, a picture of the table alone). */
  pad: { x: number; y: number; r: number };
  /** The pad's place on the bench (TS). */
  padAt: Vec3;
}
const HW = TABLE.across / 2 + TABLE.rail + 0.03, HR = TABLE.down / 2 + TABLE.rail + 0.03;

/** The mockup's camera: leaned 9 degrees back from straight down, near enough that the table fills the width it is given. */
function fitCamera(W: number, H: number, midY: number, margin: number): CameraMatrices {
  const a = (9 * Math.PI) / 180;
  const make = (d: number): CameraMatrices => {
    const pose: CameraPose = { eye: [0, Math.cos(a) * d, Math.sin(a) * d], target: [0, 0, 0], fovY: 28, near: d * 0.1, far: d * 5, centreDown: midY / H };
    return cameraMatrices(pose, W, H);
  };
  let lo = 1, hi = 4000;
  for (let k = 0; k < 44; k++) {
    const mid = (lo + hi) / 2, cam = make(mid);
    const wide = Math.max(...([[HW, 0.66, HR], [HW, 0.66, -HR]] as Vec3[]).map((p) => Math.abs(project(cam, p).x - W / 2)));
    if (wide > W / 2 - margin) lo = mid;
    else hi = mid;
  }
  return make(hi);
}

const views = new Map<string, TableView>();
/** The table and the pad in a box of W by H px. `play`: with the pad on the bench below the table. */
export function tableView(W: number, H: number, play = true): TableView {
  const key = `${Math.round(W)}|${Math.round(H)}|${play}`;
  let v = views.get(key);
  if (!v) {
    const tall = H > 690, k = Math.min(1, W / 330, H / 560);
    const r = play ? (tall ? 60 : 48 * Math.max(0.6, k)) : 0;
    const gap = (tall ? 16 : 4) * k, side = 8 * k;
    const head = play ? gap + (tall ? 10 : 6) * k : gap + 4 * k;
    const room = play ? H - 2 * r - (tall ? gap * 3 : 10 * k) : H - 2 * head;
    const unit = Math.min((W - 2 * side) / (2 * HW), room / (2 * HR + 0.1));
    const board = unit * 2 * HR;
    const midY = play ? head + board / 2 : H / 2;
    const cam = fitCamera(W, H, midY, (W - unit * 2 * HW) / 2);
    const y = tall ? midY + board / 2 + r + (H - r - (midY + board / 2 + r)) * 0.718 : H - r - 1;
    const g = r ? unproject(cam, W / 2, y, TABLE.bench + 0.25) : null;
    v = { W, H, unit, midY, cam, pad: { x: W / 2, y, r }, padAt: g ?? [0, TABLE.bench, HR + 2] };
    if (views.size > 12) views.clear();
    views.set(key, v);
  }
  return v;
}

/** How far the table is over, radians: `x` to the right, `z` towards the player. */
export interface Lean {
  x: number;
  z: number;
}
/** A point of the leaning table (TS) in the scene. */
export function leaned(p: Vec3, l: Lean): Vec3 {
  // The table turns about its middle: rotation z = −x (the right side down), then rotation x = z (the near side down).
  const c = Math.cos(-l.x), s = Math.sin(-l.x);
  const x = p[0] * c - p[1] * s, y = p[0] * s + p[1] * c;
  const cp = Math.cos(l.z), sp = Math.sin(l.z);
  return [x, y * cp - p[2] * sp, y * sp + p[2] * cp];
}
/** A point of the table on the screen, px. */
export function onTable(v: TableView, l: Lean, x: number, y: number, z: number): { x: number; y: number } {
  return project(v.cam, leaned([x, y, z], l));
}

/* ================================ The maze on the floor ================================ */

export interface TableCup {
  /** The cup's centre (TS) and its ring's outer radius. */
  x: number;
  z: number;
  r: number;
}
export interface TableGate {
  x: number;
  z: number;
  /** Whether the gate's bar runs down the screen (its marbles pass left and right). */
  down: boolean;
  kind: "key" | "plate";
  /** Its bit in the state's `keysGot`, and its plate's number (−1 for a key's). */
  bit: number;
  plate: number;
}
export interface TableMaze {
  maze: Maze;
  /** TS to a cell, and to one of the sim's px. */
  q: number;
  k: number;
  /** Walls as runs, middle line to middle line: [x0, z0, x1, z1]. */
  walls: [number, number, number, number][];
  /** The floor outside the maze, as boxes [x0, z0, x1, z1]. */
  beyond: [number, number, number, number][];
  /** The ice's cells, each by its middle. */
  ice: [number, number][];
  pits: { x: number; z: number; hole: number; rim: number }[];
  keys: { x: number; z: number }[];
  dishes: { x: number; z: number }[];
  /** A dish's rim (TS): the sim's own. */
  dish: number;
  gates: TableGate[];
  /** The blue cup, and the amber one where the maze has two marbles. */
  cups: TableCup[];
  marble: number;
  /** One of the sim's points (its own units) on the floor. */
  at: (x: number, y: number) => [number, number];
}

/** Neighbouring wall pieces that run on from each other, joined into one. */
function runs(list: [number, number, number, number][]): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  for (const flat of [true, false]) {
    const part = list.filter((w) => near(w[1], w[3]) === flat).sort((a, b) => (flat ? a[1] - b[1] || a[0] - b[0] : a[0] - b[0] || a[1] - b[1]));
    for (const w of part) {
      const last = out[out.length - 1];
      if (last && near(last[1], last[3]) === flat && (flat ? near(last[1], w[1]) && near(last[2], w[0]) : near(last[0], w[0]) && near(last[3], w[1]))) {
        last[2] = w[2];
        last[3] = w[3];
      } else out.push([...w]);
    }
  }
  return out;
}

const mazes = new WeakMap<Maze, TableMaze>();
export function tableMaze(m: Maze): TableMaze {
  const had = mazes.get(m);
  if (had) return had;
  const cs = m.cs / FP, o = halfOf(m), br = m.br / FP;
  const cupR = (br * TILT_B_CUP) / 100;
  const cupPx = (exit: number, d: number): [number, number] => [
    (exit % m.n) * cs + cs / 2 - o + (DX[d]! * cs) / 2 + DX[d]! * cupR * 0.6,
    Math.trunc(exit / m.n) * cs + cs / 2 - o + (DY[d]! * cs) / 2 + DY[d]! * cupR * 0.6,
  ];
  const cups = [cupPx(m.exit, m.exitDir)];
  if ((m.exit2 ?? -1) >= 0) cups.push(cupPx(m.exit2!, m.exitDir2!));
  // What the floor has to hold: the maze's cells and the cups beyond its ways out.
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  const take = (x: number, z: number, r: number) => {
    x0 = Math.min(x0, x - r);
    x1 = Math.max(x1, x + r);
    z0 = Math.min(z0, z - r);
    z1 = Math.max(z1, z + r);
  };
  for (let c = 0; c < m.n * m.n; c++) if (m.inside[c]) take((c % m.n) * cs + cs / 2 - o, Math.trunc(c / m.n) * cs + cs / 2 - o, cs * 0.56);
  const ring = br * 1.12;
  for (const [x, z] of cups) take(x, z, ring + cs * 0.08);
  const k = Math.min(TABLE.across / (x1 - x0), TABLE.down / (z1 - z0));
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, q = cs * k;
  const put = (x: number, z: number): [number, number] => [(x - cx) * k, (z - cz) * k];
  const at = (x: number, y: number) => put(x / FP - o, y / FP - o);
  const cell = (c: number) => {
    const p = tiltCellCentre(m, c);
    return at(p.x, p.y);
  };
  const keys = m.keys ?? [], plates = m.plates ?? [], gates = m.gates ?? [];
  const px = 1 / 38; // a phone's px, in TS
  // Each row of cells from the rim to its first cell and from its last one to the rim, then the floor above and below.
  const beyond: [number, number, number, number][] = [], A = TABLE.across / 2, B = TABLE.down / 2, rows: [number, number][] = [];
  for (let j = 0; j < m.n; j++) {
    const row = Array.from({ length: m.n }, (_, i) => i).filter((i) => m.inside[j * m.n + i]);
    if (!row.length) continue;
    const [a, z] = put(row[0]! * cs - o, j * cs - o), [b] = put((row[row.length - 1]! + 1) * cs - o, 0);
    rows.push([z, z + q]);
    if (a > -A) beyond.push([-A, z, a, z + q]);
    if (b < A) beyond.push([b, z, A, z + q]);
  }
  const first = rows[0]?.[0] ?? 0, last = rows[rows.length - 1]?.[1] ?? 0;
  if (first > -B) beyond.push([-A, -B, A, first]);
  if (last < B) beyond.push([-A, last, A, B]);
  const out: TableMaze = {
    maze: m, q, k, at, beyond,
    walls: runs(wallEdges(m).map(([a, b, c, d]) => [...put(a, b), ...put(c, d)] as [number, number, number, number])),
    ice: (m.ice ?? []).flatMap((on, c) => (on === 1 ? [cell(c)] : [])),
    // The sim's catch square is a quarter of a cell each way: the hole is that wide, its pale rim within the bounds rule.
    pits: m.pits.map((p) => {
      const [x, z] = cell(p);
      return { x, z, hole: q / 4 + 0.2 * px, rim: q / 4 + PIT_LIP_PX * px };
    }),
    keys: keys.map((c) => {
      const [x, z] = cell(c);
      return { x, z };
    }),
    dishes: plates.map((c) => {
      const [x, z] = cell(c);
      return { x, z };
    }),
    dish: TILT_PLATE.rim * k,
    gates: Array.from({ length: gates.length / 2 }, (_, g) => {
      const [x, z] = cell(gates[2 * g]!), d = gates[2 * g + 1]!;
      return { x: x + (DX[d]! * q) / 2, z: z + (DY[d]! * q) / 2, down: d % 2 === 0, kind: g < keys.length ? "key" : "plate", bit: g, plate: g - keys.length } as TableGate;
    }),
    cups: cups.map(([x, z]) => {
      const p = put(x, z);
      return { x: p[0], z: p[1], r: ring * k };
    }),
    marble: br * k,
  };
  mazes.set(m, out);
  return out;
}
export const mazeNow = (s: Readonly<TiltState>): Maze => s.list[Math.min(s.level, s.list.length - 1)]!;

/* ================================ What moves ================================ */

const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));

/** One marble as drawn: its place (TS), how high its middle is, how big, and the turn it has rolled (a unit quaternion). */
export interface TableBall {
  blue: boolean;
  x: number;
  y: number;
  z: number;
  r: number;
  roll: [number, number, number, number];
  home: boolean;
  /** Dropping into a hole: 0 not, up to 1 gone. */
  sunk: number;
}
/** What the drawing remembers between frames, stepped by the sim's own ticks (a paused run stays still). */
export interface TableMemory {
  tick: number;
  level: number;
  lean: Lean;
  speed: Lean;
  /** Each gate's opening, 0 to 1; each key's lifting away, 0 to 1. */
  gates: number[];
  keys: number[];
  balls: { x: number; z: number; roll: [number, number, number, number] }[];
  falls: number;
  drops: ({ x: number; z: number; px: number; pz: number } | null)[];
  /** Ticks since this maze came up. */
  fresh: number;
  /** Each marble's settling into its cup, 0 to 1. */
  homes: number[];
}
export const tableMemory = (): TableMemory => ({ tick: -1, level: -1, lean: { x: 0, z: 0 }, speed: { x: 0, z: 0 }, gates: [], keys: [], balls: [], falls: 0, drops: [null, null], fresh: 999, homes: [0, 0] });

const NO_ROLL: [number, number, number, number] = [0.33, 0.2, 0.24, 0.89];
/** `roll` turned by rolling `dx`, `dz` over the floor on a ball of radius r. */
export function rolled(roll: readonly [number, number, number, number], dx: number, dz: number, r: number): [number, number, number, number] {
  const d = Math.hypot(dx, dz);
  if (d < 1e-7) return [...roll];
  // Rolling to +x turns the ball about −z; to +z about +x.
  const a = d / r / 2, s = Math.sin(a) / d;
  const [bx, by, bz, bw] = [dz * s, 0, -dx * s, Math.cos(a)], [x, y, z, w] = roll;
  const out: [number, number, number, number] = [bw * x + bx * w + by * z - bz * y, bw * y - bx * z + by * w + bz * x, bw * z + bx * y - by * x + bz * w, bw * w - bx * x - by * y - bz * z];
  const l = Math.hypot(...out) || 1;
  return out.map((v) => v / l) as [number, number, number, number];
}

/** The marbles of a state, where the sim has them (or in their cups). */
function places(s: Readonly<TiltState>, t: TableMaze): { x: number; z: number; home: boolean }[] {
  const [ax, az] = t.at(s.x, s.y);
  const out = [{ x: ax, z: az, home: !!s.aHome }];
  if (s.b) {
    const [bx, bz] = t.at(s.b.x, s.b.y);
    out.push({ x: bx, z: bz, home: !!s.bHome });
  }
  return out;
}

export interface TableNow {
  t: TableMaze;
  lean: Lean;
  balls: TableBall[];
  /** Each gate: 0 shut to 1 open, and whether it stays open for good. */
  gates: { open: number; locked: boolean }[];
  keys: number[];
  /** Which dishes hold a marble. */
  down: boolean[];
  /** 0 to 1 as this maze settles onto the table. */
  arrive: number;
}

/**
 * The table as it is this frame. The lean follows the pad on a light spring (a short wind-up, then it settles), the
 * marbles roll as far as they have moved, a marble that fell drops into its hole for the first part of the sim's own
 * hold, and a gate's doors swing. `still`: no memory between frames (reduced motion, a still picture).
 */
export function tableNow(s: Readonly<TiltState>, mem: TableMemory, still = false): TableNow {
  const m = mazeNow(s), t = tableMaze(m);
  const all = s.list.length, over = s.ended !== 0;
  const steps = mem.tick < 0 || s.tick < mem.tick || s.level !== mem.level ? 0 : Math.min(30, s.tick - mem.tick);
  const want: Lean = { x: ((s.lx ?? 0) / TILT_LEAN_R) * TABLE.dip, z: ((s.ly ?? 0) / TILT_LEAN_R) * TABLE.dip };
  const now = places(s, t);
  const isOpen = t.gates.map((g) => (((s.keysGot ?? 0) >> g.bit) & 1) === 1);
  const got = t.keys.map((_, i) => ((s.keysGot ?? 0) >> i) & 1);
  if (!steps && (mem.tick !== s.tick || mem.level !== s.level) || still) {
    const next = mem.level >= 0 && s.level !== mem.level && s.tick >= mem.tick;
    mem.level = s.level;
    mem.lean = next && !still ? mem.lean : { ...want };
    mem.speed = { x: 0, z: 0 };
    mem.gates = isOpen.map((o) => (o ? 1 : 0));
    mem.keys = got.map((g) => (g ? 1 : 0));
    mem.balls = now.map((b, i) => ({ x: b.x, z: b.z, roll: i ? [0.1, 0.4, -0.3, 0.86] : [...NO_ROLL] }));
    mem.drops = [null, null];
    mem.fresh = next && !still ? 0 : 999;
    mem.homes = now.map((b) => (b.home ? 1 : 0));
  }
  if ((s.falls ?? 0) > mem.falls && steps) {
    now.forEach((b, i) => {
      const was = mem.balls[i];
      if (!was || Math.hypot(was.x - b.x, was.z - b.z) < t.q * 0.5 || !t.pits.length) return;
      const pit = t.pits.reduce((a, p) => (Math.hypot(p.x - was.x, p.z - was.z) < Math.hypot(a.x - was.x, a.z - was.z) ? p : a));
      mem.drops[i] = { x: was.x, z: was.z, px: pit.x, pz: pit.z };
      was.x = b.x;
      was.z = b.z;
    });
  }
  mem.falls = s.falls ?? 0;
  for (let n = 0; n < steps; n++) {
    for (const a of ["x", "z"] as const) {
      mem.speed[a] = mem.speed[a] * 0.72 + (want[a] - mem.lean[a]) * 0.085;
      mem.lean[a] += mem.speed[a];
    }
    mem.fresh++;
    isOpen.forEach((o, i) => { mem.gates[i] = clamp((mem.gates[i] ?? 0) + (o ? 1 / 16 : -1 / 12)); });
    got.forEach((g, i) => { mem.keys[i] = clamp((mem.keys[i] ?? 0) + (g ? 1 / 20 : -1)); });
    now.forEach((b, i) => { mem.homes[i] = b.home ? clamp((mem.homes[i] ?? 0) + 1 / 22) : 0; });
  }
  now.forEach((b, i) => {
    const was = (mem.balls[i] ??= { x: b.x, z: b.z, roll: [...NO_ROLL] });
    if (steps && !b.home) was.roll = rolled(was.roll, b.x - was.x, b.z - was.z, t.marble);
    was.x = b.x;
    was.z = b.z;
  });
  mem.tick = s.tick;
  const done = over && s.mazes >= all;
  const balls: TableBall[] = now.map((b, i) => {
    const roll = mem.balls[i]!.roll, hold = (i ? s.holdB : s.holdA) ?? 0, left = hold - s.tick, drop = mem.drops[i];
    const r = t.marble, cup = t.cups[i]!;
    if (b.home || done) {
      // Over its cup's edge and down, with one small settle.
      const u = done && !b.home ? 1 : mem.homes[i] ?? 1, e = 1 - (1 - u) ** 3, low = -0.5 * r;
      return { blue: !i, x: b.x + (cup.x - b.x) * e, z: b.z + (cup.z - b.z) * e, y: r + low * e + Math.sin(u * Math.PI * 2) * (1 - u) * r * 0.16, r, roll, home: true, sunk: 0 };
    }
    if (left > 0) {
      const part = TILT_X_FALL_HOLD * 0.45, u = (TILT_X_FALL_HOLD - left) / part;
      if (drop && u < 1) {
        const e = clamp(u * 3), f = clamp((u - 0.15) / 0.85) ** 1.7;
        return { blue: !i, x: drop.x + (drop.px - drop.x) * e, z: drop.z + (drop.pz - drop.z) * e, y: r - f * r * 3, r: r * (1 - 0.5 * f), roll, home: false, sunk: Math.max(0.01, f) };
      }
      const back = still ? 1 : clamp(1 - left / (TILT_X_FALL_HOLD * 0.55));
      return { blue: !i, x: b.x, z: b.z, y: r * (0.3 + 0.7 * back), r: r * (0.3 + 0.7 * back), roll, home: false, sunk: 0 };
    }
    mem.drops[i] = null;
    return { blue: !i, x: b.x, z: b.z, y: r, r, roll, home: false, sunk: 0 };
  });
  return {
    t, balls,
    lean: { x: mem.lean.x, z: mem.lean.z },
    gates: t.gates.map((g, i) => ({ open: mem.gates[i] ?? 0, locked: isOpen[i]! && (g.kind === "key" || (((s.plateLock ?? 0) >> g.plate) & 1) === 1) })),
    keys: t.keys.map((_, i) => mem.keys[i] ?? 0),
    down: t.dishes.map((_, i) => (((s.plateDown ?? 0) >> i) & 1) === 1),
    arrive: clamp(mem.fresh / 16),
  };
}

/** The par time left on the brass plate: "0:08", or a dash once it is gone; on tiltRev 16 the points still on offer, "+14", before the dash. */
export function parText(s: Readonly<TiltState>): string {
  const left = Math.ceil(tiltParLeftX(s as TiltState) / 60);
  if (left <= 0 && s.timed) {
    const points = tiltTimeLeftPoints(s as TiltState);
    return points > 0 ? `+${points}` : "—";
  }
  return left > 0 ? `${Math.trunc(left / 60)}:${String(left % 60).padStart(2, "0")}` : "—";
}
/** The jewels in the frame's foot: each maze's place, and the par plate's at its head (TS). */
export const pipAt = (n: number, all: number): Vec3 => [(n - (all - 1) / 2) * 0.5, TABLE.high + 0.015, TABLE.down / 2 + TABLE.rail * 0.52];
export const PAR_AT: Vec3 = [0, 0.68, -TABLE.down / 2 - TABLE.rail / 2];
/** The gold ball's place on the pad for a lean, as a share of the pad's radius. */
export const knobAt = (s: Readonly<TiltState>): [number, number] => [((s.lx ?? 0) / TILT_LEAN_R) * 0.62, ((s.ly ?? 0) / TILT_LEAN_R) * 0.62];

/* ================================ The mazes done ================================ */

let last = { done: 0, all: 4 };
/** The live stage notes how many mazes its round has done, for the balls on the performance box's dial (display only). */
export const noteTableCount = (done: number, all: number): void => {
  if (last.done !== done || last.all !== all) last = { done, all };
};
/** The live stage's own canvas size, px: the stage fills its slot, so a touch is turned back into px through it. */
export interface TableStage {
  width: number;
  height: number;
}
export const tableStage: TableStage = { width: 0, height: 0 };
/** Both live pictures (2D and 3D) note what they were given to draw. */
export function noteTableStage(stage: TableStage, size: Readonly<TableStage>, s: Readonly<TiltState>): void {
  stage.width = size.width;
  stage.height = size.height;
  noteTableCount(s.mazes, s.list.length);
}
export const tableCount = (): Readonly<{ done: number; all: number }> => last;
