/**
 * Tight Fit's deal (tightFitRev 1): the round's walls, built once on the server from the room seed and stored.
 *
 * Each wall is a crystal of joined cubes that fits a 3 by 3 by 3 box, a hole (its outline from one of its 24 ways round) and
 * the way round it arrives, picked so that the fewest turns to fit are the par the level asks for there. A wall is dealt only
 * if the crystal has no way round that would slip through the hole without filling it (the player would see it fit and be told
 * it did not), if few enough ways fit (a guess seldom works), and if the level's own rule holds: never flat from Hard up, a
 * cube hidden behind the outline and a near miss to start from on Expert.
 */
import { rngBelow } from "./engine";
import type { ArcadeInputEvent } from "./engine";
import {
  TF_CHARGE,
  TF_INPUT,
  TF_NEXT,
  TF_SIDE,
  TF_TURNS,
  TF_WAYS,
  TIGHT_FIT_LEVEL_SPECS,
  tfCubes,
  tfOutline,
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

/** Whether a wall may be dealt at a level with this many cubes and this par: null, or what is wrong (tightfit-check reads it). */
export function tfWallFault(wall: TightFitWall, spec: TightFitLevelSpec): string | null {
  const views = TF_WAYS.map((_, w) => tfOutline(wall.cubes, w));
  if (reach(wall.cubes) < (spec.solid ? 3 : 2)) return "a flat crystal";
  if (wall.cubes.some((c) => c.some((v) => v < 0 || v >= TF_SIDE))) return "too big";
  const fits = views.filter((v) => v === wall.hole).length;
  if (fits === 0) return "nothing fits";
  if (fits > spec.fits) return "too many ways fit";
  if (views.some((v) => tfSlips(v, wall.hole))) return "a way round slips through the hole";
  if (count(wall.hole) < spec.squares) return "too small a hole";
  if (spec.hidden && count(wall.hole) >= wall.cubes.length) return "no cube is hidden";
  if (spec.near && count(views[0]! ^ wall.hole) > spec.near) return "the start is not a near miss";
  if (tfSolve(wall.cubes, wall.hole)?.length !== wall.par) return "the par is wrong";
  return null;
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
  while (walls.length < spec.walls) {
    // The run builds up: cubes and pars climb through the level's lists, a step either way at random.
    const at = (list: readonly number[]) => {
      const mid = Math.trunc((walls.length * list.length) / spec.walls);
      return list[Math.max(0, Math.min(list.length - 1, mid + draw(3) - 1))]!;
    };
    const size = at(spec.cubes);
    const par = walls.length === 0 ? spec.pars[0]! : at(spec.pars);
    const wall = tryWall(draw, spec, size, par);
    if (!wall) continue;
    const name = `${wall.hole}:${[...wall.cubes].map((c) => c.join("")).sort().join("-")}`;
    const shape = tfShape(wall.hole);
    if (names.has(name) || shape === shapes.at(-1) || shapes.filter((v) => v === shape).length >= spec.same) continue;
    names.add(name);
    shapes.push(shape);
    walls.push(wall);
  }
  return walls;
}

function tryWall(draw: (bound: number) => number, spec: TightFitLevelSpec, size: number, par: number): TightFitWall | null {
  const cubes: [number, number, number][] = [[1, 1, 1]];
  while (cubes.length < size) {
    const from = cubes[draw(cubes.length)]!;
    const to: [number, number, number] = [...from];
    to[draw(3)]! += draw(2) ? 1 : -1;
    if (to.some((v) => v < 0 || v >= TF_SIDE) || cubes.some((c) => c[0] === to[0] && c[1] === to[1] && c[2] === to[2])) continue;
    cubes.push(to);
  }
  if (reach(cubes) < (spec.solid ? 3 : 2)) return null;
  const views = TF_WAYS.map((_, w) => tfOutline(cubes, w));
  const hole = views[draw(views.length)]!;
  if (views.filter((v) => v === hole).length > spec.fits || views.some((v) => tfSlips(v, hole))) return null;
  if (count(hole) < spec.squares || (spec.hidden && count(hole) >= size)) return null;
  // The turns from every way round to the nearest that fits, worked outwards from those that do.
  const far: number[] = views.map((v) => (v === hole ? 0 : 99));
  for (let d = 0; d < 5; d++) for (let w = 0; w < far.length; w++) for (let k = 0; k < TF_TURNS; k++) if (far[TF_NEXT[w]![k]!]! + 1 < far[w]!) far[w] = far[TF_NEXT[w]![k]!]! + 1;
  const starts = far.map((d, w) => (d === par && (!spec.near || count(views[w]! ^ hole) <= spec.near) ? w : -1)).filter((w) => w >= 0);
  if (!starts.length) return null;
  return { cubes: tfCubes(cubes, starts[draw(starts.length)]!), hole, par };
}

/** What a thumb does to fit every wall in its par, charging all the way: for a wall that starts coming at `tick`. */
export function tfWinEvents(wall: TightFitWall, tick: number): ArcadeInputEvent[] {
  const event = (t: number, a: number): ArcadeInputEvent => ({ t, k: TF_INPUT, a, b: 0, c: 0, d: 0 });
  const turns = tfSolve(wall.cubes, wall.hole)!;
  return [...turns.map((k, i) => event(tick + i * 3, k)), event(tick + turns.length * 3, TF_CHARGE)];
}
