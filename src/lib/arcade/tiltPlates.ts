/**
 * Tilt, tiltRev 15 (22 Dec 2026; docs/gameplay/games/tilt.md, docs/arcade-standard/tilt.md "tiltRev 15"): pressure plates.
 *
 * tiltRev 14's leaned table, marbles, keys, ice and black holes, with:
 *  - Easy and Normal on tiltRev 14's own mazes and pars (Easy one marble and keys; Normal ice, holes and the amber marble
 *    from maze 3), and new mazes at Hard and Expert built round a shared table: precision, coordination, cooperation;
 *  - pressure plates (Hard and Expert): a shallow dish at a dead end, linked to a gate. A marble in the dish opens the
 *    gate. A gentle lean keeps it there; past TILT_PLATE.hold it climbs the rim and rolls out. The gate shuts again unless
 *    a marble stands in the gateway; once a marble is right through, the gate is locked open for the rest of the maze;
 *  - both cups beyond every gate, so no order of play can leave a marble shut out: until the last gate is locked open both
 *    marbles are on its near side, and every dish and key can be reached from there;
 *  - score: marbles and mazes 170 (an even share a maze; the maze being played pays part of its share for the nearest the
 *    marbles have been to home), par times 30 (an even share a maze). Rounded once. No clean-run or speed points.
 *
 * The plates' gates follow the keys' in `Maze.gates`, so a gate is open when its bit of `keysGot` is set, whichever kind
 * it is. Integer only; the sim never reads the clock.
 */
