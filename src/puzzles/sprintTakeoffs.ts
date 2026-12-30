import { stripTimeline } from "@/lib/duel/standard/timeline";
import {
  decodeSprintLog,
  replaySprint,
  sprintTimeLimitMs,
  type SprintPuzzleData,
} from "@/lib/duel/sprint";

type Result = {
  raceMs: number | null;
  distanceMm: number;
  hurdles: (boolean | null)[];
  mistimed: number;
  takeoffs?: [number, number][] | undefined;
};

/** The server saw the final, accepted log. Only use a local replay when
 * its finish and hurdle verdicts match. Each jump outside the strip is
 * associated with at most one bar, and only if the bar was knocked. */
export function readTakeoffs(p: SprintPuzzleData, answer: string | null, result: Result) {
  let marks = result.takeoffs;
  if (!marks && answer) {
    const r = replaySprint(p, decodeSprintLog(stripTimeline(answer), sprintTimeLimitMs(p)).inputs);
    if (
      r.raceMs === result.raceMs &&
      r.distanceMm === result.distanceMm &&
      r.mistimed === result.mistimed &&
      r.hurdles.every((h, i) => h === result.hurdles[i])
    )
      marks = r.takeoffs;
  }
  const distances = new Map<number, number>();
  const gap = (d: number) => Math.max(0, d - p.zoneFarMm, p.zoneNearMm - d);
  for (const [index, x] of marks ?? []) {
    if (index >= 0) {
      if (result.hurdles[index] === true) distances.set(index, p.hurdles[index]! - x);
      continue;
    }
    const offsets = p.hurdles.map((h) => h - x);
    const miss = Math.min(...offsets.map(gap));
    const k = offsets.findIndex((d) => gap(d) === miss);
    if (miss > 2500 || result.hurdles[k] !== false) continue;
    const old = distances.get(k);
    if (old === undefined || gap(old) > miss) distances.set(k, offsets[k]!);
  }
  const cm = (mm: number) => Math.max(1, Math.round(mm / 10)) + " cm";
  return result.hurdles.flatMap((crossed, i) => {
    if (crossed === null) return [];
    const d = distances.get(i);
    const detail =
      d === undefined
        ? crossed
          ? "Clear"
          : "Knocked"
        : d > p.zoneFarMm
          ? cm(d - p.zoneFarMm) + " early"
          : d < p.zoneNearMm
            ? cm(p.zoneNearMm - d) + " late"
            : "Clear at " + (d / 1000).toFixed(2) + " m";
    return [{ index: i, crossed, detail, at: p.hurdles[i]! }];
  });
}
