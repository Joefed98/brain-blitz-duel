/** One Match's and Tight Fit's lines in the performance box, only from what the server stored (`StoredRun`). */
import type { StoredRun } from "@/lib/roundEnd/storedRun";

const num = (run: StoredRun, key: string): number | null => {
  const value = run.extra[key];
  return typeof value === "number" ? value : null;
};
const some = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** "Five boards, nothing left standing", "27 of 55 bombs, no clean board". */
export function oneMatchLine(run: StoredRun): string | null {
  const blown = num(run, "blown");
  const of = num(run, "of");
  const sweeps = num(run, "sweeps");
  if (blown === null || of === null || sweeps === null) return null;
  if (blown === of) return "Five boards, nothing left standing";
  return `${blown} of ${of} bombs, ${sweeps === 0 ? "no clean board" : some(sweeps, "clean board")}`;
}

/** "16 walls, not one wasted turn", "11 of 17 walls, 8 with no wasted turn". */
export function tightFitLine(run: StoredRun): string | null {
  const passed = num(run, "passed");
  const walls = num(run, "wallCount");
  const neat = num(run, "neat");
  if (passed === null || walls === null || neat === null) return null;
  if (passed === walls) return neat === walls ? `${walls} walls, not one wasted turn` : `All ${walls} walls, ${neat} with no wasted turn`;
  return `${passed} of ${some(walls, "wall")}${neat ? `, ${neat} with no wasted turn` : ""}`;
}
