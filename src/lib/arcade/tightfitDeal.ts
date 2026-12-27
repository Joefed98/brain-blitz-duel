/**
 * Tight Fit's deal (tightFitRev 1): the round's walls, built once on the server from the room seed and stored.
 *
 * Each wall is a crystal of joined cubes that fits a 3 by 3 by 3 box, a hole (its outline from one of its 24 ways round) and
 * the way round it arrives, picked so that the fewest turns to fit are the par the level asks for there. A wall is dealt only
 * if the crystal has no way round that would slip through the hole without filling it (the player would see it fit and be told
 * it did not), if few enough ways fit (a guess seldom works), and if the level's own rule holds: never flat from Hard up, a
 * cube hidden behind the outline and a near miss to start from on Expert.
 *
 * A pair is one crystal and two holes, with more than one way through the first. At least half of the nearest ways through it
 * leave a longer road than the pair's par (by at least the level's `trap`), so the first fit seen is not the one to take unless
 * the second hole has been read. (With quarter turns one of the nearest ways is always on a shortest road.)
 */
import { rngBelow } from "./engine";
import type { ArcadeInputEvent } from "./engine";
import {
  TF_CHARGE,
  TF_INPUT,
  TF_NEXT,
  TF_SIDE,
  TF_WAYS,
  TIGHT_FIT_LEVEL_SPECS,
  tfCubes,
  tfFits,
  tfOutline,
  tfPlan,
  tfSolve,
  type TightFitCube,
  type TightFitLevel,
  type TightFitLevelSpec,
  type TightFitWall,
} from "./tightfit";

const count = (bits: number): number => {
  let n = 0;
  for (let b = bits; b; b &= b - 1) n++;
  return n;
};

/** An outline's box, in squares. */
const boxOf = (bits: number): { w: number; h: number } => {
  let w = 0;
  let h = 0;
  for (let i = 0; i < TF_SIDE * TF_SIDE; i++) {
    if (!(bits & (1 << i))) continue;
    w = Math.max(w, (i % TF_SIDE) + 1);
    h = Math.max(h, Math.trunc(i / TF_SIDE) + 1);
  }
  return { w, h };
};

/**
 * Whether a crystal with outline `bits` would go through `hole` without filling it. Both are drawn centred on the same point, so
 * this is read there, in half squares: an outline that would clip the wall is a plain crash, one inside the hole is not dealt.
 */
export function tfSlips(bits: number, hole: number): boolean {
  if (bits === hole) return false;
  const mine = boxOf(bits);
  const its = boxOf(hole);
  const dx = its.w - mine.w;
  const dy = its.h - mine.h;
  if (dx < 0 || dy < 0) return false;
  for (let i = 0; i < TF_SIDE * TF_SIDE; i++) {
    if (!(bits & (1 << i))) continue;
    for (let half = 0; half < 4; half++) {
      const x = Math.trunc(((i % TF_SIDE) * 2 + (half & 1) + dx) / 2);
      const y = Math.trunc((Math.trunc(i / TF_SIDE) * 2 + (half >> 1) + dy) / 2);
      if (!(hole & (1 << (y * TF_SIDE + x)))) return false;
    }
  }
  return true;
}

/** An outline's shape whichever way round it is: the least of its four quarter turns, each in the top left corner. */
export function tfShape(hole: number): number {
  let bits = hole;
  let least = hole;
  for (let r = 0; r < 3; r++) {
    const { h } = boxOf(bits);
    let next = 0;
    for (let i = 0; i < TF_SIDE * TF_SIDE; i++) if (bits & (1 << i)) next |= 1 << ((i % TF_SIDE) * TF_SIDE + (h - 1 - Math.trunc(i / TF_SIDE)));
    bits = next;
    least = Math.min(least, bits);
  }
  return least;
}

/** The number of ways the crystal is long: 1 a bar, 2 flat, 3 solid. */
const reach = (cubes: readonly TightFitCube[]): number => [0, 1, 2].filter((k) => cubes.some((c) => c[k] !== cubes[0]![k])).length;

/** The turns from every way round to the nearest that is on the list, worked outwards from those that are. */
function roads(to: readonly boolean[]): number[] {
  const far: number[] = to.map((v) => (v ? 0 : 99));
  let front = far.map((d, w) => (d ? -1 : w)).filter((w) => w >= 0);
  for (let d = 1; front.length; d++) {
    const then: number[] = [];
    // Every turn has its opposite, so the road back is as long as the road there.
    for (const w of front) for (const at of TF_NEXT[w]!) if (far[at] === 99) (far[at] = d), then.push(at);
    front = then;
  }
  return far;
}
/** The turns between any two ways round. */
const APART = TF_WAYS.map((_, at) => roads(TF_WAYS.map((_, w) => w === at)));

