import { box, cube, drum } from "./worlds";
import type { Opts } from "./play";
type Setup = Omit<Opts, "seed" | "player" | "skill" | "seconds">;
/** Each shape's own numbers. The box and the cube have to run slower than the old board to be playable at all. */
export const SETUPS: Record<"box" | "cube" | "drum", Setup> = {
  box: { world: box(9, [{ axis: 0, a: 2, b: 6 }, { axis: 1, a: 6, b: 2 }, { axis: 2, a: 4, b: 4 }]), pace: [15, 10, 5], startLen: 12, grow: 4, rocks: 9, rockEvery: 300, rockMax: 14, goldFrom: 200, goldEvery: 420, goldLife: 240, pairs: 2, warpTicks: 14 },
  cube: { world: cube(7, [{ axis: 0, at: -1 }, { axis: 1, at: 2 }]), pace: [11, 7, 5], startLen: 14, grow: 3, rocks: 7, rockEvery: 300, rockMax: 14, goldFrom: 200, goldEvery: 420, goldLife: 210, pairs: 2, warpTicks: 16 },
  drum: { world: drum(32, 20, [5, 21], [10]), pace: [9, 5, 5], startLen: 18, grow: 3, rocks: 10, rockEvery: 300, rockMax: 18, goldFrom: 200, goldEvery: 420, goldLife: 210, pairs: 3, warpTicks: 16 },
};
