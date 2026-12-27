/**
 * Tight Fit (Pattern, real time, Dec 2026; `tightFitRev` 1): the deterministic sim.
 *
 * Walls come down a tunnel, each with a shape cut out of it. The player turns a crystal of joined cubes so that its outline,
 * seen from the front, is exactly the hole: a quarter turn at a time, left, right, up, down, or a spin on the spot. Holding
 * charges the wall (the wall comes four and a half times as fast) and turning goes on working while charging. A wall met with
 * any other outline is a crash and costs a shield. Every wall has a par: the fewest turns that fit its crystal to its hole.
 *
 * Integers only, 60 ticks a second, no clock, no Math.random. The walls are dealt once on the server from the room seed
 * (`tightfitDeal.ts`) and stored on the round; the sim only reads them.
 *
 * Input (k = 7): `a` is what the player did: 0 to 3 a turn left, right, up, down; 4 a clockwise spin, 5 an anticlockwise one;
 * 6 the charge begins, 7 it ends. `b` and `c` are 0.
 *
 * Scoring (the arcade standard, `docs/arcade-standard/tightfit.md`): Walls 140 on a straight line over the level's walls;
 * No wasted turns 40, an equal share for each wall passed in its par; Speed 20, only when every wall is passed.
 */
import { inputRange, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { stdFinal, stdLine, stdPart, stdSpeedInt, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve } from "./scoreBands";

export const TIGHT_FIT_REV = 1;

export type TightFitLevel = "easy" | "normal" | "hard" | "expert";
export const TIGHT_FIT_LEVELS: readonly TightFitLevel[] = ["easy", "normal", "hard", "expert"];

export const TF_INPUT = 7;
export const TF_LEFT = 0;
export const TF_RIGHT = 1;
export const TF_UP = 2;
export const TF_DOWN = 3;
export const TF_CW = 4;
export const TF_CCW = 5;
export const TF_CHARGE = 6;
export const TF_EASE = 7;
/** The six turns, in input order. */
export const TF_TURNS = 6;

/** A wall's travel is counted in halves of a tick: this much a tick, and this much charging. */
export const TF_PACE = 2;
export const TF_PACE_CHARGE = 9;
/** The pause after a wall is passed, and after a crash (ticks). */
export const TF_PASS_PAUSE = 20;
export const TF_CRASH_PAUSE = 44;
/** The crystal's turn takes this long to show (ticks); in the sim it is turned at once. */
export const TF_TURN_TICKS = 8;
/** A crystal fits in a box this many cubes a side, and every hole in a square of it. */
export const TF_SIDE = 3;

export const TF_WALLS_MAX = 140;
export const TF_CLEAN_MAX = 40;
export const TF_SPEED_MAX = 20;

/** One cube of a crystal: x to the right, y down, z away from the player. */
export type TightFitCube = readonly [number, number, number];

export interface TightFitWall {
  /** The crystal as it arrives. */
  cubes: TightFitCube[];
  /** The hole: a bit a square, row by row from the top left of a 3 by 3 square, pushed up against its top left corner. */
  hole: number;
  /** The fewest turns that fit the crystal to the hole. */
  par: number;
}

export interface TightFitLevelSpec {
  walls: number;
  /** Ticks a wall takes to arrive without charging. */
  arrive: number;
  shields: number;
  /** Cubes in a crystal, from the first wall to the last. */
  cubes: readonly number[];
  /** Pars dealt, in the same way. */
  pars: readonly number[];
  /** Crystals are never flat. */
  solid: boolean;
  /** At least one cube is hidden behind the outline when it fits. */
  hidden: boolean;
  /** The crystal arrives looking nearly right: at most this many squares differ from the hole (0: any). */
  near: number;
  /** At most this many of the crystal's 24 ways round fit the hole. */
  fits: number;
  /** The fewest squares a hole has, and the most walls of a run whose holes are one shape. */
  squares: number;
  same: number;
  /** Speed pays in full at this many seconds, and nothing at the second figure. */
  speed: readonly [number, number];
}

/** Each level asks for more thought: more cubes and turns, then no flat crystals, then hidden cubes and near misses. */
export const TIGHT_FIT_LEVEL_SPECS: Readonly<Record<TightFitLevel, TightFitLevelSpec>> = {
  easy: { walls: 12, arrive: 312, shields: 4, cubes: [3, 4, 4, 5], pars: [1, 1, 1, 2], solid: false, hidden: false, near: 0, fits: 8, squares: 2, same: 3, speed: [32, 62] },
  normal: { walls: 15, arrive: 264, shields: 3, cubes: [4, 5], pars: [1, 1, 2, 2], solid: false, hidden: false, near: 0, fits: 6, squares: 3, same: 3, speed: [38, 66] },
  hard: { walls: 17, arrive: 240, shields: 3, cubes: [5, 6], pars: [1, 2, 2, 3], solid: true, hidden: false, near: 0, fits: 4, squares: 4, same: 2, speed: [43, 68] },
  expert: { walls: 19, arrive: 216, shields: 3, cubes: [6, 7], pars: [2, 2, 3, 3], solid: true, hidden: true, near: 4, fits: 3, squares: 4, same: 2, speed: [48, 68] },
};

/* ---- The 24 ways round ---- */

type Matrix = readonly number[];
/** What each turn does to a cube, as a 3 by 3 matrix, in input order (x right, y down, z away): the front face goes the way the thumb does. */
const TURN_MATRICES: readonly Matrix[] = [
  [0, 0, 1, 0, 1, 0, -1, 0, 0],
  [0, 0, -1, 0, 1, 0, 1, 0, 0],
  [1, 0, 0, 0, 0, 1, 0, -1, 0],
  [1, 0, 0, 0, 0, -1, 0, 1, 0],
  [0, -1, 0, 1, 0, 0, 0, 0, 1],
  [0, 1, 0, -1, 0, 0, 0, 0, 1],
];
const times = (a: Matrix, b: Matrix): number[] => {
  const out: number[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push(a[r * 3]! * b[c]! + a[r * 3 + 1]! * b[3 + c]! + a[r * 3 + 2]! * b[6 + c]!);
  return out;
};
function waysRound(): { ways: readonly Matrix[]; next: readonly (readonly number[])[] } {
  const ways: Matrix[] = [[1, 0, 0, 0, 1, 0, 0, 0, 1]];
  const next: number[][] = [];
  const names = new Map([[ways[0]!.join(), 0]]);
  for (let i = 0; i < ways.length; i++) {
    next.push(
      TURN_MATRICES.map((m) => {
        const to = times(m, ways[i]!);
        const name = to.join();
        let at = names.get(name);
        if (at === undefined) {
          at = ways.length;
          names.set(name, at);
          ways.push(to);
        }
        return at;
      }),
    );
  }
  return { ways, next };
}
const WAYS = waysRound();
/** The matrices of the 24 ways round (0 is the crystal as dealt). */
export const TF_WAYS: readonly Matrix[] = WAYS.ways;
/** `TF_NEXT[way][turn]`: the way round after a turn. */
export const TF_NEXT: readonly (readonly number[])[] = WAYS.next;

/** The cubes turned to `way`, pushed up against 0, 0, 0. */
export function tfCubes(cubes: readonly TightFitCube[], way: number): TightFitCube[] {
  const m = TF_WAYS[way]!;
  const out = cubes.map(([x, y, z]) => [m[0]! * x + m[1]! * y + m[2]! * z, m[3]! * x + m[4]! * y + m[5]! * z, m[6]! * x + m[7]! * y + m[8]! * z] as [number, number, number]);
  const low = [0, 1, 2].map((k) => Math.min(...out.map((c) => c[k]!)));
  return out.map(([x, y, z]) => [x - low[0]!, y - low[1]!, z - low[2]!]);
}
/** The outline from the front, as a hole's bits. */
export function tfOutline(cubes: readonly TightFitCube[], way: number): number {
  let bits = 0;
  for (const [x, y] of tfCubes(cubes, way)) bits |= 1 << (y * TF_SIDE + x);
  return bits;
}
/** The squares of a hole. */
export function tfHoleSquares(hole: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < TF_SIDE * TF_SIDE; i++) if (hole & (1 << i)) out.push({ x: i % TF_SIDE, y: Math.trunc(i / TF_SIDE) });
  return out;
}
/** The turns that fit a crystal to a hole from `way`, fewest first found (empty when it fits already), or null when none does. */
export function tfSolve(cubes: readonly TightFitCube[], hole: number, way = 0): number[] | null {
  const fits = TF_WAYS.map((_, w) => tfOutline(cubes, w) === hole);
  const seen = new Set([way]);
  let front: { way: number; turns: number[] }[] = [{ way, turns: [] }];
  while (front.length) {
    const hit = front.find((f) => fits[f.way]);
    if (hit) return hit.turns;
    const then: typeof front = [];
    for (const f of front)
      for (let k = 0; k < TF_TURNS; k++) {
        const to = TF_NEXT[f.way]![k]!;
        if (seen.has(to)) continue;
        seen.add(to);
        then.push({ way: to, turns: [...f.turns, k] });
      }
    front = then;
  }
  return null;
}

/* ---- The run ---- */

export interface TightFitDone {
  ok: boolean;
  turns: number;
  /** The way round it met the wall. */
  way: number;
  /** The tick it met the wall. */
  tick: number;
}

export interface TightFitState {
  tick: number;
  level: TightFitLevel;
  walls: readonly TightFitWall[];
  /** The wall coming (its count once the run is over). */
  i: number;
  /** How far off it is, from `arrive * TF_PACE` down to 0. */
  z: number;
  /** The crystal's way round (TF_WAYS). */
  way: number;
  /** Turns made at this wall. */
  turns: number;
  charge: 0 | 1;
  /** Counts down after a wall is met. */
  pause: number;
  shields: number;
  passed: number;
  /** Walls passed in their par. */
  neat: number;
  /** Walls passed with a turn in the last quarter second (display only: the replay's moments). */
  late: number;
  /** The last turn, for the picture: what it was, the way round before it and its tick. */
  turned: { k: number; from: number; tick: number } | null;
  done: readonly TightFitDone[];
  acted: 0 | 1;
}

export function tightFitInit(level: TightFitLevel, walls: readonly TightFitWall[]): TightFitState {
  const spec = TIGHT_FIT_LEVEL_SPECS[level];
  return { tick: 0, level, walls, i: 0, z: spec.arrive * TF_PACE, way: 0, turns: 0, charge: 0, pause: 0, shields: spec.shields, passed: 0, neat: 0, late: 0, turned: null, done: [], acted: 0 };
}

/** The longest a run can last: every wall unhurried, every shield spent. */
export function tfRunTicks(level: TightFitLevel): number {
  const spec = TIGHT_FIT_LEVEL_SPECS[level];
  return spec.walls * (spec.arrive + TF_PASS_PAUSE) + spec.shields * (TF_CRASH_PAUSE - TF_PASS_PAUSE);
}
export const tightFitIsOver = (s: TightFitState): boolean => s.pause === 0 && (s.i >= s.walls.length || s.shields <= 0);
/** Reached the end of the tunnel with a shield left. */
export const tightFitWon = (s: TightFitState): boolean => s.shields > 0 && s.done.length === s.walls.length;

/** One tick. Pure: the state passed in is never changed. */
export function tightFitStep(prev: TightFitState, input: ArcadeInputEvent | null): TightFitState {
  if (tightFitIsOver(prev)) return prev;
  const s: TightFitState = { ...prev, tick: prev.tick + 1 };
  if (input) {
    s.acted = 1;
    if (input.a === TF_CHARGE) s.charge = 1;
    else if (input.a === TF_EASE) s.charge = 0;
  }
  if (s.pause > 0) {
    // The wall just met is still going by (or lies in pieces): a turn does nothing until the next crystal is up.
    s.pause--;
    if (s.pause > 0 || s.shields <= 0) return s;
    s.i++;
    if (s.i >= s.walls.length) return s;
    return { ...s, z: TIGHT_FIT_LEVEL_SPECS[s.level].arrive * TF_PACE, way: 0, turns: 0, turned: null };
  }
  if (input && input.a < TF_TURNS) {
    s.turned = { k: input.a, from: s.way, tick: s.tick };
    s.way = TF_NEXT[s.way]![input.a]!;
    s.turns++;
  }
  s.z -= s.charge ? TF_PACE_CHARGE : TF_PACE;
  if (s.z > 0) return s;
  s.z = 0;
  const wall = s.walls[s.i]!;
  const ok = tfOutline(wall.cubes, s.way) === wall.hole;
  if (ok) {
    s.passed++;
    if (s.turns <= wall.par) s.neat++;
    if (s.turned && s.tick - s.turned.tick <= 15) s.late++;
  } else s.shields--;
  s.pause = ok ? TF_PASS_PAUSE : TF_CRASH_PAUSE;
  s.done = [...s.done, { ok, turns: s.turns, way: s.way, tick: s.tick }];
  return s;
}

/* ---- Scoring ---- */

const PARTS = [
  { key: "core", label: "Walls", max: TF_WALLS_MAX, how: "an equal share for every wall you fit through" },
  { key: "neat", label: "No wasted turns", max: TF_CLEAN_MAX, how: "an equal share for every wall you fit in the fewest turns" },
  { key: "speed", label: "Speed", max: TF_SPEED_MAX, how: "for how fast you finish, if you fit through every wall" },
] as const;
export const TF_STD_SPEC: StdSpec = { field: "tightFitRev", rev: TIGHT_FIT_REV, parts: PARTS.map((p) => ({ ...p })) };
/** The core's straight line, in walls of a hundred (LIVE_BANDS' curve for a game on the standard). */
export const TF_BAND_CURVE = bandCurve([0, 100], [0, TF_WALLS_MAX]);

export interface TightFitScore {
  core: number;
  neat: number;
  speed: number;
  score: number;
}

export function tightFitScoreParts(s: TightFitState): TightFitScore {
  const n = Math.max(1, s.walls.length);
  const [full, none] = TIGHT_FIT_LEVEL_SPECS[s.level].speed;
  const core = stdLine(TF_WALLS_MAX, s.passed, n);
  const neat = stdLine(TF_CLEAN_MAX, s.neat, n);
  const speed = s.passed === s.walls.length && s.passed > 0 ? stdSpeedInt(TF_SPEED_MAX, s.done.at(-1)!.tick, full * 60, none * 60) : 0;
  return { core, neat, speed, score: stdFinal(core + neat + speed, s.acted === 1) };
}
export const tightFitScore = (s: TightFitState): number => tightFitScoreParts(s).score;

/** The run's parts for the reveal (arcadeStandard's list; they add up to the stored score). */
export function tightFitStdParts(s: TightFitState): StdPart[] {
  const p = tightFitScoreParts(s);
  const n = s.walls.length;
  const last = s.done.at(-1);
  return [
    stdPart(TF_STD_SPEC, "core", p.core, `${s.passed} of ${n} walls`),
    stdPart(TF_STD_SPEC, "neat", p.neat, `${s.neat} of ${n} walls`),
    stdPart(TF_STD_SPEC, "speed", p.speed, s.passed === n && last ? `${Math.trunc(last.tick / 60)} s` : "fit every wall"),
  ];
}

/* ---- The engine's side ---- */

export const TF_INPUT_RANGES: readonly InputRange[] = [inputRange(TF_INPUT, [0, 7], [0, 0], [0, 0])];

export const TF_CHECKPOINT_INTERVAL = 60;
export interface TightFitCheckpoint {
  tick: number;
  wall: number;
  z: number;
  way: number;
  passed: number;
  shields: number;
  checksum: number;
}
export const TF_CHECKPOINT_KEYS = ["tick", "wall", "z", "way", "passed", "shields", "checksum"] as const;

export function tightFitCheckpoint(s: TightFitState): TightFitCheckpoint {
  const snap = { tick: s.tick, wall: s.i, z: s.z, way: s.way, passed: s.passed, shields: s.shields };
  let checksum = 0x811c9dc5;
  for (const value of [...Object.values(snap), s.turns, s.charge, s.pause, s.neat]) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snap, checksum };
}

/** The game for a dealt round (draw is the renderer's; the sim and the server replay never draw). */
export function tightFitGameFor(level: TightFitLevel, walls: readonly TightFitWall[]): ArcadeGame<TightFitState, ArcadeInputEvent | null> {
  return {
    key: "tightfit",
    runTicks: tfRunTicks(level),
    init: () => tightFitInit(level, walls),
    step: tightFitStep,
    isOver: tightFitIsOver,
    score: tightFitScore,
    draw: () => {},
    inputRanges: TF_INPUT_RANGES,
  };
}