export interface TightFitPairRead {
  /** The fewest turns through both walls. */
  par: number;
  /** The nearest ways through the first wall, and how many of them are on a shortest road through both. */
  nearest: number;
  right: number;
  /** The turns the worst of them costs over the par. */
  trap: number;
}
/** What a pair asks, from `way`: null when either hole fits no way round. */
export function tfReadPair(cubes: readonly TightFitCube[], first: number, second: number, way = 0): TightFitPairRead | null {
  return readPair(tfFits(cubes, first), roads(tfFits(cubes, second)), way);
}
/** `one`: the ways through the first wall; `then`: the turns from each way round to the nearest through the second. */
function readPair(one: readonly boolean[], then: readonly number[], way: number): TightFitPairRead | null {
  const from = APART[way]!;
  let near = 99;
  let par = 99;
  one.forEach((ok, w) => {
    if (!ok) return;
    near = Math.min(near, from[w]!);
    par = Math.min(par, from[w]! + then[w]!);
  });
  if (par >= 99) return null;
  const nearest = one.map((ok, w) => (ok && from[w] === near ? w : -1)).filter((w) => w >= 0);
  return { par, nearest: nearest.length, right: nearest.filter((w) => near + then[w]! === par).length, trap: Math.max(...nearest.map((w) => near + then[w]! - par)) };
}

/** Whether a pair may be dealt: null, or what is wrong (tightfit-check reads it). */
export function tfPairFault(first: TightFitWall, second: TightFitWall, spec: TightFitLevelSpec): string | null {
  if (first.pair !== 1 || second.pair !== 2 || JSON.stringify(first.cubes) !== JSON.stringify(second.cubes)) return "not one crystal";
  for (const wall of [first, second]) {
    const fault = tfHoleFault(wall, spec);
    if (fault) return fault;
  }
  const views = TF_WAYS.map((_, w) => tfOutline(first.cubes, w));
  if (views[0] === first.hole) return "fits as it arrives";
  if (views.filter((v) => v === first.hole).length < 2) return "one way through the first wall";
  const read = tfReadPair(first.cubes, first.hole, second.hole)!;
  if (read.par !== first.par || read.par !== second.par) return "the par is wrong";
  if (read.right * 2 > read.nearest) return "the first fit seen is the right one";
  if (read.trap < spec.trap) return "the wrong way through costs too little";
  return null;
}
/** Whether a wall may be dealt at a level with this many cubes and this par: null, or what is wrong (tightfit-check reads it). */
export function tfWallFault(wall: TightFitWall, spec: TightFitLevelSpec): string | null {
  const fault = tfHoleFault(wall, spec);
  if (fault) return fault;
  if (spec.near && count(tfOutline(wall.cubes, 0) ^ wall.hole) > spec.near) return "the start is not a near miss";
  if (tfSolve(wall.cubes, wall.hole)?.length !== wall.par) return "the par is wrong";
  return null;
}
/** What a crystal and a hole must be at a level, by themselves or in a pair. */
function tfHoleFault(wall: TightFitWall, spec: TightFitLevelSpec): string | null {
  const views = TF_WAYS.map((_, w) => tfOutline(wall.cubes, w));
  if (reach(wall.cubes) < (spec.solid ? 3 : 2)) return "a flat crystal";
  if (wall.cubes.some((c) => c.some((v) => v < 0 || v >= TF_SIDE))) return "too big";
  const fits = views.filter((v) => v === wall.hole).length;
  if (fits === 0) return "nothing fits";
  if (fits > spec.fits) return "too many ways fit";
  if (views.some((v) => tfSlips(v, wall.hole))) return "a way round slips through the hole";
  if (count(wall.hole) < spec.squares) return "too small a hole";
  if (spec.hidden && count(wall.hole) >= wall.cubes.length) return "no cube is hidden";
  return null;
}

/** This many crystals that will not do, and the run is begun again (its shapes have been used up). */
const PATIENCE = 200;

/** Which of a run's crystals meet a pair: spread through the run, the last of them its end. */
export function tfPairPlaces(spec: Pick<TightFitLevelSpec, "walls" | "pairs">): boolean[] {
  const crystals = spec.walls - spec.pairs;
  return Array.from({ length: crystals }, (_, j) => Math.trunc(((j + 1) * spec.pairs) / crystals) > Math.trunc((j * spec.pairs) / crystals));
}

/** The round's walls. The same seed and level always deal the same walls. */
export function dealTightFit(seed: number, level: TightFitLevel): TightFitWall[] {
  const spec = TIGHT_FIT_LEVEL_SPECS[level];
  let state = (seed >>> 0 || 1) | 0;
  const draw = (bound: number): number => {
    const next = rngBelow(state, bound);
    state = next.state;
    return next.value;
  };
  const walls: TightFitWall[] = [];
  const names = new Set<string>();
  // No outline twice running, nor more often than the level allows, whichever way round it is.
  const shapes: number[] = [];
  const places = tfPairPlaces(spec);
  let paired = 0;
  let missed = 0;
  for (let j = 0; j < places.length; ) {
    if (missed++ > PATIENCE) {
      walls.length = shapes.length = j = paired = missed = 0;
      names.clear();
    }
    // The run builds up: cubes and pars climb through the level's lists, a step either way at random.
    const at = (list: readonly number[], n: number, of: number) => {
      const mid = Math.trunc((n * list.length) / of);
      return list[Math.max(0, Math.min(list.length - 1, mid + draw(3) - 1))]!;
    };
    const next = places[j]
      ? tryPair(draw, spec, at(spec.pairCubes, paired, spec.pairs), at(spec.pairPars, paired, spec.pairs))
      : tryWall(draw, spec, at(spec.cubes, walls.length, spec.walls), walls.length === 0 ? spec.pars[0]! : at(spec.pars, walls.length, spec.walls));
    if (!next) continue;
    const cubes = [...next[0]!.cubes].map((c) => c.join("")).sort().join("-");
    const name = `${next.map((wall) => wall.hole).join("+")}:${cubes}`;
    const then = [...shapes, ...next.map((wall) => tfShape(wall.hole))];
    if (names.has(name) || then.some((v, i) => i >= shapes.length && (v === then[i - 1] || then.filter((o) => o === v).length > spec.same))) continue;
    names.add(name);
    shapes.splice(0, shapes.length, ...then);
    walls.push(...next);
    if (places[j]) paired++;
    missed = 0;
    j++;
  }
  return walls;
}