import { stdFinal, stdRoundOnce, type StdSpec } from "./arcadeStandard";
import { clampInt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import * as tilt from "./tilt";
import type { BandCurve, BandParts } from "./scoreBands";
import type { Maze, TiltLevel, TiltState } from "./tilt";

const FP = 256;

/** Trial values, for Joe's tuning. */
export const TILT_PLATE = {
  /** The dish's rim, px from its centre: a marble's centre within it is seated. */
  rim: 9,
  /** The strongest lean (of the pad's 64) toward the way out that a seated marble holds against. */
  hold: 40,
  /** How fast the dish settles a marble: it loses 1 / damp of its speed a tick. */
  damp: 4,
} as const;

/** How much of a maze's share the maze being played can pay before its marbles are home, %. */
export const TILT_V15_PARTIAL_PCT = 60;

/** What a maze asks for: a route on its own, two marbles on one table, or one marble holding a gate for the other. */
export type TiltLayout = "precision" | "coordination" | "cooperation";
export interface TiltMazeSpecV15 {
  layout: TiltLayout;
  /** Cells across, and the length of the blue marble's route its cup is placed nearest. */
  n: number;
  route: number;
  pits: number;
  ice: number;
  /** Cooperation: a key as well, its gate before the plate's or beyond it. */
  key?: "before" | "beyond";
  /** Par: the maze's walk times × this / 100. */
  parScale: number;
}

/** Trial values: Hard's and Expert's mazes in order. */
export const TILT_LEVELS_V15: Readonly<Record<"hard" | "expert", readonly TiltMazeSpecV15[]>> = {
  hard: [
    { layout: "coordination", n: 11, route: 28, pits: 3, ice: 2, parScale: 122 },
    { layout: "cooperation", n: 11, route: 24, pits: 2, ice: 1, parScale: 122 },
    { layout: "precision", n: 13, route: 42, pits: 4, ice: 2, parScale: 122 },
    { layout: "cooperation", n: 13, route: 30, pits: 3, ice: 2, key: "before", parScale: 122 },
  ],
  expert: [
    { layout: "cooperation", n: 13, route: 30, pits: 3, ice: 3, key: "before", parScale: 112 },
    { layout: "cooperation", n: 13, route: 32, pits: 3, ice: 3, key: "beyond", parScale: 112 },
    { layout: "cooperation", n: 15, route: 34, pits: 4, ice: 4, key: "before", parScale: 112 },
    { layout: "cooperation", n: 15, route: 36, pits: 4, ice: 4, key: "beyond", parScale: 112 },
  ],
};

/** A level's settings in one line each (the level registry mirrors it; tilt-plates-check). Mazes are numbered from 1. */
export function tiltV15LevelSettings(level: TiltLevel) {
  const old = tilt.TILT_LEVELS_V13.easy;
  const list = level === "easy" ? null : TILT_LEVELS_V15[level];
  const at = (is: (m: TiltMazeSpecV15) => boolean) => (list ?? []).flatMap((m, i) => (is(m) ? [i + 1] : []));
  return {
    mazes: list?.length ?? old.sizes.length,
    sizes: list?.map((m) => m.n) ?? [...old.sizes],
    routes: list?.map((m) => m.route) ?? [...old.routes],
    pits: list?.map((m) => m.pits) ?? [...old.pits],
    ice: list?.map((m) => m.ice) ?? [...old.ice],
    twoMazes: at((m) => m.layout !== "precision"),
    plateMazes: at((m) => m.layout === "cooperation"),
    keyMazes: list ? at((m) => m.layout !== "cooperation" || m.key !== undefined) : old.sizes.map((_, i) => i + 1),
    parScale: list?.[0]!.parScale ?? old.parScale,
  };
}

export const TILT_V15_CORE = 170;
export const TILT_V15_PAR = 30;

/* ============================== The plates ============================== */

const cellAt = (m: Maze, x: number, y: number) => tilt.tiltCellOf(m, x, y);

/** A marble's place in a dish (its offset from the centre, FP), or null when it is not in one. */
export function tiltDishOffset(m: Maze, x: number, y: number): { k: number; ox: number; oy: number } | null {
  if (!m.plates?.length) return null;
  const k = m.plates.indexOf(cellAt(m, x, y));
  if (k < 0) return null;
  const p = tilt.tiltCellCentre(m, m.plates[k]!);
  const ox = x - p.x;
  const oy = y - p.y;
  const rim = TILT_PLATE.rim * FP;
  return ox * ox + oy * oy <= rim * rim ? { k, ox, oy } : null;
}

/** The dish's pull back to its centre at an offset: at the rim it is exactly a lean of `hold`. */
export function tiltDishPull(offset: number): number {
  return Math.trunc((offset * tilt.TILT_GRAVITY * TILT_PLATE.hold) / (tilt.TILT_LEAN_R * TILT_PLATE.rim * FP));
}

/** The cells beyond gate `g` of a maze (the side without the marbles' starts). */
const beyond = new WeakMap<Maze, Set<number>[]>();
export function tiltBeyond(m: Maze, g: number): Set<number> {
  let all = beyond.get(m);
  if (!all) {
    all = [];
    const gates = m.gates ?? [];
    for (let k = 0; 2 * k < gates.length; k++) all.push(sideOf(m, tilt.tiltCellStep(m, gates[2 * k]!, gates[2 * k + 1]!), gates[2 * k]!));
    beyond.set(m, all);
  }
  return all[g]!;
}

/** The cells reached from `from` without crossing to `not` (a neighbour of `from`; the maze is a tree). */
function sideOf(m: Maze, from: number, not: number): Set<number> {
  const seen = new Set<number>([from]);
  const queue = [from];
  for (let q = 0; q < queue.length; q++)
    for (let d = 0; d < 4; d++) {
      const nc = tilt.tiltOpenNeighbour(m, queue[q]!, d);
      if (nc < 0 || seen.has(nc) || (queue[q] === from && nc === not)) continue;
      seen.add(nc);
      queue.push(nc);
    }
  return seen;
}

/** Whether a marble stands in gate `g`'s gateway (any of it across the gate's line). */
export function tiltInGateway(m: Maze, g: number, x: number, y: number): boolean {
  const c = m.gates![2 * g]!;
  const d = m.gates![2 * g + 1]!;
  const at = cellAt(m, x, y);
  if (at !== c && at !== tilt.tiltCellStep(m, c, d)) return false;
  const i = c % m.n;
  const j = Math.trunc(c / m.n);
  const line = d === 0 ? (i + 1) * m.cs - x : d === 2 ? i * m.cs - x : d === 1 ? (j + 1) * m.cs - y : j * m.cs - y;
  return Math.abs(line) < m.br;
}

/** After the marbles have moved: which dishes hold one, and each plate gate open, shut or locked open. */
export function stepPlates(s: TiltState, m: Maze, live: readonly { x: number; y: number }[]): void {
  const keys = m.keys?.length ?? 0;
  let seated = 0;
  for (const b of live) {
    const at = tiltDishOffset(m, b.x, b.y);
    if (at) seated |= 1 << at.k;
  }
  let locked = s.plateLock ?? 0;
  let open = s.keysGot ?? 0;
  m.plates!.forEach((_, k) => {
    const g = keys + k;
    const bit = 1 << k;
    const gate = 1 << g;
    const standing = live.some((b) => tiltInGateway(m, g, b.x, b.y));
    // Right through: a marble beyond the gate with none of it in the gateway.
    if (!(locked & bit) && open & gate && live.some((b) => tiltBeyond(m, g).has(cellAt(m, b.x, b.y)) && !tiltInGateway(m, g, b.x, b.y))) {
      locked |= bit;
      s.plateTick = s.tick;
    }
    const now = Boolean(locked & bit || seated & bit || (open & gate && standing));
    open = now ? open | gate : open & ~gate;
  });
  s.plateLock = locked;
  s.plateDown = seated;
  s.keysGot = open;
}

/* ============================== The mazes ============================== */

type Draw = (n: number) => number;

const plain = (m: Maze, spec: TiltMazeSpecV15): Maze => {
  const bare: Maze = { ...m, stars: [], starXY: [], quick: [], quickAt: [], br: Math.trunc((m.cs * tilt.TILT_L_BALL) / 100), keyReach: Math.trunc((m.cs * tilt.TILT_B_KEY_REACH) / 100) };
  return { ...bare, par: tilt.tiltParT(bare, spec.parScale) };
};

/** A precision or coordination maze: tiltRev 8's carve and pieces, one marble or two. */
function openMaze(draw: Draw, spec: TiltMazeSpecV15): Maze | null {
  const two = spec.layout === "coordination";
  const m = tilt.tiltDecorate(tilt.tiltCarve(draw, { n: spec.n, route: spec.route, pits: spec.pits, pitHops: 2 }), two, draw, { patches: spec.ice, quick: spec.ice ? 1 : 0 });
  const ok = m.pits.length === spec.pits && m.keys?.length === 1 && (m.start2 ?? -1) >= 0 === two && tilt.tiltCupReachableX(m, 0) && tilt.tiltCupReachableX(m, 1);
  return ok ? plain(m, spec) : null;
}

/** The directions walked from cell to cell. */
function dirsOf(m: Maze, walk: readonly number[]): number[] {
  return walk.slice(1).map((c, i) => [0, 1, 2, 3].find((d) => tilt.tiltCellStep(m, walk[i]!, d) === c)!);
}

/** The only way out of a dead end. */
export function tiltDishWay(m: Maze, c: number): number {
  return [0, 1, 2, 3].find((d) => tilt.tiltOpenNeighbour(m, c, d) >= 0) ?? 0;
}

/** A cooperation maze from one carve, or null where the carve has no room for it. */
function plateMaze(draw: Draw, spec: TiltMazeSpecV15): Maze | null {
  const m = tilt.tiltCarve(draw, { n: spec.n, route: spec.route, pits: 0 });
  const n = m.n;
  const cells = Array.from({ length: n * n }, (_, c) => c).filter((c) => m.inside[c]);
  const route = tilt.tiltPathX(m, m.start, m.exit);
  const degree = (c: number) => [0, 1, 2, 3].filter((d) => tilt.tiltOpenNeighbour(m, c, d) >= 0).length;
  const L = route.length;
  // The gates' places on the blue marble's route: one, or two with a stretch between them.
  const at = spec.key
    ? [Math.trunc((L * (22 + draw(14))) / 100), Math.trunc((L * (55 + draw(18))) / 100)]
    : [Math.trunc((L * (35 + draw(25))) / 100)];
  if (at[0]! < 2 || at.at(-1)! + 3 > L) return null;
  const gate = (k: number) => ({ c: route[at[k]!]!, d: dirsOf(m, [route[at[k]!]!, route[at[k]! + 1]!])[0]! });
  const near = sideOf(m, route[at[0]!]!, route[at[0]! + 1]!);
  const far = sideOf(m, route[at.at(-1)! + 1]!, route[at.at(-1)!]!);
  const mid = new Set(cells.filter((c) => !near.has(c) && !far.has(c)));
  const pick = <T,>(list: readonly T[]): T | undefined => (list.length ? list[draw(list.length)] : undefined);
  const hops = (a: number, b: number) => tilt.tiltPathX(m, a, b).length - 1;

  // The amber marble: its cup on the rim beyond the last gate, away from the blue cup; its start on the near side.
  const rim = cells.filter((c) => far.has(c) && c !== m.exit && hops(c, m.exit) >= 4 && tilt.tiltWayOut(m, c) >= 0);
  const exit2 = pick(rim);
  const start2 = pick([...near].filter((c) => c !== m.start && hops(c, m.start) >= 4 && c !== route[at[0]!] && hops(c, route[at[0]!]!) >= 3));
  if (exit2 === undefined || start2 === undefined) return null;

  // The dish: a dead end on the plate gate's near side whose way out the other marble must also lean toward on its road
  // from there to the gate, so the lean has to be gentle for part of it.
  const g = spec.key === "before" ? 1 : 0;
  const room = spec.key === "before" ? mid : near;
  const from = spec.key === "before" ? [route[at[0]! + 1]!] : [m.start, start2];
  const door = route[at[g]!]!;
  const holds = [...room].filter((c) => {
    if (degree(c) !== 1 || c === m.start || c === start2 || route.includes(c) || hops(c, door) < 3) return false;
    const way = tiltDishWay(m, c);
    return from.every((f) => hops(f, c) <= 14 && [...dirsOf(m, tilt.tiltPathX(m, f, door)), gate(g).d].filter((d) => d === way).length >= 2);
  });
  const plate = pick(holds);
  if (plate === undefined) return null;

  // The key: a short way off the road, on its gate's near side.
  const roads = new Set<number>([...route, ...tilt.tiltPathX(m, start2, exit2), ...tilt.tiltPathX(m, start2, plate), ...tilt.tiltPathX(m, m.start, plate)]);
  const used = new Set<number>([m.start, start2, m.exit, exit2, plate]);
  const off = (c: number) => Math.min(...[...roads].map((r) => hops(c, r)));
  let key: number | undefined;
  if (spec.key) {
    const side = spec.key === "before" ? near : mid;
    key = pick([...side].filter((c) => !roads.has(c) && !used.has(c) && degree(c) <= 2 && off(c) <= 3));
    if (key === undefined) return null;
    used.add(key);
    for (const c of tilt.tiltPathX(m, m.start, key)) roads.add(c);
  }
  const pool = cells.filter((c) => degree(c) === 1 && !used.has(c) && off(c) >= 2);
  const pits: number[] = [];
  while (pits.length < spec.pits && pool.length) pits.push(pool.splice(draw(pool.length), 1)[0]!);
  if (pits.length < spec.pits) return null;

  const gates = at.map((_, k) => gate(k));
  for (const e of gates) used.add(e.c).add(tilt.tiltCellStep(m, e.c, e.d));
  const ice = new Array<number>(n * n).fill(0);
  const spots = [...roads].filter((c) => !used.has(c)).sort((a, b) => a - b);
  const nearPit = (c: number) => pits.some((p) => hops(c, p) <= 1);
  for (let k = 0; k < spec.ice && spots.length; k++) {
    const patch = [spots.splice(draw(spots.length), 1)[0]!];
    for (let q = 0; q < patch.length && patch.length < 5; q++)
      for (let d = 0; d < 4 && patch.length < 5; d++) {
        const nc = tilt.tiltOpenNeighbour(m, patch[q]!, d);
        if (nc >= 0 && !patch.includes(nc) && !used.has(nc) && !nearPit(nc)) patch.push(nc);
      }
    for (const c of patch) ice[c] = 1;
  }
  const order = spec.key === "beyond" ? [gates[1]!, gates[0]!] : gates;
  const out: Maze = { ...m, pits, start2, exit2, exitDir2: tilt.tiltWayOut(m, exit2), keys: key === undefined ? [] : [key], gates: order.flatMap((e) => [e.c, e.d]), plates: [plate], ice };
  const made = plain(out, spec);
  return { ...made, par: tiltPlatePar(made, spec.parScale) };
}

/** A cooperation maze's par: the blue marble's walk by the key and the dish to its cup, and the amber marble's to its own. */
function tiltPlatePar(m: Maze, scale: number): number {
  const walk = tilt.tiltTourWalkX(m, m.start, [...(m.keys ?? []), ...m.plates!], m.exit);
  const amber = tilt.tiltPathX(m, m.start2!, m.exit2!);
  const t = tilt.TILT_P_PAR_T0 + tilt.TILT_P_PAR_CELL_T * (walk.length - 1) + tilt.TILT_P_PAR_TURN_T * tilt.tiltWalkTurnsX(m, walk) + tilt.TILT_P_PAR_AMBER_T * (amber.length - 1);
  return Math.trunc((t * scale) / 100);
}

const SALT: Readonly<Record<"hard" | "expert", number>> = { hard: 0x15d1_5a03, expert: 0x15d1_5a04 };
/** Carves tried for a maze before the seed is given up (rooms deal only seeds whose every maze was made). */
const TRIES = 60;
const cache = new Map<string, Maze[]>();

/** tiltRev 15's mazes of a seed, Normal or at a level: the same for every player. */
export function tiltMazesPlates(seed: number, level?: TiltLevel): readonly Maze[] {
  if (level !== "hard" && level !== "expert") return tilt.tiltMazesLean(seed, level);
  const key = `${level}:${seed | 0}`;
  let list = cache.get(key);
  if (!list) {
    let rng = (seed ^ SALT[level]) | 0;
    const draw: Draw = (bound) => {
      const r = rngBelow(rng, bound);
      rng = r.state;
      return r.value;
    };
    list = [];
    for (const spec of TILT_LEVELS_V15[level]) {
      let m: Maze | null = null;
      for (let k = 0; k < TRIES && !m; k++) m = spec.layout === "cooperation" ? plateMaze(draw, spec) : openMaze(draw, spec);
      if (m) list.push(m);
    }
    if (cache.size > 32) cache.clear();
    cache.set(key, list);
  }
  return list;
}

/** The dealer's rule before the oracle's proof: every maze made. */
export function tiltPlatesDealable(seed: number, level?: TiltLevel): boolean {
  if (level === "hard" || level === "expert") return tiltMazesPlates(seed, level).length === TILT_LEVELS_V15[level].length;
  return level ? tilt.tiltLeanDealable(seed, level) : tilt.tiltMazesLean(seed).every((m, i) => m.keys?.length === 1 && tilt.tiltCupReachableX(m, 0) && tilt.tiltCupReachableX(m, 1) && (m.start2 ?? -1) >= 0 === (i === 2));
}

/* ============================== The score ============================== */

export const TILT_V15_STD: StdSpec = {
  field: "tiltRev",
  rev: 15,
  parts: [
    { key: "core", label: "Mazes", max: TILT_V15_CORE, how: "an equal share for each maze with every marble home, and part of one for how near home the marbles got in the maze you were on" },
    { key: "par", label: "Par times", max: TILT_V15_PAR, how: "an equal share for each maze finished before its own time runs out" },
  ],
};

/** The two parts of a run, rounded once from the exact sum. */
export function tiltPlateParts(s: TiltState): { core: number; par: number; total: number; mazes: number; parsMet: number; all: number } {
  const all = s.list.length;
  const mazes = clampInt(s.mazes, 0, all);
  const prog = mazes < all && s.progMaze === mazes ? clampInt(s.prog ?? 0, 0, tilt.TILT_S_PROGRESS_SCALE) : 0;
  const parsMet = clampInt(s.parsMet ?? 0, 0, mazes);
  const whole = 100 * tilt.TILT_S_PROGRESS_SCALE;
  if (s.timed) {
    const level = s.timed;
    const quick = (s.mazeTicks ?? []).slice(0, mazes).reduce((a, took, i) => a + tiltTimeShare(s.list[i]!, took, level), 0);
    const t = stdRoundOnce([
      { max: TILT_V16_CORE, got: mazes * whole + TILT_V15_PARTIAL_PCT * prog, of: all * whole },
      { max: TILT_V16_TIME, got: quick, of: all * V16_TIME_SCALE },
    ]);
    return { core: t.points[0]!, par: t.points[1]!, total: t.total, mazes, parsMet, all };
  }
  const r = stdRoundOnce([
    { max: TILT_V15_CORE, got: mazes * whole + TILT_V15_PARTIAL_PCT * prog, of: all * whole },
    { max: TILT_V15_PAR, got: parsMet, of: all },
  ]);
  return { core: r.points[0]!, par: r.points[1]!, total: r.total, mazes, parsMet, all };
}

export function tiltPlateBandParts(s: TiltState): BandParts {
  const p = tiltPlateParts(s);
  return {
    units: p.core,
    points: p.core,
    bonus: p.par,
    penalty: 0,
    finished: p.mazes >= p.all,
    text: `${p.mazes} / ${p.all} mazes${p.mazes < p.all ? ` + progress in maze ${p.mazes + 1}` : ""}`,
    bonusText: `${s.timed ? "in time" : "par"} ${p.parsMet} / ${p.all} +${p.par}`,
  };
}

/* ============================== tiltRev 16: a time worth chasing ============================== */

/**
 * tiltRev 16 (2 Jan 2027, the difficulty pass; docs/arcade-standard/tilt.md "tiltRev 16"): tiltRev 15's table, mazes, marbles
 * and deals, with tighter maze times that pay by how quick you were. A maze pays its whole time share inside its time, and
 * less with every tick after it, down to none at `none` % of it. Before, a time was met or missed for 10 points, and Easy's
 * was three times what a good player needed.
 */
export const TILT_REV_TIMED = 16;
/** A level's maze times: % of tiltRev 15's par, and where the time share is gone, % of the new time. */
export const TILT_V16_TIMES: Readonly<Record<TiltLevel | "normal", { par: number; none: number }>> = {
  easy: { par: 36, none: 145 },
  normal: { par: 90, none: 135 },
  hard: { par: 78, none: 135 },
  expert: { par: 84, none: 130 },
};
export const TILT_V16_CORE = 130;
export const TILT_V16_TIME = 70;
const V16_TIME_SCALE = 1000;

/** A level's settings in one line each, as the registry mirrors them: tiltRev 15's with tiltRev 16's maze times. */
export function tiltV16LevelSettings(level: TiltLevel) {
  const t = TILT_V16_TIMES[level];
  const old = tiltV15LevelSettings(level);
  return { ...old, parScale: Math.trunc((old.parScale * t.par) / 100), parNone: t.none };
}

const timed = new WeakMap<Maze, Maze>();
/** The mazes with tiltRev 16's times (one copy a maze, so what is cached by maze stays cached). */
const withTimes = (list: readonly Maze[], level: TiltLevel | "normal"): Maze[] =>
  list.map((m) => {
    let out = timed.get(m);
    if (!out) timed.set(m, (out = { ...m, par: Math.trunc(((m.par ?? 0) * TILT_V16_TIMES[level].par) / 100) }));
    return out;
  });

/** What a maze finished in `took` ticks earns of its time share, in thousandths. */
export function tiltTimeShare(m: Pick<Maze, "par">, took: number, level: TiltLevel | "normal"): number {
  const par = m.par ?? 0;
  const none = Math.trunc((par * TILT_V16_TIMES[level].none) / 100);
  if (took <= par) return V16_TIME_SCALE;
  return took >= none ? 0 : Math.trunc((V16_TIME_SCALE * (none - took)) / (none - par));
}

/** The points a maze's time is still worth now: its whole share inside its time, then counting down to 0. */
export function tiltTimeLeftPoints(s: TiltState): number {
  const m = s.list[s.level];
  return m ? Math.ceil((TILT_V16_TIME * tiltTimeShare(m, s.tick - (s.mazeAt ?? 0), s.timed ?? "normal")) / (V16_TIME_SCALE * s.list.length)) : 0;
}

export const TILT_V16_STD: StdSpec = {
  field: "tiltRev",
  rev: 16,
  parts: [
    { key: "core", label: "Mazes", max: TILT_V16_CORE, how: "an equal share for each maze with every marble home, and part of one for how near home the marbles got in the maze you were on" },
    { key: "par", label: "Par times", max: TILT_V16_TIME, how: "an equal share for each maze finished inside its own time, and less the longer you take after that" },
  ],
};
export const TILT_V16_BAND_CURVE: BandCurve = { units: [0, TILT_V16_CORE], points: [0, TILT_V16_CORE] };

/** The core's straight line (0 → 170 over a run's mazes, whole or part; LIVE_BANDS reads it). */
export const TILT_V15_BAND_CURVE: BandCurve = { units: [0, TILT_V15_CORE], points: [0, TILT_V15_CORE] };

/* ============================== The game ============================== */

const games = new Map<string, ArcadeGame<TiltState, ArcadeInputEvent | null>>();

/** tiltRev 15's game, Normal or at a level; at `rev` 16 its mazes carry tiltRev 16's times. */
export function tiltPlatesGame(level?: TiltLevel, rev: 15 | 16 = 15): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  const key = `${rev}:${level ?? "normal"}`;
  let g = games.get(key);
  if (!g) {
    const base = level ? tilt.tiltLeanLevelGame(level) : tilt.tiltLeanGame;
    if (rev === TILT_REV_TIMED) {
      const plates = tiltPlatesGame(level);
      const at = level ?? "normal";
      g = {
        ...plates,
        init: (seed: number) => {
          const s = plates.init(seed);
          return { ...s, list: withTimes(s.list, at), timed: at };
        },
      };
      games.set(key, g);
      return g;
    }
    g = {
      ...base,
      init: (seed: number) => {
        const s = base.init(seed);
        if (level === "hard" || level === "expert") {
          const list = [...tiltMazesPlates(seed, level)];
          return { ...tilt.tiltEnterMaze({ ...s, list }, 0), plate: 1, plateLock: 0, plateDown: 0, plateTick: -1000 };
        }
        return { ...s, plate: 1, plateLock: 0, plateDown: 0, plateTick: -1000 };
      },
      score: (s: TiltState) => stdFinal(tiltPlateParts(s).total, Boolean(s.acted)),
    };
    games.set(key, g);
  }
  return g;
}