/** A crystal of `size` joined cubes in the box, or null when it is flatter than the level allows. */
function tryCubes(draw: (bound: number) => number, spec: TightFitLevelSpec, size: number): [number, number, number][] | null {
  const cubes: [number, number, number][] = [[1, 1, 1]];
  while (cubes.length < size) {
    const from = cubes[draw(cubes.length)]!;
    const to: [number, number, number] = [...from];
    to[draw(3)]! += draw(2) ? 1 : -1;
    if (to.some((v) => v < 0 || v >= TF_SIDE) || cubes.some((c) => c[0] === to[0] && c[1] === to[1] && c[2] === to[2])) continue;
    cubes.push(to);
  }
  return reach(cubes) < (spec.solid ? 3 : 2) ? null : cubes;
}
/** Whether a hole may be cut for a crystal with these views. */
function mayCut(views: readonly number[], hole: number, spec: TightFitLevelSpec, size: number): boolean {
  if (count(hole) < spec.squares || (spec.hidden && count(hole) >= size)) return false;
  return views.filter((v) => v === hole).length <= spec.fits && !views.some((v) => tfSlips(v, hole));
}

function tryPair(draw: (bound: number) => number, spec: TightFitLevelSpec, size: number, par: number): TightFitWall[] | null {
  const cubes = tryCubes(draw, spec, size);
  if (!cubes) return null;
  const views = TF_WAYS.map((_, w) => tfOutline(cubes, w));
  const holes = [...new Set(views)].filter((hole) => mayCut(views, hole, spec, size));
  const found: { first: number; second: number; way: number }[] = [];
  const then = new Map(holes.map((hole) => [hole, roads(views.map((v) => v === hole))]));
  for (const first of holes) {
    const one = views.map((v) => v === first);
    if (views.filter((v) => v === first).length < 2) continue;
    for (const second of holes) {
      if (tfShape(second) === tfShape(first)) continue;
      for (let way = 0; way < views.length; way++) {
        if (views[way] === first) continue;
        const read = readPair(one, then.get(second)!, way);
        if (read && read.par === par && read.right * 2 <= read.nearest && read.trap >= spec.trap) found.push({ first, second, way });
      }
    }
  }
  if (!found.length) return null;
  const { first, second, way } = found[draw(found.length)]!;
  const stood = tfCubes(cubes, way);
  return [
    { cubes: stood, hole: first, par, pair: 1 },
    { cubes: stood, hole: second, par, pair: 2 },
  ];
}

function tryWall(draw: (bound: number) => number, spec: TightFitLevelSpec, size: number, par: number): TightFitWall[] | null {
  const cubes = tryCubes(draw, spec, size);
  if (!cubes) return null;
  const views = TF_WAYS.map((_, w) => tfOutline(cubes, w));
  const hole = views[draw(views.length)]!;
  if (!mayCut(views, hole, spec, size)) return null;
  const far = roads(views.map((v) => v === hole));
  const starts = far.map((d, w) => (d === par && (!spec.near || count(views[w]! ^ hole) <= spec.near) ? w : -1)).filter((w) => w >= 0);
  if (!starts.length) return null;
  return [{ cubes: tfCubes(cubes, starts[draw(starts.length)]!), hole, par }];
}

/**
 * What a thumb does at the `i`th wall to fit every wall in the par, for a wall that starts coming at `tick`: the turns
 * `gap` ticks apart (a swipe takes a thumb about 12), then the charge.
 */
export function tfWinEvents(walls: readonly TightFitWall[], i: number, tick: number, gap = 12): ArcadeInputEvent[] {
  const event = (t: number, a: number): ArcadeInputEvent => ({ t, k: TF_INPUT, a, b: 0, c: 0, d: 0 });
  const wall = walls[i]!;
  // A pair's turns are the pair's shortest road, shared between its two walls.
  const turns = tfPlan(wall.pair === 1 ? walls.slice(i, i + 2) : wall.pair === 2 ? walls.slice(i - 1, i + 1) : [wall])[wall.pair === 2 ? 1 : 0]!;
  return [...turns.map((k, n) => event(tick + n * gap, k)), event(tick + turns.length * gap, TF_CHARGE)];
}
